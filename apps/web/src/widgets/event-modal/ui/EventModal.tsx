import { useEffect, useRef } from 'react'
import { useStore } from 'zustand'
import { archetypeLabels, castRoleLabels, choiceActualCost, choiceUnlocked, eventById, formatCastText, formatFunds, gameSession, relationshipStatus } from '../../../entities/game-session'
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
          <span className="event-phase">Tháng {run.currentMonth} · {event.priority}</span>
          <h2 id="event-modal-title">{formatCastText(event.title, p)}</h2>
          {run.pendingCause && (
            <p className="event-cause-banner" role="note">
              <strong>Hệ quả từ Tháng {run.pendingCause.originMonth}:</strong> {run.pendingCause.causeText}
            </p>
          )}
        </header>
        <p id="event-modal-desc" className="event-desc">{formatCastText(event.description, p)}</p>
        <div className="event-choices">
          {event.choices.map((choice, index) => {
            const actualCost = choiceActualCost(choice, p.countryId)
            const insufficient = Boolean(choice.dynamicCost) && p.stats.funds < actualCost
            const unlocked = choiceUnlocked(choice, p)
            const disabled = insufficient || !unlocked
            const req = choice.requireArchetype
            const relReq = choice.requireRelationship
            const currentScore = req ? (p.archetypeScores[req.archetype] ?? 0) : 0
            const currentRel = relReq ? (p.relationships?.[relReq.role] ?? 0) : 0
            const relOk = !relReq || (
              (relReq.min === undefined || currentRel >= relReq.min) &&
              (relReq.max === undefined || currentRel <= relReq.max)
            )
            const formattedCost = actualCost > 0 ? formatFunds(actualCost, p.countryId) : ''
            const tooltip = !unlocked && req && currentScore < req.minScore
              ? `Đòi hỏi thiên hướng ${archetypeLabels[req.archetype]} ≥ ${req.minScore} (hiện có ${currentScore})`
              : !unlocked && relReq && !relOk
                ? `Quan hệ với ${castRoleLabels[relReq.role]} chưa đủ điều kiện (${relationshipStatus(currentRel).label})`
                : insufficient
                  ? `Cần ${formattedCost}`
                  : undefined
            return (
              <button
                key={index}
                ref={index === (firstEnabledIdx >= 0 ? firstEnabledIdx : 0) ? firstBtn : undefined}
                type="button"
                className={`choice-btn${(req || relReq) && unlocked ? ' choice-archetype-unlocked' : ''}`}
                disabled={disabled}
                title={tooltip}
                onClick={() => gameSession.getState().choose(event.id, index, run.currentMonth)}
              >
                {req && (
                  <small className={currentScore >= req.minScore ? 'choice-arch-badge' : 'choice-warn'}>
                    {currentScore >= req.minScore
                      ? `Đòn quyết định · ${archetypeLabels[req.archetype]}`
                      : `Khóa thiên hướng · Cần ${archetypeLabels[req.archetype]} ≥ ${req.minScore} (hiện ${currentScore})`}
                  </small>
                )}
                {relReq && (
                  <small className={relOk ? 'choice-arch-badge' : 'choice-warn'}>
                    {relOk
                      ? `Mở khóa quan hệ · ${castRoleLabels[relReq.role]} (${relationshipStatus(currentRel).label})`
                      : `Khóa quan hệ · ${castRoleLabels[relReq.role]} hiện ở mức ${relationshipStatus(currentRel).label}`}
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
