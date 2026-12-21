import { country, crime, endingById, endingLabel, endings, factFor, formatFunds, statNames, type Ending, type Run } from '../../../entities/game-session'

export function endingSummaryText(ending: Ending): string {
  return endingById(ending)?.summary ?? ''
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines = 4): number {
  const words = text.split(/\s+/)
  let line = ''
  let lines = 0
  let curY = y
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY)
      curY += lineHeight
      lines++
      line = word
      if (lines >= maxLines - 1) break
    } else {
      line = test
    }
  }
  if (line && lines < maxLines) {
    ctx.fillText(line, x, curY)
    curY += lineHeight
  }
  return curY
}

export async function exportSummaryPng(run: Run, format: 'mobile' | 'desktop'): Promise<Blob | null> {
  if (typeof document === 'undefined' || !run.ending) return null
  const width = format === 'mobile' ? 1200 : 1600
  const height = format === 'mobile' ? 1600 : 900
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const p = run.player
  const home = country(p.countryId)
  const crimeInfo = crime(p.crimeId)
  const fact = factFor(p.countryId, p.status === 'REHABILITATED' || p.status === 'RECIDIVIST' ? 'REINTEGRATION' : 'POPULATION')
  const title = endings[run.ending] + (run.ending === 'REHABILITATED' ? ` — ${endingLabel(run)}` : '')

  // Background & outer frame
  ctx.fillStyle = '#eaf0ed'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#f7faf8'
  ctx.strokeStyle = '#c3d2ce'
  ctx.lineWidth = 3
  ctx.fillRect(36, 36, width - 72, height - 72)
  ctx.strokeRect(36, 36, width - 72, height - 72)

  // Header bar
  ctx.fillStyle = '#911c41'
  ctx.fillRect(36, 36, width - 72, 16)

  const pad = 76
  ctx.fillStyle = '#106d69'
  ctx.font = '600 22px monospace'
  ctx.fillText('1 TRONG 11 TRIỆU · THẺ HỒ SƠ TỔNG KẾT', pad, 102)

  ctx.fillStyle = '#12252e'
  ctx.font = 'bold 48px Georgia, serif'
  ctx.fillText(title, pad, 164)

  ctx.fillStyle = '#4d6269'
  ctx.font = '24px system-ui, sans-serif'
  const summaryEnd = wrapText(ctx, endingSummaryText(run.ending), pad, 206, width - pad * 2, 34, 2)

  // Player info box
  const infoY = summaryEnd + 18
  ctx.fillStyle = '#dae4e0'
  ctx.fillRect(pad, infoY, width - pad * 2, 86)
  ctx.fillStyle = '#12252e'
  ctx.font = '600 24px system-ui, sans-serif'
  ctx.fillText(`${p.name} · ${home.name} · ${crimeInfo?.name ?? p.crimeId}`, pad + 24, infoY + 36)
  ctx.fillStyle = '#4d6269'
  ctx.font = '20px monospace'
  ctx.fillText(`Tổng thời gian: ${run.currentMonth} tháng · Án gốc: ${p.sentenceTotal} tháng · Giảm án: ${p.reducedMonths} tháng`, pad + 24, infoY + 68)

  // 5 Stats
  const statsY = infoY + 112
  ctx.fillStyle = '#12252e'
  ctx.font = 'bold 26px Georgia, serif'
  ctx.fillText('Chỉ số cuối lượt', pad, statsY)

  const statKeys = ['health', 'sanity', 'rehab', 'respect', 'funds'] as const
  const colW = (width - pad * 2) / 5
  statKeys.forEach((k, idx) => {
    const x = pad + idx * colW
    ctx.fillStyle = '#4d6269'
    ctx.font = '18px system-ui, sans-serif'
    ctx.fillText(statNames[k], x, statsY + 34)
    ctx.fillStyle = '#911c41'
    ctx.font = k === 'funds' ? 'bold 20px monospace' : 'bold 32px monospace'
    ctx.fillText(k === 'funds' ? formatFunds(p.stats.funds, p.countryId) : String(Math.round(p.stats[k])), x, statsY + 72)
  })

  // Parallel comparison
  const compY = statsY + 106
  ctx.fillStyle = '#12252e'
  ctx.font = 'bold 26px Georgia, serif'
  ctx.fillText('Đối chiếu 3 nhân vật song song', pad, compY)

  const npcColW = format === 'mobile' ? (width - pad * 2) : (width - pad * 2) / 3 - 12
  run.npcs.forEach((npc, idx) => {
    const x = format === 'mobile' ? pad : pad + idx * (npcColW + 18)
    const y = format === 'mobile' ? compY + 24 + idx * 90 : compY + 24
    const boxH = format === 'mobile' ? 76 : 106
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#c3d2ce'
    ctx.lineWidth = 2
    ctx.fillRect(x, y, npcColW, boxH)
    ctx.strokeRect(x, y, npcColW, boxH)

    ctx.fillStyle = '#12252e'
    ctx.font = 'bold 22px system-ui, sans-serif'
    const st = npc.status === 'IN_PRISON' ? 'Đang thụ án' : npc.status === 'RELEASED' ? 'Hậu mãn hạn' : (endings[npc.status] ?? npc.status)
    ctx.fillText(`${country(npc.countryId).name}: ${st}`, x + 16, y + 34)
    ctx.fillStyle = '#4d6269'
    ctx.font = '18px monospace'
    ctx.fillText(`SK ${Math.round(npc.stats.health)} · TT ${Math.round(npc.stats.sanity)} · CT ${Math.round(npc.stats.rehab)} · UT ${Math.round(npc.stats.respect)} · ${formatFunds(npc.stats.funds, npc.countryId)}`, x + 16, y + 66)
  })

  // Fact snippet & separation footer
  const factY = format === 'mobile' ? compY + 330 : compY + 168
  ctx.fillStyle = '#106d69'
  ctx.font = '600 20px monospace'
  ctx.fillText(`DỮ LIỆU NGHIÊN CỨU (${home.name} · ${fact.date})`, pad, factY)
  ctx.fillStyle = '#12252e'
  ctx.font = '21px system-ui, sans-serif'
  const afterFact = wrapText(ctx, fact.text, pad, factY + 32, width - pad * 2, 28, 3)

  ctx.fillStyle = '#4d6269'
  ctx.font = 'italic 18px system-ui, sans-serif'
  const srcNames = fact.sources.map(s => s.name).join(' · ') || 'Chưa có nguồn đối chiếu'
  ctx.fillText(`Nguồn: ${srcNames}`, pad, afterFact + 8)

  const quote = run.finalReflection?.trim()
  const topCause = [...run.eventLog].reverse().find(e => Boolean(e.cause))
  let nextY = afterFact + 36
  if (topCause) {
    const causeBoxH = format === 'mobile' ? 92 : 64
    ctx.fillStyle = '#fde8ec'
    ctx.fillRect(pad, nextY, width - pad * 2, causeBoxH)
    ctx.fillStyle = '#911c41'
    ctx.font = '600 15px monospace'
    ctx.fillText(`CHUỖI NHÂN QUẢ TIÊU BIỂU · THÁNG ${topCause.month}`, pad + 18, nextY + 24)
    ctx.fillStyle = '#12252e'
    ctx.font = '18px system-ui, sans-serif'
    wrapText(ctx, `${topCause.cause} → ${topCause.title}`, pad + 18, nextY + 48, width - pad * 2 - 36, 22, format === 'mobile' ? 2 : 1)
    nextY += causeBoxH + 14
  }
  if (quote) {
    const quoteY = nextY
    ctx.fillStyle = '#dae4e0'
    ctx.fillRect(pad, quoteY, width - pad * 2, format === 'mobile' ? 118 : 76)
    ctx.fillStyle = '#911c41'
    ctx.font = '600 16px monospace'
    ctx.fillText('CẢM NGHĨ NGƯỜI CHƠI', pad + 18, quoteY + 26)
    ctx.fillStyle = '#12252e'
    ctx.font = 'italic 20px Georgia, serif'
    wrapText(ctx, `“${quote}”`, pad + 18, quoteY + 54, width - pad * 2 - 36, 26, format === 'mobile' ? 2 : 1)
  }

  ctx.fillStyle = '#4d6269'
  ctx.font = 'italic 18px system-ui, sans-serif'
  ctx.fillText('Lưu ý: Số liệu thực tế tách biệt hoàn toàn với hệ số cân bằng trò chơi (gameplayTuning).', pad, height - 56)

  return new Promise(resolve => canvas.toBlob(blob => resolve(blob), 'image/png'))
}
