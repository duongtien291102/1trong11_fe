import { useEffect, useRef, useState } from 'react'
import {
  QUIZ_CATEGORY_META, QUIZ_SOFT_BONUS_SEC, SOCIALIZE_TOPICS,
  TIMING_GREEN_MAX, TIMING_GREEN_MIN, TIMING_PERFECT_MAX, TIMING_PERFECT_MIN,
  TIMING_SOFT_TIMEOUT_SEC, TIMING_TARGET_HITS,
  getNpcMoodChip,
  type ActivitySession, type CellCheckChoice, type SocializeTopicId,
} from '../model/activities'

interface Props {
  session: ActivitySession | null
  hasPending: boolean
  reducedMotion: boolean
  studiedFactsCount: number
  shakeSeq: number
  npcName?: string
  getTimingPos?: () => number | null
  onHitTiming: () => void
  onSelectQuizTerm: (id: string) => void
  onSelectQuizDef: (id: string) => void
  onChooseTopic: (topicId: SocializeTopicId) => void
  onFinishSocialize: () => void
  onInstantLayLow: () => void
  onResolveCellCheck: (choice: CellCheckChoice) => void
  onSleepToEnd: () => void
  onOpenLawyer: () => void
  onCancel: () => void
}

export function ActivityOverlay({
  session, hasPending, reducedMotion, studiedFactsCount, shakeSeq, npcName, getTimingPos,
  onHitTiming, onSelectQuizTerm, onSelectQuizDef, onChooseTopic,
  onFinishSocialize, onInstantLayLow, onResolveCellCheck, onSleepToEnd, onOpenLawyer, onCancel,
}: Props) {
  const [focusIdx, setFocusIdx] = useState(0)
  const [shaking, setShaking] = useState(false)
  const cursorRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (session?.kind !== 'HARD_LABOR' || session.isJammed || reducedMotion || !getTimingPos) return
    let rafId = 0
    const syncCursor = () => {
      const pos = getTimingPos()
      if (pos !== null && cursorRef.current) cursorRef.current.style.left = `${pos * 100}%`
      rafId = window.requestAnimationFrame(syncCursor)
    }
    rafId = window.requestAnimationFrame(syncCursor)
    return () => window.cancelAnimationFrame(rafId)
  }, [session?.kind, session?.kind === 'HARD_LABOR' ? session.isJammed : false, reducedMotion, getTimingPos])

  useEffect(() => { setFocusIdx(0) }, [session?.kind, session?.kind === 'LAY_LOW' ? session.cellCheckActive : false])

  useEffect(() => {
    if (shakeSeq === 0 || reducedMotion) return
    setShaking(true)
    const id = window.setTimeout(() => setShaking(false), 180)
    return () => window.clearTimeout(id)
  }, [shakeSeq, reducedMotion])

  useEffect(() => {
    if (!session) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onCancel(); return }
      if (session.kind === 'HARD_LABOR' && e.key === ' ') {
        e.preventDefault()
        if (!session.isJammed && !reducedMotion && session.missDelaySec > 0) return
        onHitTiming()
        return
      }
      if (session.kind === 'LAY_LOW') {
        const count = session.cellCheckActive ? 2 : (session.inSolitary ? 3 : 2)
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); setFocusIdx(i => (i + 1) % count) }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); setFocusIdx(i => (i - 1 + count) % count) }
        else if (e.key === ' ') {
          e.preventDefault()
          if (session.cellCheckActive) onResolveCellCheck(focusIdx === 0 ? 'pretend' : 'listen')
          else if (focusIdx === 0) onInstantLayLow()
          else if (focusIdx === 1 && !hasPending) onSleepToEnd()
          else if (focusIdx === 2 && session.inSolitary) onOpenLawyer()
        }
      } else if (session.kind === 'SOCIALIZE') {
        if (session.replyText && e.key === ' ') { e.preventDefault(); onFinishSocialize(); return }
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); setFocusIdx(i => (i + 1) % SOCIALIZE_TOPICS.length) }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); setFocusIdx(i => (i - 1 + SOCIALIZE_TOPICS.length) % SOCIALIZE_TOPICS.length) }
        else if (e.key === ' ' && !session.replyText) {
          e.preventDefault()
          onChooseTopic(SOCIALIZE_TOPICS[focusIdx % SOCIALIZE_TOPICS.length]!.id)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [session, focusIdx, hasPending, reducedMotion, onCancel, onHitTiming, onInstantLayLow, onResolveCellCheck, onSleepToEnd, onOpenLawyer, onChooseTopic, onFinishSocialize])

  if (!session) return null

  const mood = session.kind === 'SOCIALIZE' ? getNpcMoodChip(session.relScore) : null
  const bonusLeftSec = session.kind === 'TRAIN_STUDY' ? Math.max(0, QUIZ_SOFT_BONUS_SEC - session.elapsedSec) : 0

  return (
    <div className="modal-backdrop" role="presentation" onClick={onCancel}>
      <section
        className={`card pw-activity-overlay${shaking ? ' pw-shake' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Hoạt động khu vực"
        onClick={e => e.stopPropagation()}
      >
        <header className="pw-sheet-head">
          <div className="pw-act-title-row">
            <strong>
              {session.kind === 'HARD_LABOR' && 'Lao động xưởng'}
              {session.kind === 'TRAIN_STUDY' && 'Học tập & Nghiên cứu'}
              {session.kind === 'SOCIALIZE' && `Trò chuyện với ${npcName ?? (session.npcId === 'cellBoss' ? 'Cầm đầu khu' : 'Bạn cùng buồng')}`}
              {session.kind === 'LAY_LOW' && (session.inSolitary ? 'Biệt giam — Tự trấn tĩnh' : 'Nghỉ ngơi tại giường')}
            </strong>
            {session.kind === 'HARD_LABOR' && session.variant === 'overtime' && (
              <span className="pw-act-chip warn">Tăng ca 1.3× (tối đa +30s)</span>
            )}
            {session.kind === 'HARD_LABOR' && session.variant === 'jammed' && (
              <span className="pw-act-chip">Ca có nguy cơ kẹt máy</span>
            )}
            {session.kind === 'TRAIN_STUDY' && session.streak >= 2 && (
              <span className="pw-act-chip good">Combo x{session.streak}</span>
            )}
            {mood && <span className={`pw-act-chip ${mood.tone}`}>{mood.label}</span>}
          </div>
          <button type="button" onClick={onCancel}>Hủy (Esc)</button>
        </header>

        {session.kind === 'HARD_LABOR' && (
          <div className="pw-timing-wrap">
            <p className="pw-act-desc">
              {session.isJammed
                ? 'Kẹt kim máy may! Bấm Gỡ kim (Space) để chạy tiếp.'
                : reducedMotion
                  ? `Bấm lần lượt ${TIMING_TARGET_HITS} nút để hoàn thành kiện hàng (${session.hits}/${TIMING_TARGET_HITS}).`
                  : `Canh vạch xanh (lõi vàng PERFECT) · ${session.hits}/${TIMING_TARGET_HITS} nhịp · ${session.perfectHits} Perfect.`}
            </p>
            {session.isJammed ? (
              <button type="button" className="primary pw-unjam-btn" onClick={onHitTiming}>
                Gỡ kim (Space)
              </button>
            ) : reducedMotion ? (
              <div className="pw-act-row">
                {[0, 1, 2].map(idx => (
                  <button key={idx} type="button" className="primary" disabled={idx !== session.hits} onClick={onHitTiming}>
                    {idx < session.hits ? '✓ Đã xong' : `Nhịp ${idx + 1}`}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <div className={`pw-timing-bar${session.missDelaySec > 0 ? ' miss' : ''}`} aria-label="Thanh canh nhịp lao động">
                  <span className="pw-timing-zone" style={{ left: `${TIMING_GREEN_MIN * 100}%`, width: `${(TIMING_GREEN_MAX - TIMING_GREEN_MIN) * 100}%` }} />
                  <span className="pw-timing-perfect" style={{ left: `${TIMING_PERFECT_MIN * 100}%`, width: `${(TIMING_PERFECT_MAX - TIMING_PERFECT_MIN) * 100}%` }} />
                  <i ref={cursorRef} className="pw-timing-cursor" style={{ left: `${session.pos * 100}%` }} />
                </div>
                <div className="pw-timing-meta">
                  <span>
                    {session.missDelaySec > 0
                      ? 'Lệch nhịp — chờ chút...'
                      : session.lastFeedback === 'perfect'
                        ? 'PERFECT!'
                        : session.lastFeedback === 'unjam'
                          ? 'Đã gỡ kim — làm tiếp!'
                          : 'Trúng lõi vàng ≥ 2 nhịp: thưởng thêm'}
                  </span>
                  <span>Tự xong sau {Math.max(0, Math.ceil(TIMING_SOFT_TIMEOUT_SEC - session.elapsedSec))}s</span>
                </div>
                <button type="button" className="primary" disabled={session.missDelaySec > 0} onClick={onHitTiming}>
                  Bấm nhịp (Space)
                </button>
              </>
            )}
          </div>
        )}

        {session.kind === 'TRAIN_STUDY' && (
          <div className="pw-quiz-wrap">
            <div className="pw-timing-meta">
              <span>Ghép 3 cặp ({session.matchedIds.length}/3) · Đã ôn {studiedFactsCount} tư liệu VN</span>
              <span>{session.mistakes === 0 && bonusLeftSec > 0 ? `Thưởng +25s: ${bonusLeftSec.toFixed(1)}s` : 'Lượt thường (+20s)'}</span>
            </div>
            <div className="pw-quiz-timer" aria-hidden="true">
              <i style={{ width: `${Math.round((bonusLeftSec / QUIZ_SOFT_BONUS_SEC) * 100)}%` }} />
            </div>
            <div className={`pw-quiz-grid${session.wrongFlash ? ' wrong' : ''}`}>
              <div className="pw-quiz-col">
                {session.pairs.map(p => {
                  const matched = session.matchedIds.includes(p.id)
                  const selected = session.selectedTermId === p.id
                  const meta = QUIZ_CATEGORY_META[p.category]
                  return (
                    <button key={p.id} type="button" className={selected ? 'active' : undefined} disabled={matched} onClick={() => onSelectQuizTerm(p.id)}>
                      <span className={`pw-quiz-cat cat-${meta.tone}`}>{meta.badge}</span>
                      <span>{matched ? '✓ ' : ''}{p.term}</span>
                    </button>
                  )
                })}
              </div>
              <div className="pw-quiz-col">
                {session.shuffledDefs.map(d => {
                  const matched = session.matchedIds.includes(d.id)
                  return (
                    <button key={d.id} type="button" disabled={matched || !session.selectedTermId} onClick={() => onSelectQuizDef(d.id)}>
                      {matched ? '✓ ' : ''}{d.definition}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {session.kind === 'SOCIALIZE' && (
          <div className="pw-social-wrap">
            {!session.replyText ? (
              <>
                <p className="pw-act-desc">Chọn 1 chủ đề để bắt chuyện:</p>
                <div className="pw-act-row">
                  {SOCIALIZE_TOPICS.map((t, idx) => (
                    <button
                      key={t.id}
                      type="button"
                      className={focusIdx === idx ? 'primary' : undefined}
                      onClick={() => onChooseTopic(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="pw-dialogue-text">“{session.replyText}”</p>
                {session.hintText && <p className="pw-social-hint">💡 {session.hintText}</p>}
                <div className="pw-modal-foot">
                  <button type="button" className="primary" onClick={onFinishSocialize}>Hoàn thành (+20s · Space)</button>
                </div>
              </>
            )}
          </div>
        )}

        {session.kind === 'LAY_LOW' && (
          session.cellCheckActive ? (
            <div className="pw-social-wrap">
              <p className="pw-act-desc">Tiếng bước chân kiểm buồng ngoài hành lang...</p>
              <div className="pw-act-row">
                <button type="button" className={focusIdx === 0 ? 'primary' : undefined} onClick={() => onResolveCellCheck('pretend')}>
                  Giả vờ ngủ
                </button>
                <button type="button" className={focusIdx === 1 ? 'primary' : undefined} onClick={() => onResolveCellCheck('listen')}>
                  Lắng nghe
                </button>
              </div>
            </div>
          ) : (
            <div className="pw-act-row">
              <button type="button" className={focusIdx === 0 ? 'primary' : undefined} onClick={onInstantLayLow}>
                {session.inSolitary ? 'Viết đơn khiếu nại (+20s)' : 'Chợp mắt (+20s)'}
              </button>
              <button type="button" className={focusIdx === 1 ? 'primary' : undefined} disabled={hasPending} title={hasPending ? 'Xử lý sự kiện hiện tại trước' : undefined} onClick={onSleepToEnd}>
                {session.inSolitary ? 'Chờ hết tháng' : 'Ngủ tới hết tháng'}
              </button>
              {session.inSolitary && (
                <button type="button" className={focusIdx === 2 ? 'primary' : undefined} onClick={onOpenLawyer}>
                  Gọi luật sư
                </button>
              )}
            </div>
          )
        )}
      </section>
    </div>
  )
}
