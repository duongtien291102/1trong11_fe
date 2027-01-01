import { useEffect, useRef } from 'react'
import type { ActorRelationships, PrisonCast, PurchaseCategory } from '../../../entities/game-session'
import { getNpcDialogue, getNpcDisplayName, getNpcRelationshipBadge, type NpcId } from '../model/npcMapping'

interface Props {
  npcId?: NpcId
  flavor?: { title: string; text: string }
  cast?: PrisonCast
  relationships?: ActorRelationships
  hasInmateContact?: boolean
  onOpenCanteen: (tab: PurchaseCategory) => void
  onClose: () => void
}

export function DialogueBubble({ npcId, flavor, cast, relationships, hasInmateContact, onOpenCanteen, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { closeRef.current?.focus() }, [npcId, flavor?.title])
  const badge = npcId ? getNpcRelationshipBadge(npcId, relationships) : null
  const title = flavor ? flavor.title : (npcId ? getNpcDisplayName(npcId, cast) : '')
  const body = flavor ? flavor.text : (npcId ? `“${getNpcDialogue(npcId, relationships)}”` : '')

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section className="card pw-dialogue" role="dialog" aria-modal="true" aria-labelledby="pw-dialogue-title" onClick={e => e.stopPropagation()}>
        <header className="pw-dialogue-head">
          <strong id="pw-dialogue-title">{title}</strong>
          {badge && <em className={`rel-pill rel-${badge.tone}`}>{badge.label}</em>}
        </header>
        <p className="pw-dialogue-text">{body}</p>
        <div className="pw-dialogue-actions">
          {npcId === 'canteen_staff' && (
            <button type="button" className="primary" onClick={() => onOpenCanteen('canteen')}>Mở Căng-tin</button>
          )}
          {npcId === 'cellBoss' && (
            <button type="button" className="primary" onClick={() => onOpenCanteen(hasInmateContact ? 'inmate' : 'black_market')}>
              {hasInmateContact ? 'Trao đổi bạn tù / Chợ đen' : 'Mở Chợ đen'}
            </button>
          )}
          <button ref={closeRef} type="button" onClick={onClose}>Đóng (Esc)</button>
        </div>
      </section>
    </div>
  )
}
