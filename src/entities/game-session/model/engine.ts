import { country, ids, policy, purchases } from './catalog.ts'
import { assess, purchaseWithOutcome, syncInmateContact } from './rules.ts'
import { defaultContent, resolveMonth } from './simulation.ts'
import type { Actor, CountryId, Run } from './types.ts'

export function isPeacemaker(a: Actor): boolean {
  return a.stats.respect >= 60 && a.stats.rehab >= 60
}

export function resolveNpcPolicy(countryId: CountryId) {
  const base = policy.default
  const override = (policy.overrides as Record<string, Record<string, unknown>>)[countryId]
  if (!override) return { ...base }
  const merged: Record<string, unknown> = { ...base }
  for (const [k, v] of Object.entries(override)) {
    if (!(k in base)) {
      console.warn(`[npc-policy] Unknown override key "${k}" for "${countryId}" — ignored.`)
    } else {
      merged[k] = v
    }
  }
  return merged as typeof base
}

function watch(a: Actor) {
  return [a.flags.gangTier, a.flags.isSnitch, a.flags.strikes, a.flags.solitaryMonths].join('/')
}

function stopReason(a: Actor, previousFlags: string, prevStats: { health: number; sanity: number; funds: number }) {
  if (prevStats.health >= 25 && a.stats.health < 25) return 'Sức khỏe vừa tụt xuống dưới 25.'
  if (prevStats.sanity >= 25 && a.stats.sanity < 25) return 'Tinh thần vừa tụt xuống dưới 25.'
  if (prevStats.funds >= 0 && a.stats.funds < 0) return 'Tiền lưu ký vừa bị âm.'
  if (previousFlags !== watch(a)) return 'Cấp băng nhóm, tình trạng chỉ điểm hoặc kỷ luật vừa thay đổi.'
  return ''
}

export function endingLabel(run: Run) {
  return run.player.stats.sanity >= 40 && run.player.stats.funds >= 100
    ? 'Tái hòa nhập vững vàng'
    : 'Tái hòa nhập chật vật'
}

export function advance(run: Run) {
  const res = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: run.currentStance }, defaultContent())
  if (res.success) Object.assign(run, res.state)
}

export function choose(run: Run, id: string, index: number, month: number) {
  const res = resolveMonth(
    run,
    { type: 'CHOOSE_EVENT_CHOICE', eventId: id, choiceIndex: index, month },
    defaultContent(),
  )
  if (res.success) Object.assign(run, res.state)
  return res.success
}

export function autoSpeed(run: Run, speed: 1 | 2 | 4 | 16, newbieOnboarding = false): 1 | 2 | 4 | 16 {
  const p = run.player
  if (newbieOnboarding && p.status === 'IN_PRISON' && run.currentMonth < 3) return 1
  const upcomingReview =
    (p.served + 1) % 12 === 0 &&
    p.totalReductionsCount < 2 &&
    p.flags.solitaryMonths <= 1 &&
    (p.served + 1) / p.sentenceTotal >= country(p.countryId).gameplayTuning.minSentenceRatioForReview
  return speed === 16 && p.status === 'IN_PRISON' && (upcomingReview || p.sentenceRemaining <= 1) ? 4 : speed
}

export function buy(run: Run, action: keyof typeof purchases) {
  if (run.ending || run.pending) return false
  const before = watch(run.player)
  const prevStats = { health: run.player.stats.health, sanity: run.player.stats.sanity, funds: run.player.stats.funds }
  const outcome = purchaseWithOutcome(run.player, action, run.currentMonth)
  if (!outcome.ok) return false
  const spec = purchases[action]
  const title = spec.category === 'black_market' ? 'Chợ đen' : spec.category === 'inmate' ? 'Trao đổi bạn tù' : 'Chi tiêu'
  const detail = outcome.outcomeNote ? ` · ${outcome.outcomeNote}` : ''
  const unlocked = syncInmateContact(run.player, run.currentMonth)
  const unlockNote = unlocked ? ' · Mở khóa mục chi tiêu Bạn tù cho cả ván.' : ''
  run.eventLog.push({
    month: run.currentMonth,
    title,
    text: `${spec.name} · −${spec.cost}${detail}${unlockNote}`,
  })
  assess(run.player)
  if (run.player.status === 'DECEASED') {
    run.ending = 'DECEASED'
    run.currentPhase = 'ENDING'
    run.microEventLog = []
    run.comparison = structuredClone([run.player, ...run.npcs])
    run.comparisonMonth = run.currentMonth
    run.meta = { isFirstRun: false, hasCompletedRun: true, unlockedCountries: [...ids] }
    run.pauseReason = 'Sức khỏe đã kiệt quệ.'
    return true
  }
  run.pauseReason = stopReason(run.player, before, prevStats)
  return true
}
