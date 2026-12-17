import { useState } from 'react'
import { useStore } from 'zustand'
import { baseMonthMs, countries, gameSession, speeds, type CountryId } from '../../../entities/game-session'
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
  const meta = useStore(gameSession, s => s.meta)
  const [selectedCountry, setSelectedCountry] = useState<CountryId | 'RANDOM'>('RANDOM')
  const [rouletteRun, setRouletteRun] = useState<{
    playerName: string
    countryId: CountryId
    crimeId: string
    sentenceTotal: number
  } | null>(null)

  const unlocked = meta.hasCompletedRun

  function handleStart() {
    if (!run) {
      const isRandom = !unlocked || selectedCountry === 'RANDOM'
      const requested = !isRandom ? selectedCountry : undefined
      gameSession.getState().start(undefined, requested)
      const created = gameSession.getState().run
      if (isRandom && created) {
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
            {!run && (
              <div className="setup-fields">
                <fieldset className="country-picker">
                  <legend>Quốc gia nhập trại {unlocked ? '(Đã mở khóa chọn quốc gia)' : '(Mở khóa sau khi hoàn thành 1 lượt)'}</legend>
                  <label>
                    <input
                      type="radio"
                      name="country-spawn"
                      checked={selectedCountry === 'RANDOM'}
                      onChange={() => setSelectedCountry('RANDOM')}
                    />
                    <span>Ngẫu nhiên (Mặc định)</span>
                  </label>
                  {countries.map(c => {
                    const cid = c.id as CountryId
                    return (
                      <label key={cid} className={!unlocked ? 'locked' : ''}>
                        <input
                          type="radio"
                          name="country-spawn"
                          disabled={!unlocked}
                          checked={selectedCountry === cid}
                          onChange={() => setSelectedCountry(cid)}
                        />
                        <span>{c.name}</span>
                      </label>
                    )
                  })}
                </fieldset>
              </div>
            )}
            <div className="speed-row">
              <span className="speed-label">Tốc độ khởi đầu</span>
              <SpeedPicker />
            </div>
            <p>Tên nhân vật được chọn ngẫu nhiên theo quốc gia nhập trại. Bạn có thể đổi tốc độ hoặc tạm dừng ngay trong ván.</p>
          </section>
        </section>
        <aside className="entry-side">
          <WorldMap />
          <section className="card rhythm">
            <h2>Thời gian trong ván trôi thế nào?</h2>
            <p>Số tháng mô phỏng trong 15 giây thực ở từng tốc độ.</p>
            {speeds.map(speed => (
              <div className="bar-row" key={speed}>
                <span>{speed}×</span>
                <i aria-hidden="true"><b style={{ width: (speed / Math.max(...speeds) * 100) + '%' }} /></i>
                <span>{15000 / baseMonthMs * speed} tháng</span>
              </div>
            ))}
          </section>
        </aside>
      </div>
      <div className="start-dock">
        <button type="button" className="primary" onClick={handleStart}>
          {run ? 'Tiếp tục ván' : 'Nhập trại (Bắt đầu ván)'}
        </button>
      </div>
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
