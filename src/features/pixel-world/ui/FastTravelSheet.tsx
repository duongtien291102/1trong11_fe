import { ZONES, type ZoneId } from '../model/mapVn'

interface Props {
  open: boolean
  currentZone: ZoneId
  unlockedZones: ZoneId[]
  inSolitary: boolean
  onSelect: (zoneId: ZoneId) => void
  onClose: () => void
}

export function FastTravelSheet({ open, currentZone, unlockedZones, inSolitary, onSelect, onClose }: Props) {
  if (!open) return null
  return (
    <div className="modal-backdrop pw-sheet-backdrop" role="presentation" onClick={onClose}>
      <section className="card pw-sheet" role="dialog" aria-modal="true" aria-label="Di chuyển nhanh" onClick={e => e.stopPropagation()}>
        <header className="pw-sheet-head">
          <strong>Di chuyển nhanh</strong>
          <button type="button" onClick={onClose}>Đóng</button>
        </header>
        <div className="pw-sheet-list">
          {ZONES.map(z => {
            const unlocked = unlockedZones.includes(z.id)
            const disabled = !unlocked || inSolitary
            return (
              <button
                key={z.id}
                type="button"
                className={`pw-sheet-btn${currentZone === z.id ? ' active' : ''}`}
                disabled={disabled}
                onClick={() => { onSelect(z.id); onClose() }}
              >
                <span>{z.label}</span>
                <small>{!unlocked ? 'Chưa khám phá' : currentZone === z.id ? 'Đang ở đây' : 'Tới ngay'}</small>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
