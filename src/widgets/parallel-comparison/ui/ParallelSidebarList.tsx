import { useStore } from 'zustand'
import { country, endings, gameSession, type Actor } from '../../../entities/game-session'
import './comparison.css'

interface Props {
  onOpenDetail: () => void
}

function npcStateText(a: Actor): string {
  if (a.status === 'IN_PRISON') return `Thụ án · còn ${a.sentenceRemaining} th`
  if (a.status === 'RELEASED') return `Hậu mãn hạn · ${a.postMonth}/36 th`
  return endings[a.status] ?? a.status
}

export function ParallelSidebarList({ onOpenDetail }: Props) {
  const run = useStore(gameSession, s => s.run)
  if (!run) return null

  const pool = run.comparison.length === 4 ? run.comparison : [run.player, ...run.npcs]
  const npcs = pool.filter(a => a.id !== 'player')

  return (
    <section className="card parallel-sidebar" aria-labelledby="parallel-sidebar-heading">
      <header className="ps-head">
        <h2 id="parallel-sidebar-heading">Cùng một bản án ở 3 nơi khác</h2>
        <span className="ps-tag">ĐỐI CHIẾU SONG SONG</span>
      </header>
      <ul className="ps-list">
        {npcs.map(npc => {
          const c = country(npc.countryId)
          return (
            <li key={npc.id}>
              <button type="button" className="ps-row" onClick={onOpenDetail}>
                <div className="ps-left">
                  <strong>{c.name}</strong>
                  <small>
                    {c.gameplayTuning.difficulty} · SK {Math.round(npc.stats.health)} · TT {Math.round(npc.stats.sanity)} · CT {Math.round(npc.stats.rehab)}
                  </small>
                </div>
                <span className={`ps-status status-${npc.status.toLowerCase()}`}>
                  {npcStateText(npc)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="ps-foot">
        <span className="ps-sync">Cập nhật mỗi 6 tháng (Mốc tháng {run.comparisonMonth})</span>
        <button type="button" className="ps-link" onClick={onOpenDetail}>
          Bảng 4 cột ›
        </button>
      </div>
    </section>
  )
}
