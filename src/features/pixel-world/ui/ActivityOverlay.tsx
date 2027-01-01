import { useEffect, useState } from 'react'
import {
  SOCIALIZE_TOPICS, TIMING_GREEN_MAX, TIMING_GREEN_MIN, TIMING_SOFT_TIMEOUT_SEC, TIMING_TARGET_HITS,
  type ActivitySession, type SocializeTopicId,
} from '../model/activities'

interface Props {
  session: ActivitySession | null
  hasPending: boolean
  reducedMotion: boolean
  npcName?: string
  onHitTiming: () => void
  onSelectQuizTerm: (id: string) => void
  onSelectQuizDef: (id: string) => void
  onChooseTopic: (topicId: SocializeTopicId) => void
  onFinishSocialize: () => void
  onInstantLayLow: () => void
  onSleepToEnd: () => void
  onOpenLawyer: () => void
  onCancel: () => void
}

export function ActivityOverlay({
  session, hasPending, reducedMotion, npcName,
  onHitTiming, onSelectQuizTerm, onSelectQuizDef, onChooseTopic,
  onFinishSocialize, onInstantLayLow, onSleepToEnd, onOpenLawyer, onCancel,
}: Props) {
  const [focusIdx, setFocusIdx] = useState(0)

  useEffect(() => { setFocusIdx(0) }, [session?.kind])

  useEffect(() => {
    if (!session) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onCancel(); return }
      if (session.kind === 'HARD_LABOR' && e.key === ' ') {
        e.preventDefault(); onHitTiming(); return
      }
      if (session.kind === 'LAY_LOW') {
        const count = session.inSolitary ? 3 : 2
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); setFocusIdx(i => (i + 1) % count) }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); setFocusIdx(i => (i - 1 + count) % count) }
        else if (e.key === ' ') {
          e.preventDefault()
          if (focusIdx === 0) onInstantLayLow()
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
  }, [session, focusIdx, hasPending, onCancel, onHitTiming, onInstantLayLow, onSleepToEnd, onOpenLawyer, onChooseTopic, onFinishSocialize])

  if (!session) return null

  return (
    <div className="modal-backdrop" role="presentation" onClick={onCancel}>
      <section className="card pw-activity-overlay" role="dialog" aria-modal="true" aria-label="Hoạt động khu vực" onClick={e => e.stopPropagation()}>
        <header className="pw-sheet-head">
          <strong>
            {session.kind === 'HARD_LABOR' && 'Lao động xưởng (+20s)'}
            {session.kind === 'TRAIN_STUDY' && 'Học tập & Nghiên cứu (+20s)'}
            {session.kind === 'SOCIALIZE' && `Trò chuyện với ${npcName ?? (session.npcId === 'cellBoss' ? 'Cầm đầu khu' : 'Bạn cùng buồng')} (+20s)`}
            {session.kind === 'LAY_LOW' && (session.inSolitary ? 'Biệt giam — Tự trấn tĩnh' : 'Nghỉ ngơi tại giường')}
          </strong>
          <button type="button" onClick={onCancel}>Hủy (Esc)</button>
        </header>

        {session.kind === 'HARD_LABOR' && (
          <div className="pw-timing-wrap">
            <p className="pw-act-desc">
              {reducedMotion
                ? `Bấm lần lượt ${TIMING_TARGET_HITS} nút để hoàn thành kiện hàng (${session.hits}/${TIMING_TARGET_HITS}).`
                : `Bấm Space hoặc nút bên dưới khi vạch vào vùng xanh (${session.hits}/${TIMING_TARGET_HITS} nhịp).`}
            </p>
            {reducedMotion ? (
              <div className="pw-act-row">
                {[0, 1, 2].map(idx => (
                  <button key={idx} type="button" className="primary" disabled={idx !== session.hits} onClick={onHitTiming}>
                    {idx < session.hits ? '✓ Đã xong' : `Nhịp ${idx + 1}`}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <div className="pw-timing-bar" aria-label="Thanh canh nhịp lao động">
                  <span className="pw-timing-zone" style={{ left: `${TIMING_GREEN_MIN * 100}%`, width: `${(TIMING_GREEN_MAX - TIMING_GREEN_MIN) * 100}%` }} />
                  <i className="pw-timing-cursor" style={{ left: `${session.pos * 100}%` }} />
                </div>
                <div className="pw-timing-meta">
                  <span>{session.missDelaySec > 0 ? 'Lệch nhịp — chờ chút...' : 'Canh đúng vùng xanh'}</span>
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
            <p className="pw-act-desc">Ghép 3 cặp từ khóa ↔ định nghĩa thực tế ({session.matchedIds.length}/3).</p>
            <div className={`pw-quiz-grid${session.wrongFlash ? ' wrong' : ''}`}>
              <div className="pw-quiz-col">
                {session.pairs.map(p => {
                  const matched = session.matchedIds.includes(p.id)
                  const selected = session.selectedTermId === p.id
                  return (
                    <button key={p.id} type="button" className={selected ? 'active' : undefined} disabled={matched} onClick={() => onSelectQuizTerm(p.id)}>
                      {matched ? '✓ ' : ''}{p.term}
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
                <div className="pw-modal-foot">
                  <button type="button" className="primary" onClick={onFinishSocialize}>Hoàn thành (+20s · Space)</button>
                </div>
              </>
            )}
          </div>
        )}

        {session.kind === 'LAY_LOW' && (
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
        )}
      </section>
    </div>
  )
}
