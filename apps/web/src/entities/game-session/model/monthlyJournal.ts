import { statNames } from './catalog.ts'
import { formatFunds } from './currency.ts'
import type { Entry, Run, Stats, Stance } from './types.ts'

const routine: Record<Stance, string> = {
  HARD_LABOR: 'Một tháng lao động',
  TRAIN_STUDY: 'Tập luyện và đọc sách',
  SOCIALIZE: 'Giao du trong khu giam',
  LAY_LOW: 'Giữ mình trong trại',
}

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2, signDisplay: 'exceptZero' })

export function monthlyEntry(run: Run, previous: Stats, inPrison: boolean, inSolitary: boolean): Entry {
  const p = run.player
  let title: string
  let progress: string
  if (!inPrison) {
    title = 'Tháng ' + p.postMonth + ' sau mãn hạn'
    progress = 'Đã đi qua ' + p.postMonth + '/36 tháng tái hòa nhập.'
    if (p.debtMonths > 0) progress += ' Số dư đã âm ' + p.debtMonths + ' tháng liên tiếp.'
  } else {
    title = inSolitary ? 'Một tháng biệt giam' : routine[run.currentStance]
    progress = 'Án còn ' + p.sentenceRemaining + ' tháng.'
    if (inSolitary) progress += p.flags.solitaryMonths ? ' Còn ' + p.flags.solitaryMonths + ' tháng biệt giam.' : ' Đã hết thời gian biệt giam.'
    if (p.flags.familySupport >= 2) progress += ' Bạn nhận được tiếp tế từ gia đình.'
  }
  if (run.ending) title = 'Tháng cuối của ván'
  else if (inPrison && p.status === 'RELEASED') title = 'Ngày rời trại'

  const changes: string[] = []
  for (const key of Object.keys(statNames) as (keyof Stats)[]) {
    const delta = p.stats[key] - previous[key]
    if (!delta) continue
    const value = key === 'funds' ? formatFunds(delta, p.countryId, { signed: true }) : number.format(delta)
    changes.push(statNames[key] + ' ' + value)
  }
  const balance = changes.length ? changes.join(' · ') + '.' : 'Cả năm chỉ số giữ nguyên.'
  return { month: run.currentMonth, title, text: progress + ' ' + balance, kind: 'month' }
}
