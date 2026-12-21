import { archetypeLabels, statNames } from './catalog.ts'
import { formatFunds } from './currency.ts'
import { getDominantArchetype } from './rules.ts'
import type { Entry, Run, Stats } from './types.ts'

type CoreStat = 'health' | 'sanity' | 'rehab' | 'respect'

const trend: Record<CoreStat, { up: string; down: string }> = {
  health: { up: 'cơ thể khỏe lên', down: 'sức khỏe hao mòn' },
  sanity: { up: 'tinh thần vững hơn', down: 'tinh thần sa sút' },
  rehab: { up: 'tiến bộ trong cải tạo', down: 'việc cải tạo thụt lùi' },
  respect: { up: 'được nể hơn trong buồng', down: 'uy tín trong buồng giảm' },
}

const signed = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1, signDisplay: 'exceptZero' })

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Narrative 3-month recap so the player can read the direction of the run, not only single monthly lines. */
export function quarterRecap(run: Run, start: Stats, month: number): Entry {
  const p = run.player
  const year = Math.ceil(month / 12)
  const quarter = Math.floor(((month - 1) % 12) / 3) + 1
  const parts: string[] = []

  const moves = (Object.keys(trend) as CoreStat[])
    .map(key => ({ key, delta: Math.round((p.stats[key] - start[key]) * 10) / 10 }))
    .filter(move => Math.abs(move.delta) >= 3)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 2)
  if (moves.length) {
    const phrases = moves.map(({ key, delta }) => {
      const words = delta > 0 ? trend[key].up : trend[key].down
      return `${words}${Math.abs(delta) >= 10 ? ' rõ rệt' : ''} (${statNames[key]} ${signed.format(delta)})`
    })
    parts.push(capitalize(phrases.join(', ')) + '.')
  } else {
    parts.push('Ba tháng trôi qua lặng lẽ, các chỉ số gần như đứng yên.')
  }

  const fundsDelta = p.stats.funds - start.funds
  if (Math.abs(fundsDelta) >= 30) {
    parts.push(`Tiền lưu ký ${formatFunds(fundsDelta, p.countryId, { signed: true })}.`)
  }

  const dominant = getDominantArchetype(p.archetypeScores)
  if (dominant) parts.push(`Các lựa chọn của bạn đang nghiêng về hướng ${archetypeLabels[dominant].toLowerCase()}.`)

  const weakest = (Object.keys(trend) as CoreStat[]).reduce((low, key) => (p.stats[key] < p.stats[low] ? key : low))
  if (p.stats[weakest] < 35) parts.push(`Cần để ý: ${statNames[weakest].toLowerCase()} chỉ còn ${Math.round(p.stats[weakest])}.`)

  parts.push(p.status === 'RELEASED'
    ? `Đã qua ${p.postMonth}/36 tháng tái hòa nhập.`
    : `Án còn ${p.sentenceRemaining} tháng.`)

  return { month, title: `Nhìn lại quý ${quarter}, năm ${year}`, text: parts.join(' '), kind: 'quarter' }
}
