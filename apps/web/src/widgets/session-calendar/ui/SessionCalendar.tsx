import { useStore } from 'zustand'
import { gameSession } from '../../../entities/game-session'
import './calendar.css'

export function SessionCalendar() {
  const month = useStore(gameSession, s => s.month)
  const year = Math.max(1, Math.ceil(month / 12))
  return (
    <section className="card calendar">
      <header>
        <h2>Lịch mô phỏng</h2>
        <span>Năm {year}</span>
      </header>
      <ol aria-label={`Các tháng trong năm ${year}`}>
        {Array.from({ length: 12 }, (_, i) => {
          const number = (year - 1) * 12 + i + 1
          return (
            <li
              key={i}
              aria-label={`Tháng ${number}`}
              aria-current={number === month ? 'step' : undefined}
              className={number < month ? 'past' : ''}
            >
              {i + 1}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
