import { useState } from 'react'
import { useStore } from 'zustand'
import { country, crime, endingLabel, endings, factFor, formatFunds, gameSession, statNames, type Actor, type Run } from '../../../entities/game-session'
import { endingSummaryText, exportSummaryPng } from '../model/exportCard'
import './summary.css'

interface Props {
  runOverride?: Run
  onClose?: () => void
}

function actorStatus(a: Actor): string {
  if (a.status === 'IN_PRISON') return 'Đang thụ án'
  if (a.status === 'RELEASED') return 'Hậu mãn hạn'
  return endings[a.status] ?? a.status
}

export function SummaryCard({ runOverride, onClose }: Props = {}) {
  const sessionRun = useStore(gameSession, s => s.run)
  const run = runOverride ?? sessionRun
  const readonly = Boolean(runOverride)
  const [shareNote, setShareNote] = useState('')
  const [exporting, setExporting] = useState(false)

  if (!run || !run.ending) return null

  const p = run.player
  const home = country(p.countryId)
  const crimeInfo = crime(p.crimeId)
  const variant = run.ending === 'REHABILITATED' ? endingLabel(run) : null
  const factGroup = run.ending === 'REHABILITATED' || run.ending === 'RECIDIVIST' ? 'REINTEGRATION' : 'POPULATION'
  const fact = factFor(p.countryId, factGroup)
  const showFacts = run.settings.showRealWorldFacts
  const monthlyEntries = run.eventLog.filter(entry => entry.kind === 'month')
  const causalityEntries = run.eventLog.filter(entry => Boolean(entry.cause))

  async function downloadPng(format: 'mobile' | 'desktop') {
    if (!run) return
    setExporting(true)
    setShareNote('')
    try {
      const blob = await exportSummaryPng(run, format)
      if (!blob) {
        setShareNote('Trình duyệt không hỗ trợ xuất ảnh Canvas.')
        return
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `1trong11-${p.countryId.toLowerCase()}-${format}.png`
      a.click()
      URL.revokeObjectURL(url)
      setShareNote(`Đã tải ảnh ${format === 'mobile' ? '1200×1600' : '1600×900'}.`)
    } finally {
      setExporting(false)
    }
  }

  async function shareResult() {
    if (!run || !run.ending) return
    const quote = run.finalReflection?.trim() ? `\n“${run.finalReflection.trim()}”` : ''
    const summaryText = `1 trong 11 triệu — ${p.name} (${home.name}, ${crimeInfo?.name ?? p.crimeId}): ${endings[run.ending]}${variant ? ` (${variant})` : ''} sau ${run.currentMonth} tháng.${quote}`
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: '1 trong 11 triệu — Thẻ tổng kết', text: summaryText })
        setShareNote('Đã mở hộp thoại chia sẻ.')
        return
      } catch {
        // Fallback to clipboard below
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(summaryText)
      setShareNote('Đã sao chép tóm tắt kết cục vào bộ nhớ tạm.')
    }
  }

  return (
    <section className="card summary-card" aria-labelledby="summary-heading">
      <header className="summary-head">
        <div>
          <span className="summary-kicker">THẺ HỒ SƠ TỔNG KẾT · KẾT CỤC</span>
          <h2 id="summary-heading">
            {endings[run.ending]}
            {variant && <span className="summary-variant"> · {variant}</span>}
          </h2>
          <p className="summary-desc">{endingSummaryText(run.ending)}</p>
        </div>
        {readonly ? (
          onClose && (
            <button type="button" onClick={onClose}>
              Đóng
            </button>
          )
        ) : (
          <button type="button" className="primary" onClick={() => gameSession.getState().nextRun()}>
            Chơi lượt mới
          </button>
        )}
      </header>

      <div className="summary-profile">
        <div><span>Họ tên</span><strong>{p.name}</strong></div>
        <div><span>Quốc gia</span><strong>{home.name}</strong></div>
        <div><span>Tội danh</span><strong>{crimeInfo?.name ?? p.crimeId}</strong></div>
        <div><span>Thời gian mô phỏng</span><strong>{run.currentMonth} tháng (Án gốc {p.sentenceTotal} th)</strong></div>
      </div>

      <section aria-label="5 chỉ số cuối lượt">
        <h3>5 Chỉ số cuối lượt</h3>
        <div className="summary-stats">
          {(['health', 'sanity', 'rehab', 'respect', 'funds'] as const).map(k => (
            <div key={k} className="stat-box">
              <span>{statNames[k]}</span>
              <strong>{k === 'funds' ? formatFunds(p.stats.funds, p.countryId) : Math.round(p.stats[k])}</strong>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Đối chiếu 3 tù nhân song song">
        <h3>Bảng đối chiếu 3 nhân vật song song</h3>
        <div className="summary-npc-grid">
          {run.npcs.map(npc => (
            <article key={npc.id} className="npc-card">
              <header>
                <strong>{country(npc.countryId).name}</strong>
                <span>{actorStatus(npc)}</span>
              </header>
              <p>
                Sức khỏe {Math.round(npc.stats.health)} · Tinh thần {Math.round(npc.stats.sanity)} · Cải tạo {Math.round(npc.stats.rehab)} · Uy tín {Math.round(npc.stats.respect)} · {formatFunds(npc.stats.funds, npc.countryId)}
              </p>
            </article>
          ))}
        </div>
      </section>

      {monthlyEntries.length > 0 && (
        <details>
          <summary>Đọc lại nhật ký từng tháng</summary>
          <ol className="journal journal-scroll">
            {monthlyEntries.map(entry => (
              <li key={entry.month}>
                <small>Tháng {entry.month}</small>
                <div><strong>{entry.title}</strong><span>{entry.text}</span></div>
              </li>
            ))}
          </ol>
        </details>
      )}
      {causalityEntries.length > 0 && (
        <section aria-label="Chuỗi nhân quả của bạn" className="summary-causality">
          <h3>Chuỗi nhân quả của bạn</h3>
          <ol className="summary-timeline summary-causality-list">
            {causalityEntries.map((ev, idx) => (
              <li key={`${ev.month}-${idx}`}>
                <small>Tháng {ev.month}</small>
                <span className="summary-causality-item">
                  <em className="summary-cause-label">{ev.cause}</em>
                  <span><strong>{ev.title}:</strong> {ev.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {p.majorEvents.length > 0 && (
        <section aria-label="Timeline sự kiện lớn">
          <h3>Timeline sự kiện lớn</h3>
          <ol className="summary-timeline">
            {p.majorEvents.slice(-8).map((ev, idx) => (
              <li key={`${ev.month}-${idx}`}>
                <small>Tháng {ev.month}</small>
                <span><strong>{ev.title}:</strong> {ev.text}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {showFacts && (
        <aside className="summary-fact">
          <div className="summary-fact-head">
            <strong>Dữ liệu thực tế ({home.name} · {fact.date})</strong>
          </div>
          <p>{fact.text}</p>
          {fact.sources.length > 0 && (
            <p className="summary-sources">
              Nguồn:{' '}
              {fact.sources.map((s, i) => (
                <span key={s.id}>
                  {i > 0 ? ' · ' : ''}
                  <a href={s.url} target="_blank" rel="noopener noreferrer">{s.name} ↗</a>
                </span>
              ))}
            </p>
          )}
          <p className="summary-sep">
            Phân tách dữ liệu: Số liệu trên là thống kê nghiên cứu thực tế, tách biệt hoàn toàn với hệ số cân bằng gameplay (<code>gameplayTuning</code>).
          </p>
        </aside>
      )}

      {readonly ? (
        run.finalReflection?.trim() && (
          <section className="summary-reflection" aria-labelledby="final-reflection-heading">
            <div className="summary-reflection-head">
              <h3 id="final-reflection-heading">Cảm nghĩ sau ván mô phỏng</h3>
            </div>
            <p className="summary-desc">“{run.finalReflection.trim()}”</p>
          </section>
        )
      ) : (
        <section className="summary-reflection" aria-labelledby="final-reflection-heading">
          <div className="summary-reflection-head">
            <h3 id="final-reflection-heading">Cảm nghĩ sau ván mô phỏng</h3>
            <span>{(run.finalReflection ?? '').length}/160</span>
          </div>
          <div className="summary-tags" role="group" aria-label="Gợi ý cảm nghĩ nhanh">
            {[
              'Chỉ một bước ngoặt khác, cả cuộc đời đã rẽ sang hướng khác.',
              'Môi trường giam giữ quyết định rất lớn cơ hội làm lại cuộc đời.',
              'Tự do là điều bình thường nhất nhưng cũng quý giá nhất.',
            ].map(tag => (
              <button
                key={tag}
                type="button"
                className="summary-tag"
                onClick={() => gameSession.getState().setFinalReflection(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
          <textarea
            rows={2}
            maxLength={160}
            value={run.finalReflection ?? ''}
            onChange={e => gameSession.getState().setFinalReflection(e.target.value)}
            placeholder="Viết 1 câu cảm nghĩ ngắn của bạn (tùy chọn)..."
          />
          <p className="summary-reflection-note">Sẽ được in trực tiếp lên ảnh Thẻ tổng kết khi tải xuống.</p>
        </section>
      )}

      <footer className="summary-actions">
        <button type="button" disabled={exporting} onClick={() => downloadPng('mobile')}>
          Tải ảnh (1200×1600)
        </button>
        <button type="button" disabled={exporting} onClick={() => downloadPng('desktop')}>
          Tải ảnh (1600×900)
        </button>
        <button type="button" onClick={shareResult}>
          Chia sẻ kết quả
        </button>
        {shareNote && <span className="share-note" role="status">{shareNote}</span>}
      </footer>
    </section>
  )
}
