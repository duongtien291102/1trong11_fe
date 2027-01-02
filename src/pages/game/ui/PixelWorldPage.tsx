import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent } from 'react'
import { useStore } from 'zustand'
import {
  archetypeLabels, crime, factFor, formatFunds, gameSession, getDominantArchetype,
  isPeacemaker, pressureWarnings, relationshipStatus, stanceNames, statNames,
  type FactGroup, type Stance,
} from '../../../entities/game-session'
import {
  ActivityOverlay, AmbientAudioEngine, BADGE_DEFINITIONS, DRAG_REPATH_THROTTLE_MS, DialogueBubble,
  FastTravelSheet, FullMapModal, MINIMAP_HEIGHT, MINIMAP_SCALE, MINIMAP_WIDTH,
  MONTH_DURATION_SEC, PixelWorldController, PixelWorldRenderer,
  VIEWPORT_HEIGHT, VIEWPORT_WIDTH, ZONES, ZONE_BY_ID, type HudSnapshot,
} from '../../../features/pixel-world'
import { CanteenActions } from '../../../features/player-actions'
import { EventModal } from '../../../widgets/event-modal'
import { ParallelComparison, ParallelSidebarList } from '../../../widgets/parallel-comparison'
import { ReflectionModal } from '../../../widgets/reflection-modal'
import { SummaryCard } from '../../../widgets/summary-card'

interface Props {
  onRestart: () => void
  onExitToClassic: (toastMessage?: string, persistClassic?: boolean) => void
  onOpenInstructions: () => void
  instructionsOpen?: boolean
  onTheme: () => void
  onFont: () => void
  largeFont: boolean
}

const STANCES: readonly Stance[] = ['HARD_LABOR', 'TRAIN_STUDY', 'SOCIALIZE', 'LAY_LOW']
const STAT_BAR_VARS: Record<'health' | 'sanity' | 'rehab' | 'respect', string> = {
  health: 'var(--stat-health)', sanity: 'var(--stat-sanity)', rehab: 'var(--stat-rehab)', respect: 'var(--stat-respect)',
}

export function PixelWorldPage({ onRestart, onExitToClassic, onOpenInstructions, instructionsOpen = false, onTheme, onFont, largeFont }: Props) {
  const run = useStore(gameSession, s => s.run)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const minimapRef = useRef<HTMLCanvasElement>(null)
  const controllerRef = useRef<PixelWorldController | null>(null)
  const rendererRef = useRef<PixelWorldRenderer | null>(null)
  const audioRef = useRef<AmbientAudioEngine | null>(null)
  const draggingRef = useRef(false)
  const lastDragRef = useRef(0)
  const onExitRef = useRef(onExitToClassic)
  onExitRef.current = onExitToClassic
  const onInstructionsRef = useRef(onOpenInstructions)
  onInstructionsRef.current = onOpenInstructions

  const [hud, setHud] = useState<HudSnapshot | null>(null)
  const [sideTab, setSideTab] = useState<'stats' | 'log' | 'zones'>('stats')
  const [noteDraft, setNoteDraft] = useState('')
  const [showCompare, setShowCompare] = useState(false)
  const [showFtSheet, setShowFtSheet] = useState(false)
  const [audioEnabled, setAudioEnabled] = useState(false)
  const reducedMotion = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    gameSession.getState().setClockOwner('pixel2d')
    let storage: Storage | undefined
    try { storage = typeof window !== 'undefined' ? window.localStorage : undefined } catch { storage = undefined }

    const audio = new AmbientAudioEngine()
    audioRef.current = audio
    setAudioEnabled(audio.isEnabled())

    const controller = new PixelWorldController({
      store: gameSession,
      storage,
      onOpenInstructions: () => onInstructionsRef.current(),
      onHudChange: snapshot => {
        setHud(snapshot)
        audio.setZone(snapshot.zone)
        if (snapshot.exitToClassic) onExitRef.current(snapshot.exitToast)
      },
    })
    const renderer = new PixelWorldRenderer()
    controllerRef.current = controller
    rendererRef.current = renderer
    const initialHud = controller.getHudSnapshot()
    setHud(initialHud)
    audio.setZone(initialHud.zone)

    const onVisibility = () => {
      controller.setTabHidden(document.hidden)
      audio.setPaused(document.hidden)
    }
    const onPageHide = () => controller.flushWorld2D()
    const onFirstGesture = () => audio.unlock()
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('pointerdown', onFirstGesture, { once: true })
    window.addEventListener('keydown', onFirstGesture, { once: true })

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const snap = controller.getHudSnapshot()
      if (snap.activitySession) return
      const key = e.key.toLowerCase()
      if (key === 'escape') {
        if (snap.dialogueNpcId || snap.propDialogue) controller.closeDialogue()
        else if (snap.canteenOpen) controller.closeCanteen()
        else if (snap.fullMapOpen) controller.setFullMapOpen(false)
        else { setShowFtSheet(false); setShowCompare(false) }
        return
      }
      if (key === 'm' && snap.fullMapOpen) { controller.setFullMapOpen(false); return }
      if (snap.isBlockedByModal) return
      if (key === 'w' || key === 'arrowup') { controller.setKeys({ up: true }); e.preventDefault() }
      else if (key === 's' || key === 'arrowdown') { controller.setKeys({ down: true }); e.preventDefault() }
      else if (key === 'a' || key === 'arrowleft') { controller.setKeys({ left: true }); e.preventDefault() }
      else if (key === 'd' || key === 'arrowright') { controller.setKeys({ right: true }); e.preventDefault() }
      else if (key === 'e') controller.interactNearest()
      else if (key === 'm') controller.toggleFullMap()
      else if (key === ' ' && tag !== 'BUTTON' && tag !== 'A') { e.preventDefault(); controller.toggleZonePrimaryActivity() }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      if (key === 'w' || key === 'arrowup') controller.setKeys({ up: false })
      else if (key === 's' || key === 'arrowdown') controller.setKeys({ down: false })
      else if (key === 'a' || key === 'arrowleft') controller.setKeys({ left: false })
      else if (key === 'd' || key === 'arrowright') controller.setKeys({ right: false })
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    let rafId = 0, lastTs = performance.now()
    const loop = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000))
      lastTs = ts
      controller.tick(dt, ts)
      const rs = controller.getRenderState()
      if (canvasRef.current) renderer.render(canvasRef.current, rs, ts / 1000)
      if (minimapRef.current && renderer.renderMinimap(minimapRef.current, rs, ts)) controller.minimapDirty = false
      rafId = window.requestAnimationFrame(loop)
    }
    rafId = window.requestAnimationFrame(loop)

    return () => {
      window.cancelAnimationFrame(rafId)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('pointerdown', onFirstGesture)
      window.removeEventListener('keydown', onFirstGesture)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      renderer.dispose()
      audio.dispose()
      audioRef.current = null
      controller.flushWorld2D()
      gameSession.getState().setClockOwner('classic')
      controllerRef.current = null
      rendererRef.current = null
    }
  }, [])

  useEffect(() => {
    controllerRef.current?.setExternalModalOpen(Boolean(showFtSheet || showCompare || instructionsOpen))
  }, [showFtSheet, showCompare, instructionsOpen])

  const getTimingPos = useCallback(() => {
    const s = controllerRef.current?.activitySession
    return s?.kind === 'HARD_LABOR' ? s.pos : null
  }, [])

  const combinedLogs = useMemo(() => {
    if (!run) return []
    return [
      ...run.eventLog.map((e, i) => ({ ...e, uid: `ev-${e.month}-${i}`, order: i })),
      ...run.microEventLog.map((e, i) => ({ ...e, uid: `mic-${e.month}-${i}`, order: 10000 + i })),
    ].sort((a, b) => b.month - a.month || b.order - a.order)
  }, [run?.eventLog, run?.microEventLog])

  if (!run || !hud) return null
  const p = run.player
  const controller = controllerRef.current
  const totalStanceSec = STANCES.reduce((acc, s) => acc + hud.stanceSec[s], 0)
  const overlayOpen = Boolean(hud.activitySession)
  const fastForwardLabel = hud.isAdvancing || hud.elapsedSec >= MONTH_DURATION_SEC
    ? 'Đang chuyển...'
    : !hud.canFastForward
      ? 'Xử lý sự kiện trước'
      : `Qua tháng (${stanceNames[hud.skipTargetStance]})`
  const domArchetype = p.served >= 3 ? getDominantArchetype(p.archetypeScores) : null

  function walkToPointer(e: PointerEvent<HTMLCanvasElement>) {
    if (!canvasRef.current || !rendererRef.current || !controllerRef.current) return
    const now = performance.now()
    lastDragRef.current = now
    const t = rendererRef.current.screenToWorldTile(e.clientX, e.clientY, canvasRef.current)
    controllerRef.current.clickWorldTile(t.tx, t.ty, now)
  }

  function onMinimapDown(e: PointerEvent<HTMLCanvasElement>) {
    if (!minimapRef.current || !controllerRef.current) return
    const r = minimapRef.current.getBoundingClientRect()
    const tx = (((e.clientX - r.left) / r.width) * MINIMAP_WIDTH) / MINIMAP_SCALE
    const ty = (((e.clientY - r.top) / r.height) * MINIMAP_HEIGHT) / MINIMAP_SCALE
    controllerRef.current.clickMinimapTile(tx, ty, performance.now())
  }

  function toggleAudio() {
    const next = !audioEnabled
    setAudioEnabled(next)
    audioRef.current?.setEnabled(next)
  }

  function submitNote(e: FormEvent) {
    e.preventDefault()
    if (!noteDraft.trim()) return
    gameSession.getState().note(noteDraft.trim())
    setNoteDraft('')
  }

  return (
    <main className="pw-screen">
      <div className="sr-only" aria-live="polite">{hud.announcement}</div>

      <header className="pw-topbar">
        <div className="pw-brand">
          <button type="button" onClick={onRestart}>‹ Trang chủ</button>
          <span className="pw-badge">2D Pixel · VN (Beta)</span>
        </div>
        <span className="pw-meta-pill">Tháng {run.currentMonth} · Còn {p.sentenceRemaining}/{p.sentenceTotal} th</span>
        <div className="pw-clock-wrap">
          <span>{hud.elapsedSecInt}/{MONTH_DURATION_SEC}s</span>
          <div className="pw-clock-bar"><i style={{ width: `${Math.round((hud.elapsedSec / MONTH_DURATION_SEC) * 100)}%` }} /></div>
          <button type="button" aria-pressed={hud.isPaused} disabled={overlayOpen} onClick={() => controller?.togglePause()}>
            {hud.isPaused ? '▶ Tiếp' : '⏸ Dừng'}
          </button>
          <button type="button" aria-pressed={!hud.isPaused && hud.speedMultiplier === 1} disabled={overlayOpen} onClick={() => controller?.setSpeedMultiplier(1)}>1×</button>
          <button type="button" aria-pressed={!hud.isPaused && hud.speedMultiplier === 2} disabled={overlayOpen} onClick={() => controller?.setSpeedMultiplier(2)}>2×</button>
          <button type="button" aria-pressed={!hud.isPaused && hud.speedMultiplier === 4} disabled={overlayOpen} onClick={() => controller?.setSpeedMultiplier(4)}>4×</button>
          <button
            type="button"
            className={`primary${hud.idleReminder && hud.canFastForward ? ' pw-idle-pulse' : ''}`}
            disabled={!hud.canFastForward}
            onClick={() => controller?.triggerFastForward()}
          >
            {fastForwardLabel}
          </button>
        </div>
        <div className="pw-top-actions">
          <button type="button" aria-pressed={audioEnabled} aria-label="Bật hoặc tắt âm thanh nền" onClick={toggleAudio}>
            {audioEnabled ? '🔊 Âm' : '🔇 Tắt'}
          </button>
          <button type="button" onClick={() => controller?.toggleFullMap()}>Bản đồ (M)</button>
          <button type="button" onClick={() => onExitToClassic(undefined, true)}>Sang Cổ điển</button>
          <button type="button" onClick={onOpenInstructions}>? Hướng dẫn</button>
          <button type="button" onClick={onFont} aria-pressed={largeFont} aria-label="Tăng cỡ chữ">A+</button>
          <button type="button" onClick={onTheme} aria-label="Đổi giao diện sáng hoặc tối">◐</button>
        </div>
      </header>

      {run.ending ? (
        <div className="pw-ending-wrap"><SummaryCard /></div>
      ) : (
        <div className="pw-stage-layout">
          <div className="pw-canvas-wrap" onContextMenu={e => e.preventDefault()}>
            <canvas
              ref={canvasRef}
              className="pw-canvas"
              width={VIEWPORT_WIDTH}
              height={VIEWPORT_HEIGHT}
              role="img"
              aria-label={`Bản đồ 2D trại giam Việt Nam. Khu vực hiện tại: ${hud.zoneLabel}.`}
              onPointerDown={e => { if (e.button !== 0) return; draggingRef.current = true; walkToPointer(e) }}
              onPointerMove={e => {
                if (draggingRef.current && performance.now() - lastDragRef.current >= DRAG_REPATH_THROTTLE_MS) walkToPointer(e)
              }}
              onPointerUp={() => { draggingRef.current = false }}
              onPointerCancel={() => { draggingRef.current = false }}
              onPointerLeave={() => { draggingRef.current = false }}
            />

            <aside className="pw-tracker" aria-label="Theo dõi tháng và nhiệm vụ">
              <div className="pw-tracker-zone">{hud.zoneLabel}</div>
              {hud.inSolitary && <div className="pw-tracker-pending mandatory">Biệt giam còn {p.flags.solitaryMonths} tháng</div>}
              {hud.pendingNpc && (
                <div className={`pw-tracker-pending${hud.pendingNpc.pendingPriority === 'MANDATORY' ? ' mandatory' : ''}`}>
                  <strong>{hud.pendingNpc.pendingPriority === 'MANDATORY' ? '!' : '?'}</strong>
                  <span>Gặp {hud.pendingNpc.name} ({ZONE_BY_ID[hud.pendingNpc.zone].shortLabel})</span>
                </div>
              )}
              <div className="pw-stance-ratios">
                <span>Stance chính tháng này: <strong>{stanceNames[hud.dominantStance]}</strong></span>
                <div className="pw-ratio-bar">
                  {totalStanceSec > 0 && STANCES.map(s => hud.stanceSec[s] > 0 && (
                    <i key={s} data-stance={s} title={`${stanceNames[s]}: ${Math.round(hud.stanceSec[s])}s`} style={{ width: `${(hud.stanceSec[s] / totalStanceSec) * 100}%` }} />
                  ))}
                </div>
              </div>
            </aside>

            {hud.toast && (
              <div className="pw-toast" role="status" aria-live="polite">
                <span>{hud.toast}</span>
                <button type="button" onClick={() => controller?.dismissToast()}>Đóng</button>
              </div>
            )}
          </div>

          <aside className="pw-side" aria-label="Bảng chỉ số, nhật ký và khu vực">
            <section className="card pw-minimap-card">
              <div className="pw-minimap-head">
                <span>BẢN ĐỒ NHỎ</span>
                <span>{ZONE_BY_ID[hud.zone].shortLabel}</span>
              </div>
              <canvas ref={minimapRef} className="pw-minimap" width={MINIMAP_WIDTH} height={MINIMAP_HEIGHT} aria-label="Minimap trại giam — bấm để di chuyển" onPointerDown={onMinimapDown} />
            </section>

            <div className="pw-side-tabs" role="tablist" aria-label="Thông tin nhân vật">
              <button type="button" role="tab" aria-selected={sideTab === 'stats'} className={sideTab === 'stats' ? 'active' : ''} onClick={() => setSideTab('stats')}>Chỉ số</button>
              <button type="button" role="tab" aria-selected={sideTab === 'log'} className={sideTab === 'log' ? 'active' : ''} onClick={() => setSideTab('log')}>Nhật ký ({combinedLogs.length})</button>
              <button type="button" role="tab" aria-selected={sideTab === 'zones'} className={sideTab === 'zones' ? 'active' : ''} onClick={() => setSideTab('zones')}>Khu vực</button>
            </div>

            <div className="pw-side-body">
              {sideTab === 'stats' && (
                <>
                  <section className="card pw-panel">
                    <h2>5 Chỉ số</h2>
                    {(['health', 'sanity', 'rehab', 'respect'] as const).map(k => {
                      const val = Math.round(p.stats[k])
                      return (
                        <div key={k} className="stat-row">
                          <span className="stat-name">{statNames[k]}</span>
                          <div className="stat-bar" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(100, val))}%`, backgroundColor: STAT_BAR_VARS[k] }} /></div>
                          <strong className="stat-val">{val}</strong>
                        </div>
                      )
                    })}
                    <div className="stat-funds-row">
                      <span className="stat-name">{statNames.funds}</span>
                      <strong className="stat-val">{formatFunds(p.stats.funds, p.countryId)}</strong>
                    </div>
                    {pressureWarnings(p.pressures).length > 0 && (
                      <div className="pressure-alerts" role="status">
                        {pressureWarnings(p.pressures).map(w => (
                          <span key={w.key} className={`pressure-pill pressure-${w.tone}`}>{w.tone === 'danger' ? '⚠ ' : '• '}{w.label}</span>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="card pw-panel">
                    <h2>Hồ sơ &amp; Quan hệ</h2>
                    <p className="pw-dossier-name">{p.name}</p>
                    <p className="pw-dossier-crime">{crime(p.crimeId)?.name ?? p.crimeId}</p>
                    <dl className="pw-dl">
                      <div><dt>Án còn lại</dt><dd>{p.sentenceRemaining} / {p.sentenceTotal} th</dd></div>
                      <div><dt>Hậu phương</dt><dd>Mức {p.flags.familySupport} / 3</dd></div>
                      <div><dt>Vi phạm</dt><dd>{p.flags.strikes} (sạch {p.cleanMonths}/12)</dd></div>
                      <div><dt>Xét giảm án</dt><dd>{p.totalReductionsCount}/2 ({Math.round(p.totalReductionRatio * 100)}%)</dd></div>
                      {p.flags.solitaryMonths > 0 && <div><dt>Biệt giam</dt><dd>{p.flags.solitaryMonths} tháng</dd></div>}
                      {p.flags.isSnitch && <div><dt>Chỉ điểm</dt><dd>Đang bị nghi ngờ</dd></div>}
                      {isPeacemaker(p) && <div><dt>Hòa giải</dt><dd>Đang kích hoạt</dd></div>}
                      {p.flags.isWrongful && <div><dt>Hồ sơ án</dt><dd>Án oan nghiêm trọng</dd></div>}
                      {domArchetype && <div><dt>Thiên hướng</dt><dd>{archetypeLabels[domArchetype]}</dd></div>}
                      {p.cast && (['cellBoss', 'cellmate', 'guard'] as const).map(role => {
                        const rel = relationshipStatus(p.relationships?.[role] ?? 0)
                        const label = role === 'cellBoss' ? 'Cầm đầu' : role === 'cellmate' ? 'Cùng buồng' : 'Quản giáo'
                        return (
                          <div key={role} className="pw-rel-row">
                            <dt>{label}</dt>
                            <dd><span>{p.cast![role]}</span><em className={`rel-pill rel-${rel.tone}`}>{rel.label}</em></dd>
                          </div>
                        )
                      })}
                    </dl>
                  </section>

                  <section className="card pw-panel">
                    <h2>Huy hiệu 2D ({hud.unlockedBadges.length}/{BADGE_DEFINITIONS.length})</h2>
                    <div className="pw-badges">
                      {BADGE_DEFINITIONS.map(b => {
                        const unlocked = hud.unlockedBadges.includes(b.id)
                        return (
                          <span key={b.id} className={`pw-badge-chip${unlocked ? ' unlocked' : ''}`} title={b.description}>
                            {unlocked ? '★ ' : '○ '}{b.title}
                          </span>
                        )
                      })}
                    </div>
                  </section>
                </>
              )}

              {sideTab === 'log' && (
                <section className="card pw-panel">
                  <div className="pw-log-head">
                    <h2>Nhật ký hoạt động</h2>
                    <button type="button" aria-pressed={run.settings.showRealWorldFacts} onClick={() => gameSession.getState().setFacts(!run.settings.showRealWorldFacts)}>
                      {run.settings.showRealWorldFacts ? 'Ẩn dữ liệu thực' : 'Hiện dữ liệu thực'}
                    </button>
                  </div>
                  <form className="pw-note-form" onSubmit={submitNote}>
                    <input type="text" maxLength={800} value={noteDraft} onChange={e => setNoteDraft(e.target.value)} placeholder="Ghi chú nhanh..." aria-label="Ghi chú nhanh" />
                    <button type="submit" disabled={!noteDraft.trim()}>Lưu</button>
                  </form>
                  <ol className="pw-journal">
                    {combinedLogs.map(item => {
                      if (item.kind === 'fact') {
                        const f = factFor(p.countryId, item.text as FactGroup)
                        return (
                          <li key={item.uid} className="pw-journal-fact">
                            <small>Tháng {item.month}</small>
                            <strong>Dữ liệu thực tế ({f.date})</strong>
                            <span>{f.text}</span>
                          </li>
                        )
                      }
                      return (
                        <li key={item.uid}>
                          <small>Tháng {item.month}</small>
                          <strong>{item.title}</strong>
                          {item.cause && <em>{item.cause}</em>}
                          {item.choice && <em>Bạn chọn: {item.choice}</em>}
                          <span>{item.text}</span>
                        </li>
                      )
                    })}
                  </ol>
                </section>
              )}

              {sideTab === 'zones' && (
                <>
                  <section className="card pw-panel">
                    <h2>Fast Travel</h2>
                    <div className="pw-ft-list">
                      {ZONES.map(z => {
                        const unlocked = hud.unlockedZones.includes(z.id)
                        return (
                          <button
                            key={z.id}
                            type="button"
                            className={`pw-ft-btn${hud.zone === z.id ? ' active' : ''}`}
                            disabled={!unlocked || hud.inSolitary || hud.isBlockedByModal}
                            title={!unlocked ? 'Chưa khám phá' : hud.inSolitary ? 'Đang biệt giam' : `Tới ${z.label}`}
                            onClick={() => controller?.fastTravelToZone(z.id)}
                          >
                            {z.shortLabel}
                          </button>
                        )
                      })}
                    </div>
                  </section>
                  <ParallelSidebarList onOpenDetail={() => setShowCompare(true)} />
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {!run.ending && (
        <footer className={`pw-bottom-bar${hud.idleReminder ? ' pw-idle-pulse' : ''}`}>
          <div className="pw-activity-group">
            {hud.inSolitary ? (
              <>
                <button type="button" className="pw-activity-btn" disabled={overlayOpen} onClick={() => controller?.openActivity('LAY_LOW')}>
                  Viết đơn khiếu nại / Nghỉ (Space)
                </button>
                <button type="button" className="pw-activity-btn" onClick={() => controller?.openSolitaryLawyer()}>Gọi luật sư</button>
                {run.pending && <button type="button" className="pw-activity-btn primary" onClick={() => controller?.openSolitaryPendingEvent()}>Nghe gọi sự kiện</button>}
              </>
            ) : (
              <>
                {hud.zone === 'WORKSHOP' && (
                  <button type="button" className="pw-activity-btn" disabled={overlayOpen} onClick={() => controller?.openActivity('HARD_LABOR')}>
                    Lao động chăm chỉ (Space)
                  </button>
                )}
                {hud.zone === 'LIBRARY' && (
                  <button type="button" className="pw-activity-btn" disabled={overlayOpen} onClick={() => controller?.openActivity('TRAIN_STUDY')}>
                    Tập luyện &amp; Học nghề (Space)
                  </button>
                )}
                {hud.zone === 'COURTYARD' && (
                  <button type="button" className="pw-activity-btn" disabled={overlayOpen} onClick={() => controller?.openActivity('SOCIALIZE')}>
                    Giao du sân (Space)
                  </button>
                )}
                {hud.zone === 'CELL_BLOCK' && (
                  <>
                    <button type="button" className={`pw-activity-btn${hud.nearBed ? ' active' : ''}`} disabled={overlayOpen} onClick={() => controller?.openActivity('LAY_LOW')}>
                      Nằm im giữ mình
                    </button>
                    <button type="button" className={`pw-activity-btn${!hud.nearBed ? ' active' : ''}`} disabled={overlayOpen} onClick={() => controller?.openActivity('SOCIALIZE')}>
                      Giao du buồng giam
                    </button>
                  </>
                )}
                {hud.zone === 'CANTEEN' && (
                  <button type="button" className="pw-activity-btn primary" onClick={() => controller?.openCanteen('canteen')}>Mở Căng-tin</button>
                )}
                {hud.zone === 'INFIRMARY_ALLEY' && (
                  <button type="button" className="pw-activity-btn primary" onClick={() => controller?.openCanteen(p.flags.hasInmateContact ? 'inmate' : 'black_market')}>
                    Bạn tù &amp; Chợ đen
                  </button>
                )}
                {hud.nearbyNpc && (
                  <button type="button" className="pw-activity-btn" onClick={() => controller?.interactWithNpc(hud.nearbyNpc!.id)}>
                    [E] {hud.nearbyNpc.hasPending ? `Sự kiện: ${hud.nearbyNpc.name}` : `Nói chuyện: ${hud.nearbyNpc.name}`}
                  </button>
                )}
                {!hud.nearbyNpc && hud.nearbySpot && (
                  <button type="button" className="pw-activity-btn" onClick={() => controller?.collectDiscoverySpot(hud.nearbySpot!)}>
                    [E] Khám phá: {hud.nearbySpot.title}
                  </button>
                )}
                {!hud.nearbyNpc && !hud.nearbySpot && hud.nearbyProp && (
                  <button type="button" className="pw-activity-btn" onClick={() => controller?.interactWithProp(hud.nearbyProp!)}>
                    [E] {hud.nearbyProp.label}
                  </button>
                )}
                <button type="button" className="pw-activity-btn pw-mobile-ft-btn" onClick={() => setShowFtSheet(true)}>
                  Di chuyển nhanh
                </button>
              </>
            )}
          </div>
          <span className="pw-hint">WASD / Click · E tương tác · M bản đồ · Space hoạt động</span>
        </footer>
      )}

      <ActivityOverlay
        session={hud.activitySession}
        hasPending={Boolean(run.pending || run.pendingReflection)}
        reducedMotion={reducedMotion}
        studiedFactsCount={hud.studiedFactsCount}
        shakeSeq={hud.activityShakeSeq}
        npcName={hud.activitySession?.kind === 'SOCIALIZE' ? p.cast?.[hud.activitySession.npcId] : undefined}
        getTimingPos={getTimingPos}
        onHitTiming={() => {
          const res = controller?.hitWorkshopTiming(reducedMotion)
          if (!res || res.ignored) return
          if (res.completed) audioRef.current?.playFeedback('complete')
          else if (res.perfect) audioRef.current?.playFeedback('perfect', res.hits)
          else if (res.hit) audioRef.current?.playFeedback('hit', res.hits)
          else audioRef.current?.playFeedback('miss')
        }}
        onSelectQuizTerm={id => controller?.selectQuizTerm(id)}
        onSelectQuizDef={id => {
          const res = controller?.selectQuizDef(id)
          if (!res) return
          if (res.completed) audioRef.current?.playFeedback('complete')
          else if (res.matched) audioRef.current?.playFeedback('hit', res.streak)
          else audioRef.current?.playFeedback('miss')
        }}
        onChooseTopic={t => controller?.chooseSocializeTopic(t)}
        onFinishSocialize={() => {
          controller?.finishSocialize()
          audioRef.current?.playFeedback('complete')
        }}
        onInstantLayLow={() => {
          if (controller?.doInstantLayLow()) audioRef.current?.playFeedback('complete')
        }}
        onResolveCellCheck={choice => {
          if (controller?.doInstantLayLow(choice)) audioRef.current?.playFeedback('complete')
        }}
        onSleepToEnd={() => controller?.sleepUntilEndOfMonth()}
        onOpenLawyer={() => controller?.openSolitaryLawyer()}
        onCancel={() => controller?.cancelActivity()}
      />

      {(hud.dialogueNpcId || hud.propDialogue) && (
        <DialogueBubble
          npcId={hud.dialogueNpcId ?? undefined}
          flavor={hud.propDialogue ?? undefined}
          cast={p.cast}
          relationships={p.relationships}
          hasInmateContact={p.flags.hasInmateContact}
          onOpenCanteen={tab => controller?.openCanteen(tab)}
          onClose={() => controller?.closeDialogue()}
        />
      )}

      {hud.canteenOpen && (
        <div className="modal-backdrop" role="presentation" onClick={() => controller?.closeCanteen()}>
          <div className="pw-canteen-modal" onClick={e => e.stopPropagation()}>
            <CanteenActions initialTab={hud.canteenTab} onlyAction={hud.canteenOnlyAction ?? undefined} allowedCategories={hud.canteenCategories} />
            <div className="pw-modal-foot"><button type="button" onClick={() => controller?.closeCanteen()}>Đóng (Esc)</button></div>
          </div>
        </div>
      )}

      <FastTravelSheet
        open={showFtSheet}
        currentZone={hud.zone}
        unlockedZones={hud.unlockedZones}
        inSolitary={hud.inSolitary}
        onSelect={z => controller?.fastTravelToZone(z)}
        onClose={() => setShowFtSheet(false)}
      />

      <FullMapModal
        open={hud.fullMapOpen}
        renderState={hud.fullMapOpen && controller ? controller.getRenderState() : null}
        unlockedZones={hud.unlockedZones}
        inSolitary={hud.inSolitary}
        onSelectZone={z => controller?.fastTravelToZone(z)}
        onClose={() => controller?.setFullMapOpen(false)}
      />

      {showCompare && (
        <div className="modal-backdrop" role="presentation" onClick={() => setShowCompare(false)}>
          <div className="pw-compare-modal" role="dialog" aria-modal="true" aria-label="Đối chiếu 4 quốc gia" onClick={e => e.stopPropagation()}>
            <ParallelComparison />
            <div className="pw-modal-foot"><button type="button" onClick={() => setShowCompare(false)}>Đóng (Esc)</button></div>
          </div>
        </div>
      )}

      <EventModal pendingOpen={hud.eventModalOpen} onDeferPending={() => controller?.closeEventModal()} />
      <ReflectionModal />
    </main>
  )
}
