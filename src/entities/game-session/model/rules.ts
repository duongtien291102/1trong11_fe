import { changePressures, changeRelationships } from './causality.ts'
import { country, purchaseRiskChance, purchases, statNames } from './catalog.ts'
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
    countrySpecialty1: false,
    countrySpecialty2: false,
  }
}

export function countrySpecialtyPurchases(countryId: Actor['countryId']): [Purchase, Purchase] {
  switch (countryId) {
    case 'VN': return ['vn_care_pack', 'vn_vocational_books']
    case 'US': return ['us_commissary_snack', 'us_phone_card']
    case 'SV': return ['sv_ration_trade', 'sv_cell_protection']
    case 'NO': return ['no_grocery_cook', 'no_course_material']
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
export interface PurchaseOutcome {
  ok: boolean
  caught?: boolean
  scammed?: boolean
  outcomeNote?: string
}

export function syncInmateContact(a: Actor, month: number): boolean {
  if (a.flags.hasInmateContact || a.status !== 'IN_PRISON') return false
  const hasQualifyingTag = (a.tags ?? []).some(
    t => (t.id === 'TRUSTED_INMATE' || t.id === 'GANG_MEMBER') && (t.expiresAt === null || t.expiresAt > month),
  )
  if (a.stats.respect >= 45 || hasQualifyingTag) {
    a.flags.hasInmateContact = true
    return true
  }
  return false
}

export function purchaseAllowed(a: Actor, action: Purchase, month: number) {
  const item = purchases[action]
  if (a.status !== 'IN_PRISON' || a.spentMonth === month || a.stats.funds < item.cost) return false
  if (a.flags.solitaryMonths > 0 && action !== 'lawyer') return false
  if (item.category === 'inmate' && !a.flags.hasInmateContact) return false
  if (item.countries && !item.countries.includes(a.countryId)) return false
  if (item.excludedCountries && item.excludedCountries.includes(a.countryId)) return false
  if (action === 'letter') return a.countryId !== 'SV' && a.flags.familySupport < 3
  if (action === 'discipline') return a.countryId !== 'NO' && a.flags.strikes > 0
  if (action === 'lawyer') return a.lawyerBonus < .15 && a.totalReductionsCount < 2
  return true
}

function removeGoodConductOnStrike(a: Actor, month: number) {
  if (!a.tags) return
  for (const tag of a.tags) {
    if (tag.id === 'GOOD_CONDUCT' && (tag.expiresAt === null || tag.expiresAt > month)) {
      tag.expiresAt = month
    }
  }
}

function grantGangProtectionTag(a: Actor, month: number) {
  if (!a.tags) a.tags = []
  const expiresAt = month + 12
  const existing = a.tags.find(t => t.id === 'GANG_MEMBER')
  if (existing) {
    existing.createdAt = month
    existing.expiresAt = expiresAt
    existing.sourceEvent = 'BLACK_MARKET'
    existing.sourceChoice = 'bm_contraband_deal'
  } else {
    a.tags.push({
      id: 'GANG_MEMBER',
      sourceEvent: 'BLACK_MARKET',
      sourceChoice: 'bm_contraband_deal',
      createdAt: month,
      expiresAt,
      intensity: 1,
    })
  }
}

export function purchaseWithOutcome(a: Actor, action: Purchase, month: number): PurchaseOutcome {
  if (!purchaseAllowed(a, action, month)) return { ok: false }
  const item = purchases[action]
  a.spentMonth = month
  const risk = purchaseRiskChance(action, a)

  if (action === 'inmate_intel') {
    if (risk > 0 && random(a) < risk) {
      changeStats(a, { funds: -item.cost })
      return { ok: true, scammed: true, outcomeNote: 'Uy tín thấp — bạn bị bạn tù lừa mất tiền mà không lấy được tin gì.' }
    }
    changeStats(a, { ...item.stats, funds: -item.cost })
    return { ok: true, outcomeNote: 'Bạn nắm thêm tin tức ngầm trong khu giam.' }
  }

  if (action === 'inmate_smokes') {
    changeStats(a, { ...item.stats, funds: -item.cost })
    if (risk > 0 && random(a) < risk) {
      strike(a, 1)
      removeGoodConductOnStrike(a, month)
      changePressures(a, { tension: 12 })
      changeRelationships(a, { guard: -1 })
      return { ok: true, caught: true, outcomeNote: 'Bị quản giáo nhắc nhở vì trao đổi đồ lén (+1 vi phạm).' }
    }
    changePressures(a, { tension: -12 })
    changeRelationships(a, { cellBoss: 1, cellmate: 1 })
    return { ok: true, outcomeNote: 'Giao dịch kín đáo với bạn tù diễn ra êm thấm — hạ căng thẳng buồng giam.' }
  }

  if (action === 'bm_burner_phone') {
    if (risk > 0 && random(a) < risk) {
      changeStats(a, { funds: -item.cost, rehab: -6 })
      strike(a, 1)
      removeGoodConductOnStrike(a, month)
      changePressures(a, { tension: 18 })
      changeRelationships(a, { guard: -2 })
      return { ok: true, caught: true, outcomeNote: 'Bị khám buồng đột xuất — tịch thu điện thoại lậu (+1 vi phạm, −6 cải tạo).' }
    }
    changeStats(a, { ...item.stats, funds: -item.cost })
    if (a.flags.familySupport < 3) a.flags.familySupport++
    changePressures(a, { tension: 6 })
    return { ok: true, outcomeNote: 'Giữ được liên lạc bí mật với bên ngoài qua điện thoại lậu.' }
  }

  if (action === 'bm_hooch') {
    changeStats(a, { ...item.stats, funds: -item.cost })
    if (risk > 0 && random(a) < risk) {
      changeStats(a, { health: -5 })
      strike(a, 1)
      removeGoodConductOnStrike(a, month)
      changePressures(a, { illness: 10, tension: 14 })
      changeRelationships(a, { guard: -1 })
      return { ok: true, caught: true, outcomeNote: 'Mùi rượu tự ủ bị phát hiện khi điểm danh (+1 vi phạm, −5 sức khỏe).' }
    }
    changePressures(a, { illness: 6, tension: -8 })
    return { ok: true, outcomeNote: 'Tạm quên áp lực song sắt trong một đêm.' }
  }

  if (action === 'bm_contraband_deal') {
    if (risk > 0 && random(a) < risk) {
      changeStats(a, { funds: -item.cost, rehab: -5 })
      strike(a, 2)
      removeGoodConductOnStrike(a, month)
      changePressures(a, { tension: 24 })
      changeRelationships(a, { guard: -3, cellBoss: -1 })
      return { ok: true, caught: true, outcomeNote: 'Đường dây tuồn hàng bị lộ — bạn bị bắt quả tang (+2 vi phạm).' }
    }
    changeStats(a, { ...item.stats, funds: -item.cost })
    changePressures(a, { tension: 10 })
    changeRelationships(a, { cellBoss: 2 })
    if (country(a.countryId).gameplayTuning.features.hasGangs) {
      grantGangProtectionTag(a, month)
      return { ok: true, outcomeNote: 'Móc nối thành công — nhận được sự bảo kê băng đảng trong 12 tháng.' }
    }
    return { ok: true, outcomeNote: 'Móc nối lót tay ngầm thành công — tăng mạnh uy tín trong khu giam.' }
  }

  changeStats(a, { ...item.stats, funds: -item.cost })
  if (action === 'medicine') {
    changePressures(a, { illness: -35 })
    return { ok: true, outcomeNote: 'Thuốc giúp cắt cơn sốt và hạ mạnh mầm bệnh tích tụ.' }
  }
  if (action === 'vn_care_pack' || action === 'us_commissary_snack' || action === 'no_grocery_cook' || action === 'sv_ration_trade') {
    changePressures(a, { illness: -18, tension: -6 })
    if (action === 'sv_ration_trade') changeRelationships(a, { cellmate: 1 })
  }
  if (action === 'sv_cell_protection') {
    changePressures(a, { tension: -18 })
    changeRelationships(a, { cellBoss: 1 })
  }
  if (action === 'inmate_laundry') changePressures(a, { illness: -10 })
  if (action === 'letter') {
    a.flags.familySupport++
    changePressures(a, { tension: -8 })
  }
  if (action === 'us_phone_card' && a.flags.familySupport < 3) {
    a.flags.familySupport++
    changePressures(a, { tension: -8 })
  }
  if (action === 'lawyer') a.lawyerBonus = Math.min(.15, a.lawyerBonus + .05)
  if (action === 'discipline') {
    strike(a, -1)
    changePressures(a, { tension: -12 })
    changeRelationships(a, { guard: 1 })
  }
  return { ok: true }
}

export function purchase(a: Actor, action: Purchase, month: number) {
  return purchaseWithOutcome(a, action, month).ok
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
    case 'HARD_LABOR':
      changeStats(a,{rehab:2,funds:15,health:-2})
      changePressures(a, { illness: 2 })
      break
    case 'TRAIN_STUDY': {
      const extra = a.stats.funds >= 10
      changeStats(a,{health: extra ? 2 : 1, funds: extra ? -5 : 0, sanity:2, rehab:1})
      changePressures(a, { illness: -6, tension: -4 })
      break
    }
    case 'LAY_LOW':
      changeStats(a,{sanity:1,rehab:1,respect:-1})
      changePressures(a, { illness: -5, tension: -8 })
      break
    case 'SOCIALIZE': {
      const paid = a.stats.funds >= 10
      changeStats(a, { respect: paid ? 3 : 1, rehab: -1, funds: paid ? -10 : 0 })
      changePressures(a, { tension: 5 })
      if (a.stats.rehab < 35 && random(a) < .08) strike(a, 1)
      break
    }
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
  const rel = a.relationships
  const bossRel = rel?.cellBoss ?? 0
  const mateRel = rel?.cellmate ?? 0
  const guardRel = rel?.guard ?? 0
  // Cellmate daily relationship impact
  if (mateRel >= 5) changeStats(a, { sanity: 1 })
  else if (mateRel <= -5) changePressures(a, { tension: 4 })
  // Bullying check modified by cellBoss relationship
  const bullyBase = a.stats.respect < 20 ? 0.1 : 0
  const bullyRisk = bossRel >= 5 ? 0 : bossRel <= -5 ? bullyBase + 0.08 : bullyBase
  if (bullyRisk > 0 && random(a) < bullyRisk) {
    changeStats(a, { health: -5, sanity: -5 })
    log(bossRel <= -5 ? 'Bị đàn em của cầm đầu khu chặn đánh trong tháng.' : 'Bị bắt nạt trong tháng.')
  }
  // Gang obligation: high gangTier players cannot stay completely passive without friction
  if (tuning.features.hasGangs && a.flags.gangTier >= 2 && !confined && (stance === 'LAY_LOW' || stance === 'TRAIN_STUDY')) {
    changeStats(a, { respect: -2 })
    changePressures(a, { tension: 4 })
  }
  if (a.stats.respect >= 80 && tuning.features.hasGangs) changeStats(a,{funds:15,rehab:-2})
  if (a.stats.respect >= 60 && a.stats.rehab >= 60) changeStats(a,{rehab:2})
  if (originalStrikes === a.flags.strikes && ++a.cleanMonths >= 12) {
    strike(a,-1)
    a.cleanMonths = 0
  }
  if (a.stats.health <= 0 || !a.sentenceRemaining || a.served % 12 || a.totalReductionsCount >= 2 || confined || a.flags.solitaryMonths || a.served / a.sentenceTotal < tuning.minSentenceRatioForReview) return
  const guardMod = clamp(guardRel * 0.02, -0.1, 0.1)
  const probability = clamp((a.stats.rehab - 50) / 100 * tuning.sentenceReviewMod - a.flags.strikes * .25 + a.lawyerBonus + guardMod,0,.85)
  a.lawyerBonus = 0
  if (random(a) < probability) {
    const reduction = reduceSentence(a, 15 + random(a) * 15)
    if (reduction) { a.totalReductionsCount++; log('Xét giảm án: giảm ' + reduction + ' tháng.') }
  } else log('Kỳ xét giảm án kết thúc, thời hạn án giữ nguyên.')
}
export function assess(a: Actor) {
  if (a.status === 'EXONERATED') return
  if (a.stats.health <= 0) a.status = 'DECEASED'
  if (a.status !== 'IN_PRISON') return
  if (a.served > 120 && country(a.countryId).gameplayTuning.features.hasGangs && a.stats.respect >= 90 && a.flags.gangTier === 3 && a.flags.solitaryMonths === 0) a.status = 'KINGPIN'
  else if (a.sentenceRemaining === 0) a.status = 'RELEASED'
}
const LIVING_COST: Record<Actor['countryId'], number> = {
  NO: 15,
  VN: 15,
  SV: 20,
  US: 25,
}

export function outsideMonth(a: Actor, stance?: Stance, log?: (message: string) => void) {
  a.postMonth++
  if (stance) {
    const tags = a.tags ?? []
    const hasTag = (id: string) => tags.some(t => t.id === id && (t.expiresAt === null || t.expiresAt > a.served + a.postMonth))
    const livingCost = LIVING_COST[a.countryId] ?? 20
    const hasFamily = a.flags.familySupport >= 2 && !hasTag('FAMILY_ALIENATED')

    if (stance === 'HARD_LABOR') {
      changeStats(a, { funds: 35 - livingCost, health: -1, rehab: 1 })
    } else if (stance === 'TRAIN_STUDY') {
      const baseIncome = 20 + (a.stats.rehab >= 60 ? 18 : 0) + (hasTag('REFORM_EDUCATED') ? 15 : 0) - (hasTag('VIOLENT_REPUTATION') ? 10 : 0)
      changeStats(a, { funds: baseIncome - livingCost, rehab: 2, sanity: 1 })
    } else if (stance === 'SOCIALIZE') {
      changeStats(a, { funds: 65 - livingCost, rehab: -2, respect: 1 })
      const arrestChance = 0.08 * country(a.countryId).gameplayTuning.recidivismGameplayChance
      if (random(a) < arrestChance) {
        a.status = 'RECIDIVIST'
        log?.('Dính lại đường dây làm ăn xám khi đang quản chế — bị bắt tái phạm.')
        return
      }
    } else {
      // LAY_LOW: quiet recovery, lower rent with family support (never magic profit)
      const rent = hasFamily ? Math.round(livingCost * 0.7) : livingCost
      changeStats(a, { funds: (hasFamily ? 10 : 8) - rent, health: 2, sanity: 2 })
    }
  }

  a.debtMonths = a.stats.funds < 0 ? a.debtMonths + 1 : 0
  if (a.debtMonths === 3) {
    a.debtMonths = 0
    if (random(a) < country(a.countryId).gameplayTuning.recidivismGameplayChance) a.status = 'RECIDIVIST'
    else a.stats.funds += 50
  }
}
