import { country, eventById, ids, micros, monthlyCatalog, policy, purchases } from './catalog.ts'
import { applyMonthlyEvents } from './monthlyEvents.ts'
import { choiceActualCost, resolveChoice, selectEvent } from './events.ts'
import { factFor } from './facts.ts'
import { random } from './random.ts'
import { monthlyEntry } from './monthlyJournal.ts'
import { assess, changeStats, outsideMonth, phaseOf, prisonMonth, purchase } from './rules.ts'
import type { Actor, CountryId, Entry, FactGroup, Run, Stance } from './types.ts'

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

function watch(a: Actor) { return [a.flags.gangTier,a.flags.isSnitch,a.flags.strikes,a.flags.solitaryMonths].join('/') }
function stopReason(a: Actor, previousFlags: string) {
  if (a.stats.health < 25) return 'Sức khỏe dưới 25.'
  if (a.stats.sanity < 25) return 'Tinh thần dưới 25.'
  if (a.stats.funds < 0) return 'Tiền lưu ký đang âm.'
  if (previousFlags !== watch(a)) return 'Cấp băng nhóm, tình trạng chỉ điểm hoặc kỷ luật vừa thay đổi.'
  return ''
}
const MAX_MICRO_LOG = 120
function trimMicroLog(run: Run) {
  if (run.microEventLog.length > MAX_MICRO_LOG) {
    run.microEventLog = run.microEventLog.slice(-MAX_MICRO_LOG)
  }
}
function complete(run: Run) {
  const p = run.player
  if (p.status === 'RELEASED' && p.postMonth >= 36 && !run.pending) p.status = 'REHABILITATED'
  if (p.status !== 'RELEASED' && p.status !== 'IN_PRISON') {
    run.ending = p.status
    run.pending = null
    run.pendingReflection = null
    run.microEventLog = []
    run.pauseReason = 'Ván đã kết thúc.'
    run.meta = {isFirstRun:false,hasCompletedRun:true,unlockedCountries:[...ids]}
  }
}
export function endingLabel(run: Run) {
  return run.player.stats.sanity >= 40 && run.player.stats.funds >= 100 ? 'Tái hòa nhập vững vàng' : 'Tái hòa nhập chật vật'
}
function snapshot(run: Run) {
  run.comparison = structuredClone([run.player,...run.npcs])
  run.comparisonMonth = run.currentMonth
}
function npcMonth(a: Actor, month: number, first: boolean) {
  if (a.status !== 'IN_PRISON' && a.status !== 'RELEASED') return
  if (a.status === 'RELEASED' && a.postMonth >= 36) return
  const rules = resolveNpcPolicy(a.countryId)
  const inSolitary = a.flags.solitaryMonths > 0
  const stance = (a.stats.health < 50 ? rules.stanceIfHealthBelow50 : a.stats.funds < 40 ? rules.stanceIfFundsBelow40 : rules.stanceDefault) as Stance
  if (a.status === 'IN_PRISON') {
    if (rules.healIfHealthBelow40AndFundsGte60 && a.stats.health < 40 && a.stats.funds >= 60) purchase(a,'medicine',month)
    prisonMonth(a,stance,first,text => a.majorEvents.push({month,title:'Xét tiến trình',text}))
  } else outsideMonth(a)
  assess(a)
  applyMonthlyEvents(a,month,inSolitary ? undefined : stance)
  if (a.status !== 'RELEASED' && a.status !== 'IN_PRISON') return
  const event = selectEvent(a,stance,month,rules.annualMajorEventFromPreferredTags)
  if (event) resolveChoice(a,event,event.choices[Math.floor(random(a) * event.choices.length)]!,month)
}
function release(run: Run) {
  run.phase = 'POST_RELEASE'
  run.pending = 'EVT_POST_00'
  run.pauseReason = 'Mãn hạn · ngày đầu tự do.'
  run.eventLog.push({month:run.currentMonth,title:'Mãn hạn',text:'Bắt đầu 36 tháng tái hòa nhập.'})
}
export function advance(run: Run) {
  if (run.ending || run.pending) return
  run.pauseReason = ''
  run.currentMonth++
  const p = run.player
  const before = watch(p)
  const prison = p.status === 'IN_PRISON'
  const previousStats = { ...p.stats }
  const inSolitary = p.flags.solitaryMonths > 0
  const month = run.currentMonth
  const log = (text: string) => run.eventLog.push({month,title:'Tiến trình',text})
  if (prison) prisonMonth(p,run.currentStance,run.meta.isFirstRun,log)
  else outsideMonth(p)
  assess(p)
  run.microEventLog.push(...applyMonthlyEvents(p,month,inSolitary ? undefined : run.currentStance))
  for (const npc of run.npcs) npcMonth(npc,month,run.meta.isFirstRun)
  if (p.status === 'IN_PRISON' || p.status === 'RELEASED') {
    run.phase = phaseOf(p)
    if (prison && p.status === 'RELEASED') release(run)
    else {
      const event = selectEvent(p,run.currentStance,month,false)
      if (event) { run.pending = event.id; run.pauseReason = event.title }
      else {
        if (prison && random(p) < monthlyCatalog.monthlyConfig.microEventChance) {
          const micro = micros[Math.floor(random(p) * micros.length)]!
          changeStats(p,micro.effects)
          run.microEventLog.push({month,title:'Chuyện trong tháng',text:micro.text,eventId:micro.id})
          assess(p)
        }
        if (month % 6 === 0) {
          const groups: FactGroup[] = p.status === 'IN_PRISON' ? ['POPULATION', 'PRISON_LIFE', 'LEGAL'] : ['REINTEGRATION', 'LEGAL']
          const group = groups[Math.floor(month / 6) % groups.length]!
          if (factFor(p.countryId, group).verified) {
            run.eventLog.push({month,title:'Dữ liệu đối chiếu',text:group,kind:'fact'})
          }
        }
        run.pauseReason = stopReason(p,before)
      }
    }
  }
  trimMicroLog(run)
  complete(run)
  run.eventLog.push(monthlyEntry(run, previousStats, prison, inSolitary))
  if (month % 6 === 0 || run.ending) snapshot(run)
}
export function choose(run: Run, id: string, index: number, month: number) {
  if (run.ending || run.pending !== id || run.currentMonth !== month) return false
  const event = eventById(id)
  const choice = event?.choices[index]
  if (!choice) return false
  const p = run.player
  if (choice.dynamicCost && p.stats.funds < choiceActualCost(choice, p.countryId)) return false
  const before = watch(p)
  const prison = p.status === 'IN_PRISON'
  const text = resolveChoice(p,event,choice,month)
  const entry: Entry = {month,title:event.title,text,eventId:id}
  run.eventLog.push(entry)
  run.pending = null
  run.pauseReason = stopReason(p,before)
  if (prison && p.status === 'RELEASED') release(run)
  trimMicroLog(run)
  complete(run)
  if (!run.ending && !run.pending) {
    const done = run.completedReflections ?? []
    if (id.startsWith('EVT_CELL_') && id.endsWith('_03') && !done.includes('MONTH_3')) {
      run.pendingReflection = 'MONTH_3'
    } else if (id === 'EVT_POST_00' && !done.includes('RELEASE')) {
      run.pendingReflection = 'RELEASE'
    }
  }
  if (run.ending || month % 6 === 0) snapshot(run)
  return true
}
export function autoSpeed(run: Run, speed: 1 | 2 | 4 | 16) {
  const p = run.player
  const upcomingReview = (p.served + 1) % 12 === 0 && p.totalReductionsCount < 2 && p.flags.solitaryMonths <= 1 &&
    (p.served + 1) / p.sentenceTotal >= country(p.countryId).gameplayTuning.minSentenceRatioForReview
  return speed === 16 && p.status === 'IN_PRISON' && (upcomingReview || p.sentenceRemaining <= 1) ? 4 : speed
}
export function buy(run: Run, action: keyof typeof purchases) {
  if (run.ending || run.pending) return false
  const before = watch(run.player)
  if (!purchase(run.player,action,run.currentMonth)) return false
  run.eventLog.push({month:run.currentMonth,title:'Chi tiêu',text:purchases[action].name + ' · −' + purchases[action].cost})
  run.pauseReason = stopReason(run.player,before)
  return true
}
