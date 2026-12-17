import { country, purchases, statNames } from './catalog.ts'
import { random } from './random.ts'
import type { Actor, Archetype, ArchetypeScores, AutoCanteenSettings, Phase, Purchase, Stance, Stats } from './types.ts'

export const ARCHETYPE_TIE_BREAK_ORDER: readonly Archetype[] = [
  'DISCIPLINED',
  'PRAGMATIC_SURVIVOR',
  'DEFIANT',
  'CALCULATING',
]

export function defaultArchetypeScores(): ArchetypeScores {
  return { DISCIPLINED: 0, PRAGMATIC_SURVIVOR: 0, DEFIANT: 0, CALCULATING: 0 }
}

export function defaultAutoCanteen(): AutoCanteenSettings {
  return {
    enabled: false,
    medicine: true,
    medicineBelow: 45,
    letter: true,
    lawyer: true,
    discipline: true,
  }
}

export function getDominantArchetype(scores: ArchetypeScores): Archetype | null {
  const maxScore = Math.max(...ARCHETYPE_TIE_BREAK_ORDER.map(k => scores[k] ?? 0))
  if (maxScore < 2) return null
  return ARCHETYPE_TIE_BREAK_ORDER.find(k => (scores[k] ?? 0) === maxScore) ?? null
}

export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi,n))
export function phaseOf(a: Actor): Phase {
  if (a.status === 'RELEASED') return 'POST_RELEASE'
  return a.served <= 12 ? 'EARLY' : a.served <= 48 ? 'MID' : 'LATE'
}
export function changeStats(a: Actor, delta: Partial<Stats>) {
  const before = { ...a.stats }
  for (const key of Object.keys(statNames) as (keyof Stats)[]) {
    let amount = delta[key] ?? 0
    if (amount > 0 && ((key === 'respect' && before.rehab > 70) || (key === 'rehab' && before.respect > 70))) amount *= .5
    const value = before[key] + amount
    a.stats[key] = key === 'funds' ? value : clamp(value,0,100)
  }
}
export function strike(a: Actor, amount: number) {
  const before = a.flags.strikes
  a.flags.strikes = Math.max(0,before + amount)
  if (amount > 0) {
    a.cleanMonths = 0
    if (a.status === 'IN_PRISON') a.flags.solitaryMonths += 2 * (Math.floor(a.flags.strikes / 2) - Math.floor(before / 2))
  }
}
export function purchaseAllowed(a: Actor, action: Purchase, month: number) {
  const item = purchases[action]
  if (a.status !== 'IN_PRISON' || a.spentMonth === month || a.stats.funds < item.cost) return false
  if (item.countries && !item.countries.includes(a.countryId)) return false
  if (action === 'letter') return a.countryId !== 'SV' && a.flags.familySupport < 3
  if (action === 'discipline') return a.countryId !== 'NO' && a.flags.strikes > 0
  if (action === 'lawyer') return a.lawyerBonus < .15 && a.totalReductionsCount < 2
  return true
}
export function purchase(a: Actor, action: Purchase, month: number) {
  if (!purchaseAllowed(a,action,month)) return false
  const item = purchases[action]
  a.spentMonth = month
  changeStats(a, { ...item.stats, funds: -item.cost })
  if (action === 'letter') a.flags.familySupport++
  if (action === 'us_phone_card' && a.flags.familySupport < 3) a.flags.familySupport++
  if (action === 'lawyer') a.lawyerBonus = Math.min(.15, a.lawyerBonus + .05)
  if (action === 'discipline') strike(a,-1)
  return true
}
export function reduceSentence(a: Actor, percent: number) {
  const room = Math.floor(a.sentenceTotal / 2) - a.reducedMonths
  let reduction = Math.min(room,Math.round(a.sentenceRemaining * percent / 100))
  if (reduction <= 0) return 0
  if (a.sentenceRemaining - reduction <= 6 && a.sentenceRemaining <= room) reduction = a.sentenceRemaining
  a.sentenceRemaining -= reduction
  a.reducedMonths += reduction
  a.totalReductionRatio = a.reducedMonths / a.sentenceTotal
  return reduction
}
export function increaseSentence(a: Actor, months: number) {
  a.sentenceRemaining += months
  a.sentenceTotal += months
  a.totalReductionRatio = a.reducedMonths / a.sentenceTotal
}
function applyStance(a: Actor, stance: Stance) {
  switch (stance) {
    case 'HARD_LABOR': changeStats(a,{rehab:2,funds:15,health:-2}); break
    case 'TRAIN_STUDY': {
      const extra = a.stats.funds >= 10
      changeStats(a,{health: extra ? 2 : 1, funds: extra ? -5 : 0, sanity:2, rehab:1})
      break
    }
    case 'LAY_LOW': changeStats(a,{sanity:1,rehab:1,respect:-1}); break
    case 'SOCIALIZE':
      changeStats(a,{respect:3, rehab:-1, funds:-10})
      if (a.stats.rehab < 35 && random(a) < .08) strike(a,1)
  }
}
export function prisonMonth(a: Actor, stance: Stance, first: boolean, log: (message: string) => void) {
  const tuning = country(a.countryId).gameplayTuning
  const confined = a.flags.solitaryMonths > 0
  const originalStrikes = a.flags.strikes
  a.served++
  a.sentenceRemaining = Math.max(0,a.sentenceRemaining - 1)
  const grace = first && (a.countryId === 'US' || a.countryId === 'SV')
  const health = tuning.monthlyDecay.health + (grace ? 1 : 0)
  const support = a.flags.familySupport
  changeStats(a,{health: health + (support === 3 ? 1 : 0), sanity: tuning.monthlyDecay.sanity + (support >= 2 ? 1 : 0), funds: support >= 2 ? 10 : 0})
  if (a.stats.health <= 0) return
  if (confined) {
    a.flags.solitaryMonths--
    changeStats(a,{sanity:-4, health:-2})
  } else applyStance(a,stance)
  if (a.stats.health <= 0) return
  if (a.stats.respect < 20 && random(a) < .1) { changeStats(a,{health:-5,sanity:-5}); log('Bị bắt nạt trong tháng.') }
  if (a.stats.respect >= 80 && tuning.features.hasGangs) changeStats(a,{funds:15,rehab:-2})
  if (a.stats.respect >= 60 && a.stats.rehab >= 60) changeStats(a,{rehab:2})
  if (originalStrikes === a.flags.strikes && ++a.cleanMonths >= 12) {
    strike(a,-1)
    a.cleanMonths = 0
  }
  if (a.stats.health <= 0 || !a.sentenceRemaining || a.served % 12 || a.totalReductionsCount >= 2 || confined || a.flags.solitaryMonths || a.served / a.sentenceTotal < tuning.minSentenceRatioForReview) return
  const probability = clamp((a.stats.rehab - 50) / 100 * tuning.sentenceReviewMod - a.flags.strikes * .25 + a.lawyerBonus,0,.85)
  a.lawyerBonus = 0
  if (random(a) < probability) {
    const reduction = reduceSentence(a, 15 + random(a) * 15)
    if (reduction) { a.totalReductionsCount++; log('Xét giảm án: giảm ' + reduction + ' tháng.') }
  } else log('Kỳ xét giảm án kết thúc, thời hạn án giữ nguyên.')
}
export function assess(a: Actor) {
  if (a.stats.health <= 0) a.status = 'DECEASED'
  if (a.status !== 'IN_PRISON') return
  if (a.served > 120 && country(a.countryId).gameplayTuning.features.hasGangs && a.stats.respect >= 90 && a.flags.gangTier === 3 && a.flags.solitaryMonths === 0) a.status = 'KINGPIN'
  else if (a.sentenceRemaining === 0) a.status = 'RELEASED'
}
export function outsideMonth(a: Actor) {
  a.postMonth++
  a.debtMonths = a.stats.funds < 0 ? a.debtMonths + 1 : 0
  if (a.debtMonths === 3) {
    a.debtMonths = 0
    if (random(a) < country(a.countryId).gameplayTuning.recidivismGameplayChance) a.status = 'RECIDIVIST'
    else a.stats.funds += 50
  }
}
