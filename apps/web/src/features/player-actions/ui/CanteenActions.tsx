import { useStore } from 'zustand'
import { formatFunds, gameSession, purchaseAllowed, purchases, type Actor, type Purchase } from '../../../entities/game-session'
import './actions.css'

const purchaseOrder: Purchase[] = ['medicine', 'letter', 'lawyer', 'discipline']

function disabledReason(p: Actor, action: Purchase, month: number, pending: string | null): string {
  if (pending) return 'Đang chờ xử lý biến cố'
  if (p.status !== 'IN_PRISON') return 'Chỉ dùng trong trại giam'
  if (p.spentMonth === month) return 'Đã chi tiêu 1 lần trong tháng này'
  if (action === 'letter') {
    if (p.countryId === 'SV') return 'Bị khóa tại El Salvador'
    if (p.flags.familySupport >= 3) return 'Hậu phương đã đạt tối đa (3)'
  }
  if (action === 'discipline') {
    if (p.countryId === 'NO') return 'Không áp dụng tại Na Uy'
    if (p.flags.strikes <= 0) return 'Chưa có vi phạm kỷ luật'
  }
  if (action === 'lawyer') {
    if (p.totalReductionsCount >= 2) return 'Đã đạt tối đa 2 lần giảm án'
    if (p.lawyerBonus >= 0.15) return 'Đã cộng dồn tối đa +15%'
  }
  if (p.stats.funds < purchases[action].cost) return `Cần ${formatFunds(purchases[action].cost, p.countryId)}`
  return ''
}

export function CanteenActions() {
  const run = useStore(gameSession, s => s.run)
  if (!run || run.player.status !== 'IN_PRISON') return null
  const p = run.player
  const spentThisMonth = p.spentMonth === run.currentMonth

  return (
    <section className="card action-panel" aria-labelledby="canteen-heading">
      <header className="panel-head">
        <h2 id="canteen-heading">Chi tiêu chủ động (Canteen)</h2>
        <span className="panel-tag">{spentThisMonth ? 'Đã dùng tháng này' : 'Tối đa 1 lần/tháng'}</span>
      </header>
      <div className="canteen-grid">
        {purchaseOrder.map(action => {
          const item = purchases[action]
          const allowed = !run.pending && !run.ending && purchaseAllowed(p, action, run.currentMonth)
          const reason = allowed ? '' : disabledReason(p, action, run.currentMonth, run.pending)
          return (
            <button
              key={action}
              type="button"
              className="canteen-btn"
              disabled={!allowed}
              title={reason || item.name}
              onClick={() => gameSession.getState().buy(action)}
            >
              <div className="canteen-top">
                <strong>{item.name}</strong>
                <span className="cost-chip">{formatFunds(-item.cost, p.countryId)}</span>
              </div>
              {reason && <small className="reason-note">{reason}</small>}
            </button>
          )
        })}
      </div>
    </section>
  )
}
