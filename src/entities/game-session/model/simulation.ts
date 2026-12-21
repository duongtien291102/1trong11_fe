import { activeTagMonthlyDelta, changePressures, changeRelationships } from './causality.ts'
import { country, events, ids, monthlyCatalog, policy, purchases } from './catalog.ts'
import { formatFunds } from './currency.ts'
import { choiceActualCost, choiceUnlocked, resolveChoice, selectEvent } from './events.ts'
import { factFor } from './facts.ts'
import { applyMonthlyEvents } from './monthlyEvents.ts'
import { monthlyEntry } from './monthlyJournal.ts'
import { quarterRecap } from './quarterRecap.ts'
import { migrateRngState, nextRNG, random } from './random.ts'
import { assess, changeStats, countrySpecialtyPurchases, outsideMonth, phaseOf, prisonMonth, purchase, purchaseAllowed, syncInmateContact } from './rules.ts'
import { formatCastText } from './spawn.ts'
import { applyChoiceTags, consequenceTagDefinitions, getActiveTags, processExpiredTags } from './tag-engine.ts'
import {
  ENDING_PRIORITY,
  type Actor,
  type AutoCanteenSettings,
  type ContentDefinitions,
  type CountryId,
  type Ending,
  type FactGroup,
  type GameEvent,
  type PendingCause,
  type PlayerAction,
  type Purchase,
  type Run,
  type SimulationPhase,
  type SimulationResult,
  type Stance,
} from './types.ts'

function watch(a: Actor): string {
  return [a.flags.gangTier, a.flags.isSnitch, a.flags.strikes, a.flags.solitaryMonths].join('/')
}

function stopReason(a: Actor, previousFlags: string, prevStats: { health: number; sanity: number; funds: number }): string {
  if (prevStats.health >= 25 && a.stats.health < 25) return 'Sức khỏe vừa tụt xuống dưới 25.'
  if (prevStats.sanity >= 25 && a.stats.sanity < 25) return 'Tinh thần vừa tụt xuống dưới 25.'
  if (prevStats.funds >= 0 && a.stats.funds < 0) return 'Tiền lưu ký vừa bị âm.'
  if (previousFlags !== watch(a)) return 'Cấp băng nhóm, tình trạng chỉ điểm hoặc kỷ luật vừa thay đổi.'
  return ''
}

function resolveNpcPolicyLocal(countryId: CountryId) {
  const base = policy.default
  const override = (policy.overrides as Record<string, Record<string, unknown>>)[countryId]
  if (!override) return { ...base }
  const merged: Record<string, unknown> = { ...base }
  for (const [k, v] of Object.entries(override)) {
    if (k in base) merged[k] = v
  }
  return merged as typeof base
}

export function npcStep(a: Actor, month: number, first: boolean) {
  if (a.status !== 'IN_PRISON' && a.status !== 'RELEASED') return
  if (a.status === 'RELEASED' && a.postMonth >= 36) return
  const rules = resolveNpcPolicyLocal(a.countryId)
  const inSolitary = a.flags.solitaryMonths > 0
  const stance = (
    a.stats.health < 50
      ? rules.stanceIfHealthBelow50
      : a.stats.funds < 40
        ? rules.stanceIfFundsBelow40
        : rules.stanceDefault
  ) as Stance
  processExpiredTags(a, month)
  const tagDelta = activeTagMonthlyDelta(getActiveTags(a, month), consequenceTagDefinitions)
  if (tagDelta) changeStats(a, tagDelta)
  if (a.status === 'IN_PRISON') {
    if (rules.healIfHealthBelow40AndFundsGte60 && a.stats.health < 40 && a.stats.funds >= 60) {
      purchase(a, 'medicine', month)
    }
    prisonMonth(a, stance, first, text => a.majorEvents.push({ month, title: 'Xét tiến trình', text }))
  } else {
    outsideMonth(a, stance, text => a.majorEvents.push({ month, title: 'Tái hòa nhập', text }))
  }
  assess(a)
  applyMonthlyEvents(a, month, inSolitary ? undefined : stance)
  if (a.status !== 'RELEASED' && a.status !== 'IN_PRISON') return
  if (a.status === 'IN_PRISON' && a.pressures) {
    const crisisId =
      a.pressures.illness >= 80 && month - (a.recentEventCooldowns['EVT_ARC_ILLNESS_CRISIS'] ?? -99) >= 6
        ? 'EVT_ARC_ILLNESS_CRISIS'
        : a.pressures.tension >= 80 && month - (a.recentEventCooldowns['EVT_ARC_CELL_TENSION_CRISIS'] ?? -99) >= 6
          ? 'EVT_ARC_CELL_TENSION_CRISIS'
          : null
    if (crisisId) {
      const crisis = events.find(e => e.id === crisisId)
      if (crisis && crisis.choices.length > 0) {
        if (crisisId === 'EVT_ARC_ILLNESS_CRISIS') a.pressures.illness = 30
        else a.pressures.tension = 30
        const unlocked = crisis.choices.filter(c => choiceUnlocked(c, a))
        const pool = unlocked.length > 0 ? unlocked : crisis.choices
        resolveChoice(a, crisis, pool[Math.floor(random(a) * pool.length)]!, month)
        return
      }
    }
  }
  const event = selectEvent(a, stance, month, rules.annualMajorEventFromPreferredTags)
  if (event && event.choices.length > 0) {
    const unlockedChoices = event.choices.filter(c => choiceUnlocked(c, a))
    const pool = unlockedChoices.length > 0 ? unlockedChoices : event.choices
    resolveChoice(a, event, pool[Math.floor(random(a) * pool.length)]!, month)
  }
}

function hasValidChoice(event: GameEvent, actor: Actor): boolean {
  if (!event.choices.length) return false
  return event.choices.some(
    c => choiceUnlocked(c, actor) && (!c.dynamicCost || actor.stats.funds >= choiceActualCost(c, actor.countryId)),
  )
}

function syncActorRng(run: Run) {
  const baseSeed = run.player.rng
  if (!run.player.rngState) {
    run.player.rngState = migrateRngState(baseSeed)
  } else if (run.player.rngState.seed !== baseSeed) {
    run.player.rngState = { seed: baseSeed >>> 0, counter: run.player.rngState.counter + 1 }
  }
  run.rngState = { ...run.player.rngState }
}

function checkEndingStep(run: Run): SimulationPhase {
  run.currentPhase = 'CHECKING_END_CONDITION'
  const p = run.player
  const candidates: Ending[] = []
  if (p.status === 'EXONERATED') candidates.push('EXONERATED')
  if (p.stats.health <= 0 || p.status === 'DECEASED') candidates.push('DECEASED')
  if (p.status === 'ESCAPED') candidates.push('ESCAPED')
  if (p.status === 'KINGPIN') candidates.push('KINGPIN')
  if (p.status === 'RECIDIVIST') candidates.push('RECIDIVIST')
  if (p.status === 'REHABILITATED' || (p.status === 'RELEASED' && p.postMonth >= 36 && !run.pending)) {
    candidates.push('REHABILITATED')
  }
  assess(p)
  if (p.status !== 'RELEASED' && p.status !== 'IN_PRISON' && !candidates.includes(p.status)) {
    candidates.push(p.status)
  }
  if (candidates.length > 0) {
    const resolved = ENDING_PRIORITY.find(e => candidates.includes(e)) ?? candidates[0]!
    p.status = resolved
    run.ending = resolved
    run.pending = null
    run.pendingEventId = null
    run.pendingChoiceId = null
    run.pendingReflection = null
    run.microEventLog = []
    run.pauseReason = 'Ván đã kết thúc.'
    run.meta = { isFirstRun: false, hasCompletedRun: true, unlockedCountries: [...ids] }
    run.currentPhase = 'ENDING'
    return 'ENDING'
  }
  run.currentPhase = 'WAITING_FOR_STANCE'
  return 'WAITING_FOR_STANCE'
}

function pickAutoCanteen(a: Actor, cfg: AutoCanteenSettings | undefined, month: number): Purchase | null {
  if (!cfg?.enabled || a.status !== 'IN_PRISON') return null
  if (cfg.medicine && (a.stats.health < cfg.medicineBelow || (a.pressures?.illness ?? 0) >= 65) && purchaseAllowed(a, 'medicine', month)) return 'medicine'
  if (cfg.discipline && a.flags.strikes > 0 && purchaseAllowed(a, 'discipline', month)) return 'discipline'
  if (cfg.letter && a.flags.familySupport < 3 && purchaseAllowed(a, 'letter', month)) return 'letter'
  const upcomingReview =
    a.sentenceRemaining > 1 &&
    a.flags.solitaryMonths === 0 &&
    (a.served + 1) % 12 === 0 &&
    (a.served + 1) / a.sentenceTotal >= country(a.countryId).gameplayTuning.minSentenceRatioForReview
  if (cfg.lawyer && upcomingReview && purchaseAllowed(a, 'lawyer', month)) return 'lawyer'
  const [spec1, spec2] = countrySpecialtyPurchases(a.countryId)
  if (cfg.countrySpecialty1 && (a.stats.sanity < 65 || a.stats.health < 65) && purchaseAllowed(a, spec1, month)) {
    return spec1
  }
  if (cfg.countrySpecialty2 && a.stats.funds >= purchases[spec2].cost + 40 && purchaseAllowed(a, spec2, month)) {
    return spec2
  }
  return null
}

function applyPendingEffects(
  run: Run,
  content: ContentDefinitions,
): { event: GameEvent; cause: PendingCause } | null {
  if (!run.pendingEffects?.length) return null
  const due = run.pendingEffects.filter(e => e.triggerMonth <= run.currentMonth)
  if (!due.length) return null
  const remaining = run.pendingEffects.filter(e => e.triggerMonth > run.currentMonth)
  let triggered: { event: GameEvent; cause: PendingCause } | null = null
  const p = run.player

  for (const item of due) {
    if (item.triggerEventId) {
      const targetEvent = content.events.find(e => e.id === item.triggerEventId)
      const phase = phaseOf(p)
      const phaseOk = Boolean(targetEvent) && (
        targetEvent!.phase === phase || (targetEvent!.phase === 'ANY' && phase !== 'POST_RELEASE')
      )
      if (targetEvent && phaseOk && hasValidChoice(targetEvent, p)) {
        if (!triggered) {
          triggered = {
            event: targetEvent,
            cause: {
              originMonth: item.originMonth ?? Math.max(1, item.triggerMonth - 1),
              causeText: formatCastText(item.causeText ?? 'Hệ quả từ lựa chọn trước đây', p),
              sourceEventId: item.sourceEventId,
            },
          }
          continue
        }
        // Defer second colliding delayed event by 1 month so neither is lost
        remaining.push({ ...item, triggerMonth: run.currentMonth + 1 })
        continue
      }
      // If event is a POST_RELEASE follow-up and player is still in prison, hold until release
      if (targetEvent && targetEvent.phase === 'POST_RELEASE' && p.status === 'IN_PRISON') {
        remaining.push({ ...item, triggerMonth: run.currentMonth + 1 })
        continue
      }
    }

    if (item.effects.stats) changeStats(p, item.effects.stats)
    if (item.effects.relationships) changeRelationships(p, item.effects.relationships)
    if (item.effects.pressures) changePressures(p, item.effects.pressures)
    if (item.effects.flags) {
      const fl = item.effects.flags
      if (fl.gangTier !== undefined) p.flags.gangTier = fl.gangTier
      if (fl.isSnitch !== undefined) p.flags.isSnitch = fl.isSnitch
      if (fl.solitaryMonths) p.flags.solitaryMonths += fl.solitaryMonths
    }
    if (item.causeText) {
      run.eventLog.push({
        month: run.currentMonth,
        title: 'Dư âm lựa chọn cũ',
        text: formatCastText(item.causeText, p),
        cause: `Hệ quả từ Tháng ${item.originMonth ?? Math.max(1, item.triggerMonth - 1)}`,
      })
    }
  }
  run.pendingEffects = remaining
  return triggered
}

function recentMinorIds(run: Run, month: number): Set<string> {
  const window = monthlyCatalog.monthlyConfig.minorRepeatWindowMonths ?? 0
  const ids = new Set<string>()
  if (window <= 0) return ids
  for (const entry of run.microEventLog) {
    if (entry.eventId && month - entry.month < window) ids.add(entry.eventId)
  }
  return ids
}

export function defaultContent(): ContentDefinitions {
  return { events, tagDefinitions: consequenceTagDefinitions }
}

export function resolveMonth(
  state: Run,
  action: PlayerAction,
  content: ContentDefinitions,
): SimulationResult {
  const run = structuredClone(state)
  syncActorRng(run)

  // Step 1: Immediate death / ending check (BUG-09 & BUG-06)
  if (run.ending || run.player.stats.health <= 0 || run.currentPhase === 'ENDING') {
    const phase = checkEndingStep(run)
    if (action.type === 'ADVANCE_MONTH' && run.ending) {
      return { success: false, state: run, phase, error: 'Simulation already ended.' }
    }
    return { success: true, state: run, phase }
  }

  if (action.type === 'CHOOSE_EVENT_CHOICE') {
    if (run.pending !== action.eventId || run.currentMonth !== action.month) {
      return { success: false, state: run, phase: run.currentPhase ?? 'WAITING_FOR_STANCE', error: 'No matching pending event.' }
    }
    const event = content.events.find(e => e.id === action.eventId)
    const choice = event?.choices[action.choiceIndex]
    if (!event || !choice) {
      return { success: false, state: run, phase: run.currentPhase ?? 'WAITING_FOR_EVENT_CHOICE', error: 'Invalid event choice.' }
    }
    if (!choiceUnlocked(choice, run.player)) {
      return { success: false, state: run, phase: 'WAITING_FOR_EVENT_CHOICE', error: 'Archetype requirement not met for choice.' }
    }
    if (choice.dynamicCost && run.player.stats.funds < choiceActualCost(choice, run.player.countryId)) {
      return { success: false, state: run, phase: 'WAITING_FOR_EVENT_CHOICE', error: 'Insufficient funds for dynamicCost choice.' }
    }

    run.currentPhase = 'APPLYING_CONSEQUENCES'
    run.pendingChoiceId = `${action.eventId}:${action.choiceIndex}`
    const p = run.player
    const before = watch(p)
    const prevStatsSnap = { health: p.stats.health, sanity: p.stats.sanity, funds: p.stats.funds }
    const strikesBefore = p.flags.strikes
    const prison = p.status === 'IN_PRISON'
    const outcome = resolveChoice(p, event, choice, action.month, content.tagDefinitions, action.choiceIndex)
    if (choice.delayed?.length) {
      if (!run.pendingEffects) run.pendingEffects = []
      choice.delayed.forEach((spec, idx) => {
        run.pendingEffects!.push({
          id: `${event.id}:${action.choiceIndex}:${action.month}:${idx}`,
          triggerMonth: action.month + Math.max(1, spec.delayMonths),
          effects: spec.effects ?? {},
          sourceEventId: event.id,
          triggerEventId: spec.triggerEventId,
          causeText: formatCastText(spec.causeText, p),
          originMonth: action.month,
        })
      })
    }
    if (p.flags.strikes > strikesBefore) {
      applyChoiceTags(p, { remove: ['GOOD_CONDUCT'] }, event.id, 'strike-penalty', action.month, content.tagDefinitions)
    }

    const causeNote = run.pendingCause
      ? `Hệ quả từ Tháng ${run.pendingCause.originMonth}: ${run.pendingCause.causeText}`
      : undefined
    run.pending = null
    run.pendingEventId = null
    run.pendingChoiceId = null
    run.pendingCause = null
    const unlocked = syncInmateContact(p, action.month)
    const unlockNote = unlocked ? ' · Mở khóa mục chi tiêu Bạn tù cho cả ván.' : ''
    run.eventLog.push({
      month: action.month,
      title: formatCastText(event.title, p),
      text: outcome + unlockNote,
      eventId: event.id,
      choice: formatCastText(choice.text, p),
      ...(causeNote ? { cause: causeNote } : {}),
    })
    run.pauseReason = stopReason(p, before, prevStatsSnap)

    if (prison && p.status === 'RELEASED') {
      run.phase = 'POST_RELEASE'
      run.pending = 'EVT_POST_00'
      run.pendingEventId = 'EVT_POST_00'
      run.pauseReason = 'Mãn hạn · ngày đầu tự do.'
      run.eventLog.push({ month: run.currentMonth, title: 'Mãn hạn', text: 'Bắt đầu 36 tháng tái hòa nhập.' })
    }

    run.currentPhase = 'MONTH_SUMMARY'
    if (run.pending) {
      syncActorRng(run)
      run.currentPhase = 'WAITING_FOR_EVENT_CHOICE'
      return { success: true, state: run, phase: 'WAITING_FOR_EVENT_CHOICE' }
    }

    const phase = checkEndingStep(run)
    run.comparison = structuredClone([run.player, ...run.npcs])
    run.comparisonMonth = run.currentMonth
    syncActorRng(run)
    return { success: true, state: run, phase }
  }

  // BUG-14: Reject duplicate resolve for the same month or while waiting for choice
  if (run.pending) {
    return { success: false, state: run, phase: 'WAITING_FOR_EVENT_CHOICE', error: 'Waiting for pending event choice.' }
  }
  const targetMonth = action.month ?? run.currentMonth + 1
  if (run.lastResolvedMonth !== undefined && targetMonth <= run.lastResolvedMonth) {
    return {
      success: false,
      state: run,
      phase: run.currentPhase ?? 'WAITING_FOR_STANCE',
      error: `Month ${targetMonth} already resolved (last: ${run.lastResolvedMonth})`,
    }
  }
  if (run.currentPhase === 'MONTH_SUMMARY' || run.currentPhase === 'CHECKING_END_CONDITION') {
    return { success: false, state: run, phase: run.currentPhase, error: 'Current month already in summary/end check.' }
  }

  // Step 2: Month started + due pending effects (tag expiry integrated in Step 6)
  run.currentPhase = 'MONTH_STARTED'
  if (action.stance && run.player.flags.solitaryMonths === 0 && run.player.status === 'IN_PRISON') {
    run.currentStance = action.stance
  }
  run.pauseReason = ''
  run.currentMonth = targetMonth
  if (!run.quarterStart) run.quarterStart = { ...run.player.stats }
  processExpiredTags(run.player, targetMonth)
  const tagDelta = activeTagMonthlyDelta(getActiveTags(run.player, targetMonth), content.tagDefinitions ?? consequenceTagDefinitions)
  if (tagDelta) changeStats(run.player, tagDelta)
  const delayedTrigger = applyPendingEffects(run, content)

  // Step 3: Stance & monthly baseline changes
  run.currentPhase = 'SIMULATION_PROCESSING'
  const p = run.player
  const before = watch(p)
  const strikesBefore = p.flags.strikes
  const prison = p.status === 'IN_PRISON'
  const previousStats = { ...p.stats }
  const inSolitary = p.flags.solitaryMonths > 0
  const month = run.currentMonth
  const log = (text: string) => run.eventLog.push({ month, title: 'Tiến trình', text })

  if (prison) {
    const autoAction = pickAutoCanteen(p, run.settings.autoCanteen, month)
    if (autoAction && purchase(p, autoAction, month)) {
      run.eventLog.push({
        month,
        title: 'Tự động chi tiêu',
        text: `${purchases[autoAction].name} · ${formatFunds(-purchases[autoAction].cost, p.countryId)}`,
      })
    }
    prisonMonth(p, run.currentStance, run.meta.isFirstRun, log)
  } else outsideMonth(p, run.currentStance, log)
  assess(p)

  // Step 4: NPC monthly updates
  for (const npc of run.npcs) npcStep(npc, month, run.meta.isFirstRun)

  if (p.status === 'IN_PRISON' || p.status === 'RELEASED') {
    run.phase = phaseOf(p)
    if (prison && p.status === 'RELEASED') {
      if (delayedTrigger) {
        if (!run.pendingEffects) run.pendingEffects = []
        if (delayedTrigger.event.phase === 'POST_RELEASE') {
          run.pendingEffects.push({
            id: `deferred-release:${delayedTrigger.event.id}:${month}`,
            triggerMonth: month + 1,
            effects: {},
            sourceEventId: delayedTrigger.cause.sourceEventId,
            triggerEventId: delayedTrigger.event.id,
            causeText: delayedTrigger.cause.causeText,
            originMonth: delayedTrigger.cause.originMonth,
          })
        } else {
          run.eventLog.push({
            month,
            title: 'Khép lại chuyện trong trại',
            text: `Bạn mãn hạn trước khi "${formatCastText(delayedTrigger.event.title, p)}" kịp xảy ra.`,
            cause: `Hệ quả từ Tháng ${delayedTrigger.cause.originMonth}: ${delayedTrigger.cause.causeText}`,
          })
        }
      }
      run.phase = 'POST_RELEASE'
      run.pending = 'EVT_POST_00'
      run.pendingEventId = 'EVT_POST_00'
      run.pendingCause = null
      run.pauseReason = 'Mãn hạn · ngày đầu tự do.'
      run.eventLog.push({ month, title: 'Mãn hạn', text: 'Bắt đầu 36 tháng tái hòa nhập.' })
    } else {
      // Step 5: Main event selection (priority: delayed consequence -> pressure crisis -> regular selectEvent)
      let selected: GameEvent | undefined
      let nextCause: PendingCause | null = null

      if (delayedTrigger) {
        selected = delayedTrigger.event
        nextCause = delayedTrigger.cause
      } else {
        if (p.status === 'IN_PRISON' && p.pressures) {
          const illnessReady = p.pressures.illness >= 80 && month - (p.recentEventCooldowns['EVT_ARC_ILLNESS_CRISIS'] ?? -99) >= 6
          const tensionReady = p.pressures.tension >= 80 && month - (p.recentEventCooldowns['EVT_ARC_CELL_TENSION_CRISIS'] ?? -99) >= 6
          if (illnessReady) {
            const crisis = content.events.find(e => e.id === 'EVT_ARC_ILLNESS_CRISIS')
            if (crisis && hasValidChoice(crisis, p)) {
              selected = crisis
              p.pressures.illness = 30
              nextCause = {
                originMonth: month,
                causeText: 'Mầm bệnh và suy kiệt tích tụ nhiều tháng chưa được chữa trị',
                sourceEventId: 'PRESSURE_ILLNESS',
              }
            }
          } else if (tensionReady) {
            const crisis = content.events.find(e => e.id === 'EVT_ARC_CELL_TENSION_CRISIS')
            if (crisis && hasValidChoice(crisis, p)) {
              selected = crisis
              p.pressures.tension = 30
              nextCause = {
                originMonth: month,
                causeText: 'Xích mích và căng thẳng trong buồng giam đã tích tụ quá ngưỡng',
                sourceEventId: 'PRESSURE_TENSION',
              }
            }
          }
        }
        if (!selected) {
          selected = selectEvent(p, run.currentStance, month, false, content.events, content.tagDefinitions)
        }
      }
      // Step 6: Wait for player choice (skip if event has no valid choice — BUG-02)
      if (selected && hasValidChoice(selected, p)) {
        run.pending = selected.id
        run.pendingEventId = selected.id
        run.pendingCause = nextCause
        run.pauseReason = formatCastText(selected.title, p)
      } else {
        // Step 7: Monthly quiet-month events (at most 1 entry per month)
        const groups: FactGroup[] = p.status === 'IN_PRISON' ? ['POPULATION', 'PRISON_LIFE', 'LEGAL'] : ['REINTEGRATION', 'LEGAL']
        const group = groups[Math.floor(month / 6) % groups.length]!
        if (month % 6 === 0 && factFor(p.countryId, group).verified) {
          run.eventLog.push({ month, title: 'Dữ liệu đối chiếu', text: group, kind: 'fact' })
        } else if (prison) {
          const monthly = applyMonthlyEvents(p, month, inSolitary ? undefined : run.currentStance, recentMinorIds(run, month))
          if (monthly.length > 0) run.microEventLog.push(...monthly)
          else run.eventLog.push(monthlyEntry(run, previousStats, prison, inSolitary))
        } else {
          run.eventLog.push(monthlyEntry(run, previousStats, prison, inSolitary))
        }
        run.pauseReason = stopReason(p, before, previousStats)
      }
    }
  }

  // Step 7b: Quarterly recap — gives the run a readable arc every 3 months.
  if (month % 3 === 0 && (p.status === 'IN_PRISON' || p.status === 'RELEASED')) {
    run.eventLog.push(quarterRecap(run, run.quarterStart ?? previousStats, month))
    run.quarterStart = { ...p.stats }
  }

  // Step 8: Month summary & Step 9: Ending check & Step 10: Persist lastResolvedMonth + RNG state
  if (p.flags.strikes > strikesBefore) {
    applyChoiceTags(p, { remove: ['GOOD_CONDUCT'] }, 'SYSTEM_STRIKE', 'strike-penalty', month, content.tagDefinitions)
  }
  if (syncInmateContact(p, month)) {
    const lastEv = run.eventLog[run.eventLog.length - 1]
    const lastMicro = run.microEventLog[run.microEventLog.length - 1]
    if (lastEv && lastEv.month === month && lastEv.kind !== 'fact') {
      lastEv.text += ' · Mở khóa mục chi tiêu Bạn tù cho cả ván.'
    } else if (lastMicro && lastMicro.month === month) {
      lastMicro.text += ' · Mở khóa mục chi tiêu Bạn tù cho cả ván.'
    } else if (!run.pending) {
      run.eventLog.push({
        month,
        title: 'Kết nối bạn tù',
        text: 'Bạn đã tạo được đầu mối tin cậy trong khu giam — mở khóa mục chi tiêu Bạn tù cho cả ván.',
      })
    }
  }
  run.currentPhase = 'MONTH_SUMMARY'
  run.lastResolvedMonth = month
  if (run.pending) {
    run.comparison = structuredClone([run.player, ...run.npcs])
    run.comparisonMonth = month
    syncActorRng(run)
    run.currentPhase = 'WAITING_FOR_EVENT_CHOICE'
    return { success: true, state: run, phase: 'WAITING_FOR_EVENT_CHOICE' }
  }

  const finalPhase = checkEndingStep(run)
  run.comparison = structuredClone([run.player, ...run.npcs])
  run.comparisonMonth = month
  // Ensure rngState tracks at least one deterministic step if no random() was consumed
  if (!run.player.rngState) {
    const stepped = nextRNG(migrateRngState(run.player.rng))
    run.player.rngState = stepped.nextState
  }
  syncActorRng(run)
  return { success: true, state: run, phase: finalPhase }
}
