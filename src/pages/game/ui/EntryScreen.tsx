import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { baseMonthMs, country, crime, endingLabel, endings, gameSession, speeds, type CountryId, type Run } from '../../../entities/game-session'
import { SpeedPicker } from '../../../features/session-playback'
import { SummaryCard } from '../../../widgets/summary-card'
import logoImg from '../assets/logo.webp'
import { InstructionModal } from './InstructionModal'
import { SpawnRoulette } from './SpawnRoulette'
import { WorldMap } from './WorldMap'

interface Props {
  onEnter: () => void
  onTheme: () => void
  onFont: () => void
  largeFont: boolean
}

export function EntryScreen({ onEnter, onTheme, onFont, largeFont }: Props) {
  const run = useStore(gameSession, s => s.run)
  const history = useStore(gameSession, s => s.history)
  const [rouletteRun, setRouletteRun] = useState<{
    playerName: string
    countryId: CountryId
    crimeId: string
    sentenceTotal: number
  } | null>(null)
  const [showMpModal, setShowMpModal] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)
  const [viewingRun, setViewingRun] = useState<Run | null>(null)

  const activeRun = run && !run.ending ? run : null

  useEffect(() => {
    if (!viewingRun) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setViewingRun(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [viewingRun])

  function startNewLife() {
    const state = gameSession.getState()
    if (state.run?.ending) state.nextRun()
    else if (state.run) state.abandonRun()
    gameSession.getState().start()
    const created = gameSession.getState().run
    if (created) {
      setRouletteRun({
        playerName: created.player.name,
        countryId: created.player.countryId,
        crimeId: created.player.crimeId,
        sentenceTotal: created.player.sentenceTotal,
      })
    }
  }

  function handleStart() {
    if (activeRun) {
      onEnter()
      return
    }
    startNewLife()
  }

  return (
    <main className="entry">
      <nav className="entry-nav" aria-label="Điều hướng">
        <a className="button" href="#setup">Thiết lập ván ›</a>
        <button type="button" className="button" onClick={() => setShowInstructions(true)}>Hướng dẫn</button>
        <div className="language">
          <button type="button" onClick={onFont} aria-pressed={largeFont} aria-label="Tăng cỡ chữ">A+</button>
          <button type="button" onClick={onTheme} aria-label="Đổi giao diện sáng hoặc tối">◐</button>
          <span lang="vi">Tiếng Việt</span>
        </div>
      </nav>
      <div className="entry-grid">
        <section className="intro" id="intro">
          <p className="kicker">Mô phỏng cuộc sống trong trại giam · 4 quốc gia</p>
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
                    <button type="button" className="life-action active" onClick={onEnter}>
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
          <button type="button" className="new-life-btn" onClick={startNewLife}>
            Cuộc đời mới
          </button>
        )}
        <button
          type="button"
          className="mp-placeholder"
          aria-disabled="true"
          title="Chế độ nhiều người đang phát triển. Dự kiến ra mắt sau khi hoàn tất playtest Alpha."
          onClick={() => setShowMpModal(true)}
        >
          Chơi nhiều người · Sắp ra mắt
        </button>
      </div>
      {viewingRun && (
        <div className="modal-backdrop" role="presentation" onClick={() => setViewingRun(null)}>
          <div className="history-modal-wrap" role="dialog" aria-modal="true" aria-label="Kết quả cuộc đời đã trải qua" onClick={e => e.stopPropagation()}>
            <SummaryCard runOverride={viewingRun} onClose={() => setViewingRun(null)} />
          </div>
        </div>
      )}
      {showMpModal && (
        <div className="modal-backdrop" role="presentation" onClick={() => setShowMpModal(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="mp-modal-title" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <span className="modal-tag">MULTIPLAYER A2 · SẮP RA MẮT</span>
              <h2 id="mp-modal-title">Chơi nhiều người (3 người / phòng)</h2>
            </div>
            <p>
              3 người chơi thật cùng vào 1 phòng, cùng quốc gia, cùng tội danh và cùng mức án tham chiếu.
            </p>
            <p>
              Mỗi người tự chọn chế độ sinh hoạt và xử lý biến cố riêng theo từng tháng để đối chiếu kết cục sau khi ra tù.
            </p>
            <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>
              Tính năng đang được phát triển và dự kiến mở sau khi hoàn tất đợt playtest Alpha.
            </p>
            <div className="modal-actions">
              <button type="button" className="primary" onClick={() => setShowMpModal(false)}>Đã hiểu</button>
            </div>
          </div>
        </div>
      )}
      <InstructionModal open={showInstructions} onClose={() => setShowInstructions(false)} />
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
