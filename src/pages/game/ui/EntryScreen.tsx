import { useState } from 'react'
import { useStore } from 'zustand'
import { baseMonthMs, gameSession, speeds, type CountryId } from '../../../entities/game-session'
import { SpeedPicker } from '../../../features/session-playback'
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
  const [rouletteRun, setRouletteRun] = useState<{
    playerName: string
    countryId: CountryId
    crimeId: string
    sentenceTotal: number
  } | null>(null)
  const [showMpModal, setShowMpModal] = useState(false)

  function handleStart() {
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
          <p className="kicker">Mô phỏng cuộc sống trong trại giam · 4 quốc gia</p>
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
          className="mp-placeholder"
          aria-disabled="true"
          title="Chế độ nhiều người đang phát triển. Dự kiến ra mắt sau khi hoàn tất playtest Alpha."
          onClick={() => setShowMpModal(true)}
        >
          Chơi nhiều người · Sắp ra mắt
        </button>
      </div>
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
