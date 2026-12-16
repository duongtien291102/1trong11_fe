import { useStore } from 'zustand'
import { gameSession, stanceNames, type Stance } from '../../../entities/game-session'
import './actions.css'

const stanceDetails: Record<Stance, string> = {
  HARD_LABOR: '+2 Cải tạo · +15 Funds · −2 Sức khỏe',
  TRAIN_STUDY: '+2 Sức khỏe (−5 Funds nếu ≥ 10) · +2 Tinh thần · +1 Cải tạo',
  SOCIALIZE: '+3 Uy tín · −1 Cải tạo · −10 Funds (8% vi phạm nếu Cải tạo < 35)',
  LAY_LOW: '+1 Tinh thần · +1 Cải tạo · −1 Uy tín · −50% rủi ro bạo lực',
}

const stanceList: Stance[] = ['HARD_LABOR', 'TRAIN_STUDY', 'SOCIALIZE', 'LAY_LOW']

export function StancePicker() {
  const run = useStore(gameSession, s => s.run)
  if (!run) return null
  const p = run.player
  const inPrison = p.status === 'IN_PRISON'
  const solitary = p.flags.solitaryMonths > 0
  const locked = !inPrison || solitary || Boolean(run.pending) || Boolean(run.ending)

  let lockNote = ''
  if (solitary) lockNote = `Đang biệt giam (${p.flags.solitaryMonths} tháng còn lại): khóa toàn bộ chế độ sinh hoạt.`
  else if (!inPrison) lockNote = 'Đã mãn hạn: chế độ sinh hoạt trong trại không còn áp dụng.'

  return (
    <section className="card action-panel" aria-labelledby="stance-heading">
      <header className="panel-head">
        <h2 id="stance-heading">Chế độ sinh hoạt hằng tháng</h2>
        <span className="panel-tag">{stanceNames[run.currentStance]}</span>
      </header>
      {lockNote && <p className="lock-note" role="status">{lockNote}</p>}
      <div className="stance-grid">
        {stanceList.map(stance => {
          const active = run.currentStance === stance
          return (
            <button
              key={stance}
              type="button"
              className={`stance-btn${active ? ' active' : ''}`}
              aria-pressed={active}
              disabled={locked}
              onClick={() => gameSession.getState().setStance(stance)}
            >
              <strong>{stanceNames[stance]}</strong>
              <small>{stanceDetails[stance]}</small>
            </button>
          )
        })}
      </div>
    </section>
  )
}
