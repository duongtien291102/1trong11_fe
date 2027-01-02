import { useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { archetypeLabels, castRoleLabels, choiceActualCost, choiceUnlocked, eventById, formatCastText, formatFunds, gameSession, relationshipStatus, statNames, type CastRole, type Stats } from '../../../entities/game-session'
import './event-modal.css'

interface Props {
  pendingOpen?: boolean
  onDeferPending?: () => void
}

export function EventModal({ pendingOpen = true, onDeferPending }: Props = {}) {
  const run = useStore(gameSession, s => s.run)
  const lastOutcome = useStore(gameSession, s => s.lastOutcome)
  const fastEvents = useStore(gameSession, s => s.fastEvents)
  const [deferredKey, setDeferredKey] = useState<string | null>(null)
  const firstBtn = useRef<HTMLButtonElement>(null)
  const continueBtn = useRef<HTMLButtonElement>(null)

  const eventKey = run?.pending ? `${run.currentMonth}:${run.pending}` : null
  const isDeferred = eventKey !== null && deferredKey === eventKey

  useEffect(() => {
    if (lastOutcome) {
      continueBtn.current?.focus()
    } else if (run?.pending && pendingOpen && !isDeferred) {
      firstBtn.current?.focus()
    }
  }, [run?.pending, pendingOpen, isDeferred, lastOutcome])

  useEffect(() => {
    if (!lastOutcome) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        gameSession.getState().dismissOutcome()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lastOutcome])

  if (!run || run.ending) return null

  if (lastOutcome) {
    const p = run.player
    const statKeys = (Object.keys(lastOutcome.deltas) as Array<keyof Stats>).filter(k => (lastOutcome.deltas[k] ?? 0) !== 0)
    const relKeys = (Object.keys(lastOutcome.relDeltas) as CastRole[]).filter(k => (lastOutcome.relDeltas[k] ?? 0) !== 0)
    return (
      <div className="modal-backdrop" role="presentation">
        <section className="card event-modal outcome-modal" role="dialog" aria-modal="true" aria-labelledby="outcome-modal-title">
          <header className="event-head">
            <span className="event-phase">Kết quả · Tháng {lastOutcome.month}</span>
            <h2 id="outcome-modal-title">{lastOutcome.title}</h2>
            {lastOutcome.cause && (
              <p className="event-cause-banner" role="note">{lastOutcome.cause}</p>
            )}
          </header>
          <p className="outcome-choice-label">Bạn chọn: <strong>{lastOutcome.choiceText}</strong></p>
          <p className="event-desc">{lastOutcome.outcomeText}</p>
          {(statKeys.length > 0 || relKeys.length > 0) && (
            <div className="outcome-chips" aria-label="Biến động chỉ số">
              {statKeys.map(k => {
                const v = lastOutcome.deltas[k]!
                const positive = v > 0
                return (
                  <span key={k} className={`outcome-chip ${positive ? 'chip-pos' : 'chip-neg'}`}>
                    {statNames[k]} {k === 'funds' ? formatFunds(v, p.countryId, { signed: true }) : `${v > 0 ? '+' : ''}${v}`}
                  </span>
                )
              })}
              {relKeys.map(role => {
                const v = lastOutcome.relDeltas[role]!
                const cur = relationshipStatus(p.relationships?.[role] ?? 0).label
                return (
                  <span key={role} className={`outcome-chip ${v > 0 ? 'chip-pos' : 'chip-neg'}`}>
                    {castRoleLabels[role]}: {cur} ({v > 0 ? '+' : ''}{v})
                  </span>
                )
              })}
            </div>
          )}
          {lastOutcome.tip && (
            <p className="outcome-tip" role="note">{lastOutcome.tip}</p>
          )}
          <div className="outcome-actions">
            <button ref={continueBtn} type="button" className="primary" onClick={() => gameSession.getState().dismissOutcome()}>
              Tiếp tục (Enter)
            </button>
            <label className="fast-events-toggle">
              <input
                type="checkbox"
                checked={fastEvents}
                onChange={e => gameSession.getState().setFastEvents(e.target.checked)}
              />
              <span>Tự đóng kết quả (Chơi nhanh)</span>
            </label>
          </div>
        </section>
      </div>
    )
  }

  if (!run.pending) return null
  if (!pendingOpen) return null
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
              onClick={() => {
                if (onDeferPending) onDeferPending()
                else setDeferredKey(eventKey)
              }}
            >
              Tạm gác lại <span aria-hidden="true">▾</span>
            </button>
          </div>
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
