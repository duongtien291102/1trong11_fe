import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useStore } from 'zustand'
import { baseMonthMs, country, crime, endingLabel, endings, gameSession, speeds, type CountryId, type Run } from '../../../entities/game-session'
import { SpeedPicker } from '../../../features/session-playback'
import { SummaryCard } from '../../../widgets/summary-card'
import logoImg from '../assets/logo.webp'
import { InstructionModal } from './InstructionModal'
import { PrivacyModal } from './PrivacyModal'
import { SpawnRoulette } from './SpawnRoulette'
import { WorldMap } from './WorldMap'

const ADULT_CONSENT_KEY = 'prison_sim_adult_verified_v1'
export const UI_MODE_KEY = 'prison_sim_ui_mode_v1'
export type UiMode = 'classic' | 'pixel2d'

function readUiMode(): UiMode {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(UI_MODE_KEY) === 'pixel2d'
      ? 'pixel2d'
      : 'classic'
  } catch {
    return 'classic'
  }
}

function saveUiMode(mode: UiMode) {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(UI_MODE_KEY, mode)
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function readAdultConsent(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(ADULT_CONSENT_KEY) === '1'
  } catch {
    return false
  }
}

function saveAdultConsent() {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(ADULT_CONSENT_KEY, '1')
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

interface Props {
  onEnter: () => void
  onEnterPixel2d: () => void
  onMultiplayer: () => void
  onTheme: () => void
  onFont: () => void
  largeFont: boolean
}

export function EntryScreen({ onEnter, onEnterPixel2d, onMultiplayer, onTheme, onFont, largeFont }: Props) {
  const run = useStore(gameSession, s => s.run)
  const history = useStore(gameSession, s => s.history)
  const [adultVerified, setAdultVerified] = useState<boolean>(() => readAdultConsent())
  const [uiMode, setUiMode] = useState<UiMode>(() => readUiMode())
  const [gateIntent, setGateIntent] = useState<'solo' | 'pixel2d' | 'new' | 'mp' | 'info' | null>(null)
  const [show2dConflict, setShow2dConflict] = useState(false)
  const confirmBtnRef = useRef<HTMLButtonElement>(null)
  const [rouletteRun, setRouletteRun] = useState<{
    playerName: string
    countryId: CountryId
    crimeId: string
    sentenceTotal: number
    targetMode: UiMode
  } | null>(null)
  const [showInstructions, setShowInstructions] = useState(false)
  const [showPrivacy, setShowPrivacy] = useState(false)
  const [viewingRun, setViewingRun] = useState<Run | null>(null)

  const activeRun = run && !run.ending ? run : null

  useEffect(() => {
    if (!viewingRun) return
    function onKeyDown(e: globalThis.KeyboardEvent) {
      if (e.key === 'Escape') setViewingRun(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [viewingRun])

  function selectMode(mode: UiMode) {
    setUiMode(mode)
    saveUiMode(mode)
  }

  function startNewLife(mode: UiMode = 'classic') {
    const state = gameSession.getState()
    if (state.run?.ending) state.nextRun()
    else if (state.run) state.abandonRun()
    if (mode === 'pixel2d') {
      gameSession.getState().start(undefined, 'VN', undefined, { forceCountry: true })
    } else {
      gameSession.getState().start()
    }
    const created = gameSession.getState().run
    if (created) {
      setRouletteRun({
        playerName: created.player.name,
        countryId: created.player.countryId,
        crimeId: created.player.crimeId,
        sentenceTotal: created.player.sentenceTotal,
        targetMode: mode,
      })
    }
  }

  useEffect(() => {
    if (gateIntent) {
      confirmBtnRef.current?.focus()
    }
  }, [gateIntent])

  function proceedPixel2d() {
    if (activeRun) {
      if (activeRun.player.countryId === 'VN' && activeRun.player.status === 'IN_PRISON') {
        onEnterPixel2d()
        return
      }
      setShow2dConflict(true)
      return
    }
    startNewLife('pixel2d')
  }

  function proceedSolo() {
    if (uiMode === 'pixel2d') {
      proceedPixel2d()
      return
    }
    if (activeRun) {
      onEnter()
      return
    }
    startNewLife('classic')
  }

  function handleStart() {
    if (!adultVerified) {
      setGateIntent(uiMode === 'pixel2d' ? 'pixel2d' : 'solo')
      return
    }
    proceedSolo()
  }

  function handleMultiplayerClick() {
    if (!adultVerified) {
      setGateIntent('mp')
      return
    }
    onMultiplayer()
  }

  function confirmAdultGate() {
    saveAdultConsent()
    setAdultVerified(true)
    const intent = gateIntent
    setGateIntent(null)
    if (intent === 'new') startNewLife(uiMode)
    else if (intent === 'pixel2d') proceedPixel2d()
    else if (intent === 'solo') proceedSolo()
    else if (intent === 'mp') onMultiplayer()
  }

  function handleGateKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      e.preventDefault()
      setGateIntent(null)
    }
  }

  return (
    <main className="entry">
      <nav className="entry-nav" aria-label="Điều hướng">
        <a className="button" href="#setup">Thiết lập ván ›</a>
        <button type="button" className="button" onClick={() => setShowInstructions(true)}>Hướng dẫn</button>
        <button type="button" className="button" onClick={() => setShowPrivacy(true)}>Bảo mật</button>
        <div className="language">
          <button type="button" onClick={onFont} aria-pressed={largeFont} aria-label="Tăng cỡ chữ">A+</button>
          <button type="button" onClick={onTheme} aria-label="Đổi giao diện sáng hoặc tối">◐</button>
          <span lang="vi">Tiếng Việt</span>
        </div>
      </nav>
      <div className="entry-grid">
        <section className="intro" id="intro">
          <p className="kicker">
            <span className="badge-18">18+</span> Mô phỏng cuộc sống trong trại giam · 4 quốc gia ·{' '}
            <button type="button" className="link-inline-btn" onClick={() => setGateIntent('info')}>
              Cảnh báo nội dung
            </button>
          </p>
          <h1><img className="entry-logo" src={logoImg} alt="1 trong 11 triệu" /></h1>
          <p className="lede">
            Một tháng trôi qua sau song sắt. Cũng tháng ấy, ở một nơi khác, một người có cùng xuất phát điểm với bạn sẽ sống ra sao?
          </p>
          <div className="figures">
            <div><strong>4</strong><span>Quốc gia trong thiết kế mô phỏng</span></div>
            <div><strong>30</strong><span>Tội danh khởi tạo (tối thiểu 60 tháng)</span></div>
            <div><strong>1</strong><span>Tháng cho mỗi bước thời gian</span></div>
          </div>
          <section className="setup" id="setup" aria-labelledby="setup-title">
            <h2 id="setup-title">Thiết lập nhập trại</h2>
            <div className="mode-picker" role="radiogroup" aria-label="Chế độ giao diện">
              <button
                type="button"
                role="radio"
                aria-checked={uiMode === 'classic'}
                className={`mode-btn${uiMode === 'classic' ? ' active' : ''}`}
                onClick={() => selectMode('classic')}
              >
                Cổ điển (Văn bản)
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={uiMode === 'pixel2d'}
                className={`mode-btn${uiMode === 'pixel2d' ? ' active' : ''}`}
                onClick={() => selectMode('pixel2d')}
              >
                Bản đồ 2D Pixel — VN (Beta)
              </button>
            </div>
            <div className="speed-row">
              <span className="speed-label">Tốc độ khởi đầu</span>
              <SpeedPicker />
            </div>
            <p>
              {uiMode === 'pixel2d'
                ? 'Chế độ 2D Pixel mở riêng cho trại giam Việt Nam (1 tháng = 60 giây hoạt động, dùng chung dữ liệu với Cổ điển).'
                : 'Quốc gia và tên nhân vật được chọn ngẫu nhiên khi nhập trại. Bạn có thể đổi tốc độ hoặc tạm dừng ngay trong ván.'}
            </p>
          </section>
        </section>
        <aside className="entry-side">
          <WorldMap />
          <section className="card rhythm">
            <h2>Thời gian trong ván trôi thế nào?</h2>
            <p>Số tháng mô phỏng trong 1 phút thực ở từng tốc độ.</p>
            {speeds.map(speed => (
              <div className="bar-row" key={speed}>
                <span>{speed}×</span>
                <i aria-hidden="true"><b style={{ width: (speed / Math.max(...speeds) * 100) + '%' }} /></i>
                <span>{60000 / baseMonthMs * speed} tháng</span>
              </div>
            ))}
          </section>
          <section className="card lives-card" aria-labelledby="lives-heading">
            <header className="lives-head">
              <h2 id="lives-heading">Các cuộc đời đã trải qua</h2>
              <span className="lives-count">{(activeRun ? 1 : 0) + history.length} hồ sơ</span>
            </header>
            {!activeRun && history.length === 0 ? (
              <p className="lives-empty">Chưa có cuộc đời nào được ghi nhận. Hãy bắt đầu nhập trại để tạo hồ sơ đầu tiên.</p>
            ) : (
              <ul className="lives-list">
                {activeRun && (
                  <li className="life-row life-active">
                    <div className="life-info">
                      <div className="life-title-row">
                        <strong>{activeRun.player.name}</strong>
                        <span className="life-badge active">Đang diễn ra</span>
                      </div>
                      <span className="life-meta">
                        {country(activeRun.player.countryId).name} · {crime(activeRun.player.crimeId)?.name ?? activeRun.player.crimeId} · {activeRun.currentMonth === 0 ? 'Nhập trại' : `Tháng ${activeRun.currentMonth}`}
                      </span>
                    </div>
                    <button type="button" className="life-action active" onClick={handleStart}>
                      Tiếp tục
                    </button>
                  </li>
                )}
                {history.map(item => {
                  const endingTitle = item.ending ? endings[item.ending] : ''
                  const variant = item.ending === 'REHABILITATED' ? ` · ${endingLabel(item)}` : ''
                  return (
                    <li key={item.seed} className="life-row">
                      <div className="life-info">
                        <div className="life-title-row">
                          <strong>{item.player.name}</strong>
                          <span className="life-badge">{endingTitle}{variant}</span>
                        </div>
                        <span className="life-meta">
                          {country(item.player.countryId).name} · {crime(item.player.crimeId)?.name ?? item.player.crimeId} · {item.currentMonth} tháng
                        </span>
                      </div>
                      <button type="button" className="life-action" onClick={() => setViewingRun(item)}>
                        Xem kết quả
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>
      <div className="start-dock">
        <button type="button" className="primary" onClick={handleStart}>
          {activeRun ? 'Tiếp tục ván' : 'Nhập trại (Bắt đầu ván)'}
        </button>
        {activeRun && (
          <button type="button" className="new-life-btn" onClick={() => adultVerified ? startNewLife(uiMode) : setGateIntent('new')}>
            Cuộc đời mới
          </button>
        )}
        <button
          type="button"
          title="2–3 đồng phạm cùng một vụ án bị giam chung phân khu. Đối mặt hỏi cung mật và biến cố sinh tồn."
          onClick={handleMultiplayerClick}
        >
          Chơi nhiều người (Đồng phạm)
        </button>
      </div>
      {viewingRun && (
        <div className="modal-backdrop" role="presentation" onClick={() => setViewingRun(null)}>
          <div className="history-modal-wrap" role="dialog" aria-modal="true" aria-label="Kết quả cuộc đời đã trải qua" onClick={e => e.stopPropagation()}>
            <SummaryCard runOverride={viewingRun} onClose={() => setViewingRun(null)} />
          </div>
        </div>
      )}
      <InstructionModal open={showInstructions} onClose={() => setShowInstructions(false)} />
      <PrivacyModal open={showPrivacy} onClose={() => setShowPrivacy(false)} />
      {gateIntent && (
        <div className="modal-backdrop" role="presentation" onKeyDown={handleGateKeyDown}>
          <section
            className="card adult-gate-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="adult-gate-title"
            aria-describedby="adult-gate-desc"
          >
            <span className="intake-kicker">NHÃN ĐỘ TUỔI 18+ · CẢNH BÁO NỘI DUNG TRƯỞNG THÀNH</span>
            <h2 id="adult-gate-title">Trải nghiệm tâm lý tội phạm &amp; góc khuất trại giam</h2>
            <div id="adult-gate-desc" className="adult-gate-body">
              <p>
                Trò chơi được gắn nhãn <strong>18+</strong>, khắc họa trực diện các áp lực sinh tồn khắc nghiệt sau song sắt và giai đoạn hậu mãn hạn:
              </p>
              <ul>
                <li>Bạo lực buồng giam, thanh trừng băng nhóm, đâm lén và đòi nợ máu.</li>
                <li>Khủng hoảng tâm thần trong biệt giam, sang chấn, tự hại và sốc chất cấm lậu.</li>
                <li>Lạm dụng quyền lực, chèn ép thân xác, phản bội hôn nhân và bóc lột người có án tích.</li>
              </ul>
              <p className="adult-gate-note">
                <strong>Ranh giới dữ liệu:</strong> Các tình tiết cốt truyện và nhân vật là kịch bản mô phỏng hư cấu; mọi số liệu thống kê thực tế được hiển thị tách biệt kèm nguồn kiểm chứng.
              </p>
            </div>
            <div className="mp-actions">
              <button ref={confirmBtnRef} type="button" className="primary" onClick={confirmAdultGate}>
                {gateIntent === 'info' ? 'Đã hiểu (Đủ 18 tuổi)' : 'Tôi đủ 18 tuổi — Tiếp tục'}
              </button>
              <button type="button" onClick={() => setGateIntent(null)}>
                Quay lại
              </button>
            </div>
          </section>
        </div>
      )}
      {show2dConflict && activeRun && (
        <div className="modal-backdrop" role="presentation" onClick={() => setShow2dConflict(false)}>
          <section className="card adult-gate-modal" role="dialog" aria-modal="true" aria-labelledby="conflict-2d-title" onClick={e => e.stopPropagation()}>
            <span className="intake-kicker">CHẾ ĐỘ 2D PIXEL — VIỆT NAM</span>
            <h2 id="conflict-2d-title">Ván hiện tại không chơi được ở chế độ 2D</h2>
            <p className="adult-gate-body">
              Ván đang lưu thuộc quốc gia <strong>{country(activeRun.player.countryId).name}</strong>
              {activeRun.player.status === 'RELEASED' ? ' và đã mãn hạn (hậu phóng thích).' : '.'}
              {' '}Bản đồ 2D Pixel hiện chỉ hỗ trợ giai đoạn trong trại tại Việt Nam.
            </p>
            <div className="mp-actions">
              <button
                type="button"
                className="primary"
                onClick={() => {
                  setShow2dConflict(false)
                  selectMode('classic')
                  onEnter()
                }}
              >
                Tiếp tục ở Cổ điển
              </button>
              <button
                type="button"
                onClick={() => {
                  setShow2dConflict(false)
                  startNewLife('pixel2d')
                }}
              >
                Bỏ ván và bắt đầu ván VN mới
              </button>
              <button type="button" onClick={() => setShow2dConflict(false)}>Quay lại</button>
            </div>
          </section>
        </div>
      )}
      {rouletteRun && (
        <SpawnRoulette
          playerName={rouletteRun.playerName}
          countryId={rouletteRun.countryId}
          crimeId={rouletteRun.crimeId}
          sentenceTotal={rouletteRun.sentenceTotal}
          onComplete={() => {
            const target = rouletteRun.targetMode
            setRouletteRun(null)
            if (target === 'pixel2d') onEnterPixel2d()
            else onEnter()
          }}
        />
      )}
    </main>
  )
}
