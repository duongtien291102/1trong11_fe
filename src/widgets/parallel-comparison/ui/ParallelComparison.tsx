import { useState } from 'react'
import { useStore } from 'zustand'
import { comparisonNotice, country, crime, endings, formatFunds, gameSession, statNames, type Actor } from '../../../entities/game-session'
import './comparison.css'

function statusLabel(a: Actor): string {
  if (a.status === 'IN_PRISON') return 'Đang thụ án'
  if (a.status === 'RELEASED') return 'Hậu mãn hạn'
  return endings[a.status] ?? a.status
}

export function ParallelComparison() {
  const run = useStore(gameSession, s => s.run)
  const [selectedId, setSelectedId] = useState<string>('')

  if (!run) return null
  const actors = run.comparison.length === 4 ? run.comparison : [run.player, ...run.npcs]
  const activeActor = actors.find(a => a.id === selectedId) ?? actors[0]!
  const crimeName = crime(run.player.crimeId)?.name ?? run.player.crimeId

  return (
    <section className="card comparison-wrap" aria-labelledby="comparison-heading">
      <header className="comp-head">
        <div>
          <h2 id="comparison-heading">Mô phỏng song song 4 quốc gia</h2>
          <p className="comp-sub">
            Cập nhật mỗi 6 tháng (mốc gần nhất: <strong>Tháng {run.comparisonMonth}</strong>) · Tội danh chung: <strong>{crimeName}</strong>
          </p>
        </div>
      </header>

      <blockquote className="comp-disclaimer">{comparisonNotice}</blockquote>

      <div className="agency-note">
        <div>
          <strong>Người chơi (Player Agency):</strong> Tự chọn chế độ sinh hoạt, chi tiêu Canteen và phương án xử lý biến cố hằng tháng.
        </div>
        <div>
          <strong>3 Nhân vật đối chứng (Automated NPC Policy):</strong> Vận hành tự động theo quy tắc trong <code>config/npc-policy.json</code> (hồi phục khi Sức khỏe &lt; 40 &amp; Funds ≥ 60, ưu tiên tập luyện khi Sức khỏe &lt; 50, lao động khi Funds &lt; 40).
        </div>
      </div>

      <div className="comp-table-scroll">
        <table className="comp-table">
          <thead>
            <tr>
              <th>Chỉ số / Trạng thái</th>
              {actors.map(a => (
                <th key={a.id} scope="col">
                  <span className="col-country">{country(a.countryId).name}</span>
                  <small>{a.id === 'player' ? 'Bạn' : 'Đối chứng'}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Trạng thái</th>
              {actors.map(a => (
                <td key={a.id}><span className={`status-pill status-${a.status.toLowerCase()}`}>{statusLabel(a)}</span></td>
              ))}
            </tr>
            <tr>
              <th scope="row">Tiến độ án</th>
              {actors.map(a => (
                <td key={a.id}>
                  {a.status === 'IN_PRISON'
                    ? `Đã thụ ${a.served}/${a.sentenceTotal} th`
                    : a.status === 'RELEASED'
                      ? `Hậu mãn hạn ${a.postMonth}/36 th`
                      : `Tháng ${a.served + a.postMonth}`}
                </td>
              ))}
            </tr>
            {(['health', 'sanity', 'rehab', 'respect', 'funds'] as const).map(key => (
              <tr key={key}>
                <th scope="row">{statNames[key]}</th>
                {actors.map(a => (
                  <td key={a.id} className="num-cell">
                    {key === 'funds' ? formatFunds(a.stats.funds, a.countryId) : Math.round(a.stats[key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="npc-timeline" aria-label="Các mốc sự kiện lớn theo quốc gia">
        <div className="npc-tabs" role="tablist">
          {actors.map(a => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={activeActor.id === a.id}
              className={activeActor.id === a.id ? 'active' : ''}
              onClick={() => setSelectedId(a.id)}
            >
              {country(a.countryId).name} {a.id === 'player' ? '(Bạn)' : ''}
            </button>
          ))}
        </div>
        <ol className="npc-events">
          {activeActor.majorEvents.length === 0 ? (
            <li className="empty-events">Chưa có biến cố lớn được ghi nhận cho nhân vật này.</li>
          ) : (
            activeActor.majorEvents.slice(-5).reverse().map((ev, idx) => (
              <li key={`${ev.month}-${idx}`}>
                <small>Tháng {ev.month}</small>
                <div>
                  <strong>{ev.title}</strong>
                  <span>{ev.text}</span>
                </div>
              </li>
            ))
          )}
        </ol>
      </section>
    </section>
  )
}
