import { useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { archetypeLabels, choiceActualCost, choiceUnlocked, eventById, formatCastText, formatFunds, gameSession } from '../../../entities/game-session'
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
  const firstEnabledIdx = event.choices.findIndex(choice => {
    const actualCost = choiceActualCost(choice, p.countryId)
    const insufficient = Boolean(choice.dynamicCost) && p.stats.funds < actualCost
    return !insufficient && choiceUnlocked(choice, p)
  })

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
          <h2 id="event-modal-title">{formatCastText(event.title, p)}</h2>
        </header>
        <p id="event-modal-desc" className="event-desc">{formatCastText(event.description, p)}</p>
        <div className="event-choices">
          {event.choices.map((choice, index) => {
            const actualCost = choiceActualCost(choice, p.countryId)
            const insufficient = Boolean(choice.dynamicCost) && p.stats.funds < actualCost
            const unlocked = choiceUnlocked(choice, p)
            const disabled = insufficient || !unlocked
            const req = choice.requireArchetype
            const currentScore = req ? (p.archetypeScores[req.archetype] ?? 0) : 0
            const formattedCost = actualCost > 0 ? formatFunds(actualCost, p.countryId) : ''
            const tooltip = !unlocked && req
              ? `Đòi hỏi thiên hướng ${archetypeLabels[req.archetype]} ≥ ${req.minScore} (hiện có ${currentScore})`
              : insufficient
                ? `Cần ${formattedCost}`
                : undefined
            return (
              <button
                key={index}
                ref={index === (firstEnabledIdx >= 0 ? firstEnabledIdx : 0) ? firstBtn : undefined}
                type="button"
                className={`choice-btn${req && unlocked ? ' choice-archetype-unlocked' : ''}`}
                disabled={disabled}
                title={tooltip}
                onClick={() => gameSession.getState().choose(event.id, index, run.currentMonth)}
              >
                {req && (
                  <small className={unlocked ? 'choice-arch-badge' : 'choice-warn'}>
                    {unlocked
                      ? `Đòn quyết định · ${archetypeLabels[req.archetype]}`
                      : `Khóa thiên hướng · Cần ${archetypeLabels[req.archetype]} ≥ ${req.minScore} (hiện ${currentScore})`}
                  </small>
                )}
                <span className="choice-text">
                  {formatCastText(choice.text, p)}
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
