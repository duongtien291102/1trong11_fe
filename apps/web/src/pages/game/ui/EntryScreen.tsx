import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useStore } from 'zustand'
import { baseMonthMs, gameSession, speeds, type CountryId } from '../../../entities/game-session'
import { SpeedPicker } from '../../../features/session-playback'
import { SpawnRoulette } from './SpawnRoulette'
import { WorldMap } from './WorldMap'

const ADULT_CONSENT_KEY = 'prison_sim_adult_verified_v1'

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
  onMultiplayer: () => void
  onTheme: () => void
  onFont: () => void
  largeFont: boolean
}

export function EntryScreen({ onEnter, onMultiplayer, onTheme, onFont, largeFont }: Props) {
  const run = useStore(gameSession, s => s.run)
  const [adultVerified, setAdultVerified] = useState<boolean>(() => readAdultConsent())
  const [gateIntent, setGateIntent] = useState<'solo' | 'mp' | 'info' | null>(null)
  const confirmBtnRef = useRef<HTMLButtonElement>(null)
  const [rouletteRun, setRouletteRun] = useState<{
    playerName: string
    countryId: CountryId
    crimeId: string
    sentenceTotal: number
  } | null>(null)

  useEffect(() => {
    if (gateIntent) {
      confirmBtnRef.current?.focus()
    }
  }, [gateIntent])

  function proceedSolo() {
    if (!run) {
      gameSession.getState().start()
      const created = gameSession.getState().run
      if (created) {
        setRouletteRun({
          playerName: created.player.name,
          countryId: created.player.countryId,
          crimeId: created.player.crimeId,
          sentenceTotal: created.player.sentenceTotal,
        })
        return
      }
    }
    onEnter()
  }

  function handleStart() {
    if (!adultVerified) {
      setGateIntent('solo')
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
    if (intent === 'solo') proceedSolo()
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
        <a className="button tab-current" href="#intro">Tổng quan</a>
        <a className="button" href="#setup">Thiết lập ván ›</a>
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
          <h1><em>1</em> trong<br />11 triệu</h1>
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
            <div className="speed-row">
              <span className="speed-label">Tốc độ khởi đầu</span>
              <SpeedPicker />
            </div>
            <p>Quốc gia và tên nhân vật được chọn ngẫu nhiên khi nhập trại. Bạn có thể đổi tốc độ hoặc tạm dừng ngay trong ván.</p>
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
        </aside>
      </div>
      <div className="start-dock">
        <button type="button" className="primary" onClick={handleStart}>
          {run ? 'Tiếp tục ván' : 'Nhập trại (Bắt đầu ván)'}
        </button>
        <button
          type="button"
          title="2–3 đồng phạm cùng một vụ án bị giam chung phân khu. Đối mặt hỏi cung mật và biến cố sinh tồn."
          onClick={handleMultiplayerClick}
        >
          Chơi nhiều người (Đồng phạm)
        </button>
      </div>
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
      {rouletteRun && (
        <SpawnRoulette
          {...rouletteRun}
          onComplete={() => {
            setRouletteRun(null)
            onEnter()
          }}
        />
      )}
    </main>
  )
}
