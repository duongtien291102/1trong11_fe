import { useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { choiceActualCost, eventById, formatFunds, gameSession } from '../../../entities/game-session'
import './event-modal.css'

export function EventModal() {
  const run = useStore(gameSession, s => s.run)
  const [deferredKey, setDeferredKey] = useState<string | null>(null)
  const firstBtn = useRef<HTMLButtonElement>(null)

  const eventKey = run?.pending ? `${run.currentMonth}:${run.pending}` : null
  const isDeferred = eventKey !== null && deferredKey === eventKey

  useEffect(() => {
    if (run?.pending && !isDeferred) {
      firstBtn.current?.focus()
    }
  }, [run?.pending, isDeferred])

  if (!run || !run.pending || run.ending) return null
  const event = eventById(run.pending)
  if (!event) return null

  if (isDeferred) {
    return (
      <aside className="event-deferred-dock" role="region" aria-label="Quyết định đang chờ">
        <div className="event-deferred-info">
          <strong>Một quyết định đang chờ bạn</strong>
          <span>{event.title}</span>
        </div>
        <button
          type="button"
          className="event-reopen-btn"
          onClick={() => setDeferredKey(null)}
        >
          Mở lại
        </button>
      </aside>
    )
  }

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
          <div className="event-head-top">
            <span className="event-phase">Tháng {run.currentMonth} · {event.priority}</span>
            <button
              type="button"
              className="event-defer-btn"
              onClick={() => setDeferredKey(eventKey)}
            >
              Tạm gác lại <span aria-hidden="true">▾</span>
            </button>
          </div>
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
