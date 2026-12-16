import { useEffect, useRef } from 'react'
import { useStore } from 'zustand'
import { choiceActualCost, eventById, formatFunds, gameSession } from '../../../entities/game-session'
import './event-modal.css'

export function EventModal() {
  const run = useStore(gameSession, s => s.run)
  const firstBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (run?.pending) {
      firstBtn.current?.focus()
    }
  }, [run?.pending])

  if (!run || !run.pending || run.ending) return null
  const event = eventById(run.pending)
  if (!event) return null

  const p = run.player

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="card event-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-modal-title"
        aria-describedby="event-modal-desc"
      >
        <header className="event-head">
          <span className="event-phase">Tháng {run.currentMonth} · {event.priority}</span>
          <h2 id="event-modal-title">{event.title}</h2>
        </header>
        <p id="event-modal-desc" className="event-desc">{event.description}</p>
        <div className="event-choices">
          {event.choices.map((choice, index) => {
            const actualCost = choiceActualCost(choice, p.countryId)
            const insufficient = Boolean(choice.dynamicCost) && p.stats.funds < actualCost
            const formattedCost = actualCost > 0 ? formatFunds(actualCost, p.countryId) : ''
            const tooltip = insufficient ? `Cần ${formattedCost}` : undefined
            return (
              <button
                key={index}
                ref={index === 0 ? firstBtn : undefined}
                type="button"
                className="choice-btn"
                disabled={insufficient}
                title={tooltip}
                onClick={() => gameSession.getState().choose(event.id, index, run.currentMonth)}
              >
                <span className="choice-text">
                  {choice.text}
                  {actualCost > 0 && <strong className="choice-cost"> ({formatFunds(-actualCost, p.countryId)})</strong>}
                </span>
                {insufficient && <small className="choice-warn">Cần {formattedCost}</small>}
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
