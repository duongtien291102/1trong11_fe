import { useRef, useState, type FormEvent } from 'react'
import { useStore } from 'zustand'
import {
  archetypeLabels,
  baseMonthMs,
  country,
  crime,
  factFor,
  formatFunds,
  gameSession,
  getDominantArchetype,
  isPeacemaker,
  pressureWarnings,
  relationshipStatus,
  stanceNames,
  statNames,
  type FactGroup,
} from '../../../entities/game-session'
import { MonthlyFocusCard } from '../../../features/player-actions'
import { PlaybackControls } from '../../../features/session-playback'
import { EventModal } from '../../../widgets/event-modal'
import { FactCard } from '../../../widgets/fact-card'
import { ParallelComparison, ParallelSidebarList } from '../../../widgets/parallel-comparison'
import { ReflectionModal } from '../../../widgets/reflection-modal'
import { SessionCalendar } from '../../../widgets/session-calendar'
import { SummaryCard } from '../../../widgets/summary-card'
import logoImg from '../assets/logo.webp'
import { CourtyardScene } from './CourtyardScene'
import { InstructionModal } from './InstructionModal'
import { PrisonerAvatar } from './PrisonerAvatar'

interface Props {
  onRestart: () => void
  onSwitchToPixel2d?: () => void
  onTheme: () => void
  onFont: () => void
  largeFont: boolean
}

const phaseLabels = {
  EARLY: 'Giai đoạn đầu (Tháng 1–12)',
  MID: 'Giai đoạn giữa (Tháng 13–48)',
  LATE: 'Giai đoạn cuối (Tháng 49+)',
  POST_RELEASE: 'Hậu mãn hạn (36 tháng tái hòa nhập)',
}

const statBarVars: Record<'health' | 'sanity' | 'rehab' | 'respect', string> = {
  health: 'var(--stat-health)',
  sanity: 'var(--stat-sanity)',
  rehab: 'var(--stat-rehab)',
  respect: 'var(--stat-respect)',
}

export function SessionScreen({ onRestart, onSwitchToPixel2d, onTheme, onFont, largeFont }: Props) {
  const run = useStore(gameSession, s => s.run)
  const month = useStore(gameSession, s => s.month)
  const speed = useStore(gameSession, s => s.speed)
  const status = useStore(gameSession, s => s.status)
  const error = useStore(gameSession, s => s.error)
  const history = useStore(gameSession, s => s.history)
  const onboardingSeen = useStore(gameSession, s => s.onboardingSeen)

  const [tab, setTab] = useState<'journal' | 'compare'>('journal')
  const [showMemo, setShowMemo] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)
  const [intakeNote, setIntakeNote] = useState('')
  const [enteredCell, setEnteredCell] = useState(false)
  const [draft, setDraft] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)

  if (!run) return null
  const isNewbie = !run.meta.hasCompletedRun && history.length === 0

  const p = run.player
  const canSwitchTo2d = Boolean(onSwitchToPixel2d && !run.ending && p.countryId === 'VN' && p.status === 'IN_PRISON')
  const home = country(p.countryId)
  const crimeInfo = crime(p.crimeId)
  const warningText = 'warningText' in home.gameplayTuning ? home.gameplayTuning.warningText : undefined
  const peacemaker = isPeacemaker(p)
  const showFacts = run.settings.showRealWorldFacts
  const year = Math.max(1, Math.ceil(Math.max(1, month) / 12))
  const statusLabel = run.ending ? 'Đã kết thúc' : status === 'running' ? 'Đang chạy' : 'Đã tạm dừng'

  const progressRatio =
    p.status === 'IN_PRISON'
      ? Math.min(100, Math.round((p.served / p.sentenceTotal) * 100))
      : p.status === 'RELEASED'
        ? Math.min(100, Math.round((p.postMonth / 36) * 100))
        : 100

  function saveNote(event: FormEvent) {
    event.preventDefault()
    if (!draft.trim()) return
    gameSession.getState().note(draft.trim())
    setDraft('')
    field.current?.focus()
  }

  function openMemo() {
    setShowMemo(true)
    setTab('journal')
    setTimeout(() => field.current?.focus(), 0)
  }

  // Spawn / Intake view at month 0 before starting
  if (month === 0 && !run.ending && !enteredCell) {
    function beginMonth1(startPausedForNewbie: boolean) {
      const trimmed = intakeNote.trim().slice(0, 200)
      if (trimmed) {
        gameSession.getState().note(`Mục tiêu nhập trại: ${trimmed}`)
      }
      if (startPausedForNewbie) {
        setEnteredCell(true)
      } else {
        gameSession.getState().dismissOnboarding()
        gameSession.getState().play()
        gameSession.getState().advanceMonth()
      }
    }
    return (
      <main className="session intake-view">
        <header className="transport">
          <div className="transport-head">
            <h1>
              <button
                type="button"
                className="brand-home-btn"
                onClick={onRestart}
                title="Quay về trang chủ"
              >
                <img className="brand-home-logo" src={logoImg} alt="1 trong 11 triệu" />
              </button>
              {' '}· Hồ sơ nhập trại
            </h1>
            <div className="toolbar">
              {onSwitchToPixel2d && (
                <button
                  type="button"
                  disabled={!canSwitchTo2d}
                  title={canSwitchTo2d ? 'Chuyển sang bản đồ 2D Pixel (VN)' : 'Chế độ 2D Pixel chỉ khả dụng cho ván Việt Nam đang trong trại'}
                  onClick={onSwitchToPixel2d}
                >
                  Bản đồ 2D
                </button>
              )}
              <button type="button" onClick={onFont} aria-pressed={largeFont} aria-label="Tăng cỡ chữ">A+</button>
              <button type="button" aria-label="Đổi giao diện sáng hoặc tối" onClick={onTheme}>◐</button>
            </div>
          </div>
        </header>

        <div className="intake-grid">
          <section className="card intake-dossier">
            <span className="intake-kicker">QUYẾT ĐỊNH THI HÀNH ÁN · MẪU THAM CHIẾU</span>
            <h2>{p.name}</h2>
            {warningText && (
              <div className="warning-banner" role="alert">
                <span aria-hidden="true">⚠️</span> <strong>{warningText}</strong>
              </div>
            )}
            <dl className="intake-meta">
              <div><dt>Quốc gia</dt><dd>{home.name}</dd></div>
              <div><dt>Tội danh</dt><dd>{crimeInfo?.name ?? p.crimeId}</dd></div>
              <div><dt>Thời hạn tham chiếu</dt><dd>{p.sentenceTotal} tháng ({(p.sentenceTotal / 12).toFixed(1)} năm)</dd></div>
              <div><dt>Hậu phương gia đình</dt><dd>Mức {p.flags.familySupport} / 3</dd></div>
              {p.flags.isWrongful && <div><dt>Tình tiết đặc biệt</dt><dd>Án oan nghiêm trọng</dd></div>}
              {p.cast && (
                <>
                  <div><dt>Cầm đầu khu</dt><dd>{p.cast.cellBoss}</dd></div>
                  <div><dt>Bạn cùng buồng</dt><dd>{p.cast.cellmate}</dd></div>
                  <div><dt>Quản giáo phụ trách</dt><dd>{p.cast.guard}</dd></div>
                </>
              )}
            </dl>
            <h3>5 Chỉ số khởi đầu</h3>
            <div className="intake-stats">
              {(['health', 'sanity', 'rehab', 'respect', 'funds'] as const).map(k => (
                <div key={k} className="intake-stat">
                  <span>{statNames[k]}</span>
                  <strong>{k === 'funds' ? formatFunds(p.stats.funds, p.countryId) : p.stats[k]}</strong>
                </div>
              ))}
            </div>
            <fieldset>
              <legend>Sinh hoạt tháng 1</legend>
              {Object.entries(stanceNames).map(([key,label]) => (
                <label key={key} className="stance-pill">
                  <input type="radio" name="opening-stance" checked={run.currentStance === key}
                    onChange={() => gameSession.getState().setStance(key as typeof run.currentStance)} /> {label}
                </label>
              ))}
            </fieldset>
            <div className="intake-note-box">
              <label htmlFor="intake-note-input">Mục tiêu hoặc suy nghĩ ngày đầu nhập trại (tùy chọn)</label>
              <input
                id="intake-note-input"
                type="text"
                maxLength={200}
                value={intakeNote}
                onChange={e => setIntakeNote(e.target.value)}
                placeholder="Ví dụ: Cố giữ sạch hồ sơ để sớm về với gia đình..."
              />
            </div>
            <div className="intake-actions">
              <button
                type="button"
                className="primary"
                onClick={() => beginMonth1(isNewbie)}
              >
                {isNewbie ? 'Bước vào buồng giam' : 'Bắt đầu tháng 1'}
              </button>
            </div>
          </section>

          <div className="stack">
            <FactCard countryId={p.countryId} group="POPULATION" title={`Bối cảnh giam giữ tại ${home.name}`} />
            <FactCard countryId={p.countryId} group="LEGAL" title="Khung pháp lý & xét giảm án" />
          </div>
        </div>
        <ReflectionModal />
      </main>
    )
  }

  const combinedLogs = [
    ...run.eventLog.map((e, i) => ({ ...e, uid: `ev-${e.month}-${i}`, order: i, source: 'event' as const })),
    ...run.microEventLog.map((e, i) => ({ ...e, uid: `mic-${e.month}-${i}`, order: 10000 + i, source: 'micro' as const })),
  ].sort((a, b) => b.month - a.month || b.order - a.order)

  return (
    <main className="session">
      <header className="transport">
        <div className="transport-head">
          <h1>
            <button
              type="button"
              className="brand-home-btn"
              onClick={onRestart}
              title="Quay về trang chủ"
            >
              <img className="brand-home-logo" src={logoImg} alt="1 trong 11 triệu" />
            </button>
          </h1>
          <div className="clock"><strong>{month}</strong> tháng</div>
          <div className="progress">
            <span>
              {phaseLabels[run.phase]} · Năm {year} · Tiến độ án {progressRatio}% · {(baseMonthMs / speed / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} giây/tháng
            </span>
            <div aria-label="Thời gian trôi trong tháng hiện tại">
              <i
                key={`${month}-${speed}`}
                className="month-tick-bar"
                style={{
                  animationDuration: `${baseMonthMs / speed}ms`,
                  animationPlayState: status === 'running' ? 'running' : 'paused',
                }}
              />
            </div>
          </div>
        </div>
        <nav className="toolbar" aria-label="Điều khiển ván">
          <PlaybackControls />
          <button
            type="button"
            aria-pressed={showFacts}
            onClick={() => gameSession.getState().setFacts(!showFacts)}
          >
            {showFacts ? 'Ẩn dữ liệu thực tế' : 'Hiện dữ liệu thực tế'}
          </button>
          <button type="button" onClick={openMemo}>✎ Ghi chú</button>
          {onSwitchToPixel2d && (
            <button
              type="button"
              disabled={!canSwitchTo2d}
              title={canSwitchTo2d ? 'Chuyển sang bản đồ 2D Pixel (VN)' : 'Chế độ 2D Pixel chỉ khả dụng cho ván Việt Nam đang trong trại'}
              onClick={onSwitchToPixel2d}
            >
              Bản đồ 2D
            </button>
          )}
          <button type="button" onClick={() => setShowInstructions(true)}>? Hướng dẫn</button>
          <button type="button" onClick={onFont} aria-pressed={largeFont} aria-label="Tăng cỡ chữ">A+</button>
          <button type="button" aria-label="Đổi giao diện sáng hoặc tối" onClick={onTheme}>◐</button>
        </nav>
      </header>

      {error && (
        <div className="save-error" role="alert">{error}</div>
      )}

      {isNewbie && !onboardingSeen && month === 0 && !run.ending && (
        <div className="newbie-guide-banner" role="region" aria-label="Hướng dẫn nhanh ngày đầu">
          <span>
            <strong>Ngày đầu nhập trại:</strong> Xem <strong>5 chỉ số</strong> bên trái, chọn <strong>Chế độ sinh hoạt</strong> ở giữa, rồi bấm <strong>▷ Bắt đầu Tháng 1</strong>. (3 tháng đầu giữ nhịp 1× để bạn làm quen.)
          </span>
          <button
            type="button"
            className="primary"
            onClick={() => {
              gameSession.getState().dismissOnboarding()
              gameSession.getState().play()
              gameSession.getState().advanceMonth()
            }}
          >
            Đã hiểu, chạy ngay ▷
          </button>
        </div>
      )}

      {run.ending ? (
        <div className="ending-wrap">
          <SummaryCard />
        </div>
      ) : (
        <div className="dashboard">
          {/* LEFT COLUMN: Hồ sơ phạm nhân + 5 Chỉ số */}
          <aside className="stack">
            <section className="card file-card">
              <header>
                <span>Hồ sơ phạm nhân · {p.countryId}</span>
                <span>Năm {year}</span>
              </header>
              {warningText && (
                <div className="warning-banner" role="alert">
                  <span aria-hidden="true">⚠️</span> <strong>{warningText}</strong>
                </div>
              )}
              <div className="file-body">
                <PrisonerAvatar countryId={p.countryId} />
                <div>
                  <h2>{p.name}</h2>
                  <p className="crime-sub">{crimeInfo?.name ?? p.crimeId}</p>
                </div>
              </div>
              <dl>
                <div><dt>Quốc gia</dt><dd>{home.name}</dd></div>
                <div><dt>Trạng thái</dt><dd role="status">{statusLabel}</dd></div>
                <div>
                  <dt>{p.status === 'IN_PRISON' ? 'Án còn lại' : 'Hậu mãn hạn'}</dt>
                  <dd>
                    {p.status === 'IN_PRISON'
                      ? `${p.sentenceRemaining} / ${p.sentenceTotal} th`
                      : `${p.postMonth} / 36 th`}
                  </dd>
                </div>
                <div><dt>Hậu phương</dt><dd>Mức {p.flags.familySupport} / 3</dd></div>
                {home.gameplayTuning.features.hasGangs && (
                  <div><dt>Băng nhóm</dt><dd>Cấp {p.flags.gangTier} / 3</dd></div>
                )}
                <div><dt>Vi phạm (Strikes)</dt><dd>{p.flags.strikes} (sạch {p.cleanMonths}/12 th)</dd></div>
                <div><dt>Xét giảm án</dt><dd>{p.totalReductionsCount}/2 lần ({Math.round(p.totalReductionRatio * 100)}%)</dd></div>
                {p.flags.solitaryMonths > 0 && <div><dt>Biệt giam</dt><dd>{p.flags.solitaryMonths} tháng</dd></div>}
                {p.flags.isSnitch && <div><dt>Chỉ điểm</dt><dd>Đang bị nghi ngờ</dd></div>}
                {peacemaker && <div><dt>Hòa giải</dt><dd>Đang kích hoạt</dd></div>}
                {p.flags.isWrongful && <div><dt>Hồ sơ án</dt><dd>Án oan nghiêm trọng</dd></div>}
                {p.served >= 3 && (() => {
                  const dom = getDominantArchetype(p.archetypeScores)
                  return dom ? <div><dt>Thiên hướng</dt><dd>{archetypeLabels[dom]}</dd></div> : null
                })()}
                {p.cast && p.status === 'IN_PRISON' && (
                  <>
                    {(['cellBoss', 'cellmate', 'guard'] as const).map(role => {
                      const label = role === 'cellBoss' ? 'Cầm đầu khu' : role === 'cellmate' ? 'Cùng buồng' : 'Quản giáo'
                      const rel = relationshipStatus(p.relationships?.[role] ?? 0)
                      return (
                        <div key={role} className="cast-rel-row">
                          <dt>{label}</dt>
                          <dd>
                            <span>{p.cast![role]}</span>
                            <em className={`rel-pill rel-${rel.tone}`}>{rel.label}</em>
                          </dd>
                        </div>
                      )
                    })}
                  </>
                )}
              </dl>
              {p.status === 'IN_PRISON' && pressureWarnings(p.pressures).length > 0 && (
                <div className="pressure-alerts" role="status" aria-live="polite">
                  {pressureWarnings(p.pressures).map(w => (
                    <span key={w.key} className={`pressure-pill pressure-${w.tone}`}>
                      {w.tone === 'danger' ? '⚠ ' : '• '}{w.label}
                    </span>
                  ))}
                  <small className="pressure-hint">Dùng Canteen hoặc đổi Chế độ sinh hoạt để hạ áp lực.</small>
                </div>
              )}
            </section>

            <section className="card status-card" aria-labelledby="status-heading">
              <header className="status-head">
                <h2 id="status-heading">5 Chỉ số</h2>
                <span>0–100 · Funds</span>
              </header>
              <div className="stats-list" aria-label="5 chỉ số nhân vật">
                {(['health', 'sanity', 'rehab', 'respect'] as const).map(k => {
                  const val = Math.round(p.stats[k])
                  return (
                    <div key={k} className="stat-row">
                      <span className="stat-name">{statNames[k]}</span>
                      <div className="stat-bar" aria-hidden="true">
                        <i
                          style={{
                            width: `${Math.max(0, Math.min(100, val))}%`,
                            backgroundColor: statBarVars[k],
                          }}
                        />
                      </div>
                      <strong className="stat-val">{val}</strong>
                    </div>
                  )
                })}
                <div className="stat-funds-row">
                  <span className="stat-name">{statNames.funds}</span>
                  <strong className="stat-val">{formatFunds(p.stats.funds, p.countryId)}</strong>
                </div>
              </div>
            </section>
          </aside>

          {/* MIDDLE COLUMN: Scene + Compact Monthly Focus + Journal / Comparison */}
          <div className="stack middle">
            <CourtyardScene
              countryId={p.countryId}
              stance={run.currentStance}
              solitaryMonths={p.flags.solitaryMonths}
              isPostRelease={run.phase === 'POST_RELEASE'}
              gangTier={p.flags.gangTier}
              running={status === 'running'}
              caption={`${home.name} · ${run.phase === 'POST_RELEASE' ? 'Đời sống tái hòa nhập' : p.flags.solitaryMonths > 0 ? `Biệt giam (${p.flags.solitaryMonths} tháng)` : stanceNames[run.currentStance]}`}
            />

            <MonthlyFocusCard />

            <div className="view-tabs" role="tablist" aria-label="Chế độ xem thông tin">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'journal'}
                className={tab === 'journal' ? 'active' : ''}
                onClick={() => setTab('journal')}
              >
                Nhật ký ván
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'compare'}
                className={tab === 'compare' ? 'active' : ''}
                onClick={() => setTab('compare')}
              >
                Đối chiếu 4 quốc gia
              </button>
            </div>

            {tab === 'compare' ? (
              <ParallelComparison />
            ) : (
              <section className="card journal-card" aria-labelledby="journal-heading">
                <header className="journal-head">
                  <h2 id="journal-heading">Nhật ký ván</h2>
                </header>

                {showMemo && (
                  <form className="memo inline-memo" onSubmit={saveNote}>
                    <label className="sr-only" htmlFor="memo">Ghi chú của bạn</label>
                    <textarea
                      id="memo"
                      ref={field}
                      rows={2}
                      value={draft}
                      maxLength={800}
                      onChange={e => setDraft(e.target.value)}
                      placeholder="Ghi lại một suy nghĩ trong tháng này…"
                    />
                    <div className="memo-actions">
                      <button type="submit" className="primary" disabled={!draft.trim()}>Lưu vào nhật ký</button>
                      <button type="button" onClick={() => setShowMemo(false)}>Đóng</button>
                    </div>
                  </form>
                )}

                <ol className="journal journal-scroll">
                  {combinedLogs.map(item => {
                    if (item.kind === 'fact') {
                      const group = item.text as FactGroup
                      const fact = factFor(p.countryId, group)
                      return (
                        <li key={item.uid} className="journal-fact">
                          <small>Tháng {item.month}</small>
                          <div>
                            <strong>Dữ liệu thực tế ({fact.date})</strong>
                            <span>{fact.text}</span>
                          </div>
                        </li>
                      )
                    }
                    return (
                      <li key={item.uid} className={item.kind === 'quarter' ? 'journal-quarter' : undefined}>
                        <small>Tháng {item.month}</small>
                        <div>
                          <strong>{item.title}</strong>
                          {item.cause && <em className="journal-cause">{item.cause}</em>}
                          {item.choice && <em className="journal-choice">Bạn chọn: {item.choice}</em>}
                          <span>{item.text}</span>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </section>
            )}
          </div>

          {/* RIGHT COLUMN: Parallel 3 NPCs + 12-Month Calendar + FactCard */}
          <aside className="stack side-notes">
            <ParallelSidebarList onOpenDetail={() => setTab('compare')} />
            <SessionCalendar />
            <FactCard countryId={p.countryId} group={run.phase === 'POST_RELEASE' ? 'REINTEGRATION' : 'PRISON_LIFE'} />
          </aside>
        </div>
      )}

      <EventModal />
      <ReflectionModal />
      <InstructionModal open={showInstructions} onClose={() => setShowInstructions(false)} />
    </main>
  )
}
