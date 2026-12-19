import assert from 'node:assert/strict'
import test from 'node:test'
import { eventById, events, monthlyCatalog } from '../src/entities/game-session/model/catalog.ts'
import { selectEvent } from '../src/entities/game-session/model/events.ts'
import { applyMonthlyEvents } from '../src/entities/game-session/model/monthlyEvents.ts'
import { changeStats, getDominantArchetype } from '../src/entities/game-session/model/rules.ts'
import { defaultContent, resolveMonth } from '../src/entities/game-session/model/simulation.ts'
import { defaultMeta, spawn } from '../src/entities/game-session/model/spawn.ts'
import { migrateSaveGame_v2_3_to_v2_4 } from '../src/entities/game-session/model/storage.ts'
import { ENDING_PRIORITY } from '../src/entities/game-session/model/types.ts'

test('BUG-01: dominantArchetype returns null when max < 2 and resolves ties by fixed priority order', () => {
  assert.equal(getDominantArchetype({ DISCIPLINED: 1, PRAGMATIC_SURVIVOR: 1, DEFIANT: 1, CALCULATING: 1 }), null)
  assert.equal(getDominantArchetype({ DISCIPLINED: 3, PRAGMATIC_SURVIVOR: 0, DEFIANT: 3, CALCULATING: 0 }), 'DISCIPLINED')
  assert.equal(getDominantArchetype({ DISCIPLINED: 0, PRAGMATIC_SURVIVOR: 3, DEFIANT: 3, CALCULATING: 3 }), 'PRAGMATIC_SURVIVOR')
  assert.equal(getDominantArchetype({ DISCIPLINED: 0, PRAGMATIC_SURVIVOR: 0, DEFIANT: 3, CALCULATING: 3 }), 'DEFIANT')
})

test('BUG-04: 100 months event selection never violates cooldownMonths or country filters', () => {
  const actor = spawn('bug04-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'VN').player
  actor.sentenceTotal = 120
  actor.sentenceRemaining = 120
  const lastRunMonth = new Map<string, number>()

  for (let m = 1; m <= 100; m++) {
    actor.served = m
    const ev = selectEvent(actor, 'LAY_LOW', m, false, events)
    if (!ev) continue

    // Country filter check
    const allOf = ev.conditions.allOf ?? []
    for (const c of allOf) {
      if (Array.isArray(c.countries)) assert.ok(c.countries.includes('VN'), `${ev.id} disallowed in VN`)
      if (Array.isArray(c.excludedCountries)) assert.ok(!c.excludedCountries.includes('VN'), `${ev.id} excluded in VN`)
    }

    // Cooldown & oneTime check
    const prev = lastRunMonth.get(ev.id)
    if (prev !== undefined) {
      assert.equal(ev.oneTime, false, `${ev.id} is oneTime but ran twice`)
      assert.ok(m - prev >= (ev.cooldownMonths ?? 1), `${ev.id} violated cooldownMonths`)
    }
    lastRunMonth.set(ev.id, m)
    actor.recentEventCooldowns[ev.id] = m
  }
})

test('BUG-05: health/sanity/rehab/respect clamp to [0, 100] while funds remain unbounded', () => {
  const actor = spawn('bug05-seed', defaultMeta(), 'US').player
  actor.stats = { health: 95, sanity: 98, rehab: 90, respect: 92, funds: 100 }
  changeStats(actor, { health: 20, sanity: 10, rehab: 50, respect: 50, funds: 5000 })
  assert.equal(actor.stats.health, 100)
  assert.equal(actor.stats.sanity, 100)
  assert.equal(actor.stats.rehab, 100)
  assert.equal(actor.stats.respect, 100)
  assert.equal(actor.stats.funds, 5100)

  changeStats(actor, { health: -200, sanity: -200, rehab: -200, respect: -200, funds: -6000 })
  assert.equal(actor.stats.health, 0)
  assert.equal(actor.stats.sanity, 0)
  assert.equal(actor.stats.rehab, 0)
  assert.equal(actor.stats.respect, 0)
  assert.equal(actor.stats.funds, -900)
})

test('BUG-06: simultaneous eligible endings resolve deterministically by ENDING_PRIORITY', () => {
  assert.equal(ENDING_PRIORITY[0], 'EXONERATED')
  const content = defaultContent()

  // EXONERATED + DECEASED -> EXONERATED wins
  const run1 = spawn('bug06-a', defaultMeta(), 'US')
  run1.player.status = 'EXONERATED'
  run1.player.stats.health = 0
  const res1 = resolveMonth(run1, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW' }, content)
  assert.equal(res1.phase, 'ENDING')
  assert.equal(res1.state.ending, 'EXONERATED')

  // DECEASED + REHABILITATED -> DECEASED wins
  const run2 = spawn('bug06-b', defaultMeta(), 'US')
  run2.player.status = 'REHABILITATED'
  run2.player.stats.health = 0
  const res2 = resolveMonth(run2, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW' }, content)
  assert.equal(res2.phase, 'ENDING')
  assert.equal(res2.state.ending, 'DECEASED')
})

test('BUG-07: save/load mid-month in WAITING_FOR_STANCE and WAITING_FOR_EVENT_CHOICE preserves RNG & yields identical results', () => {
  const content = defaultContent()
  const base = spawn('bug07-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'VN')

  // State 1: WAITING_FOR_STANCE (after month 1 choice -> month 2 advance)
  const m1 = resolveMonth(base, { type: 'ADVANCE_MONTH', stance: 'TRAIN_STUDY' }, content)
  assert.equal(m1.phase, 'WAITING_FOR_EVENT_CHOICE')
  assert.ok(m1.state.pendingEventId)

  // State 2: save/load while WAITING_FOR_EVENT_CHOICE
  const savedChoice = JSON.stringify({ ...m1.state, pendingChoiceId: `${m1.state.pendingEventId}:0` })
  const loadedChoice = migrateSaveGame_v2_3_to_v2_4(savedChoice)
  assert.equal(loadedChoice.success, true)
  assert.equal(loadedChoice.data!.pendingEventId, m1.state.pendingEventId)
  assert.equal(loadedChoice.data!.pendingChoiceId, `${m1.state.pendingEventId}:0`)
  assert.equal(loadedChoice.data!.rngState?.counter, m1.state.rngState?.counter)

  const directChoice = resolveMonth(m1.state, { type: 'CHOOSE_EVENT_CHOICE', eventId: m1.state.pending!, choiceIndex: 0, month: m1.state.currentMonth }, content)
  const loadedAfterChoice = resolveMonth(loadedChoice.data!, { type: 'CHOOSE_EVENT_CHOICE', eventId: loadedChoice.data!.pending!, choiceIndex: 0, month: loadedChoice.data!.currentMonth }, content)
  assert.deepEqual(loadedAfterChoice.state, directChoice.state)

  // State 1: save/load while WAITING_FOR_STANCE
  assert.equal(directChoice.phase, 'WAITING_FOR_STANCE')
  const savedStance = JSON.stringify(directChoice.state)
  const loadedStance = migrateSaveGame_v2_3_to_v2_4(savedStance)
  assert.equal(loadedStance.success, true)
  assert.equal(loadedStance.data!.rngState?.counter, directChoice.state.rngState?.counter)

  const directM2 = resolveMonth(directChoice.state, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW' }, content)
  const loadedM2 = resolveMonth(loadedStance.data!, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW' }, content)
  assert.deepEqual(loadedM2.state, directM2.state)
})

test('BUG-10: empty passive pool when passive roll hits skips cleanly without crashing', () => {
  const actor = spawn('bug10-seed', defaultMeta(), 'US').player
  const origPassive = [...monthlyCatalog.passive]
  const origChance = monthlyCatalog.monthlyConfig.passiveEventChance
  try {
    monthlyCatalog.passive.splice(0, monthlyCatalog.passive.length)
    monthlyCatalog.monthlyConfig.passiveEventChance = 1
    const res = applyMonthlyEvents(actor, 5, 'HARD_LABOR')
    assert.ok(Array.isArray(res))
    assert.ok(!res.some(e => e.title === 'Tác động của chế độ sinh hoạt'))
  } finally {
    monthlyCatalog.passive.splice(0, monthlyCatalog.passive.length, ...origPassive)
    monthlyCatalog.monthlyConfig.passiveEventChance = origChance
  }
})

test('BUG-12: sentenceTotal=2 releases naturally before stage 3 cell event without stalling or forcing stage 3', () => {
  const content = defaultContent()
  let run = spawn('bug12-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'VN')
  run.player.sentenceTotal = 2
  run.player.sentenceRemaining = 2

  // Month 1
  const m1 = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW' }, content)
  run = m1.state
  if (run.pending) {
    run = resolveMonth(run, { type: 'CHOOSE_EVENT_CHOICE', eventId: run.pending, choiceIndex: 0, month: run.currentMonth }, content).state
  }
  // Month 2 -> sentenceRemaining hits 0 -> RELEASED -> EVT_POST_00
  const m2 = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW' }, content)
  run = m2.state
  assert.equal(run.player.status, 'RELEASED')
  assert.equal(run.pending, 'EVT_POST_00')
  assert.equal(run.player.recentEventCooldowns['EVT_CELL_VN_03'], undefined)
})

test('BUG-13: pendingEffects persist through save/load, trigger only at triggerMonth, and never double-fire', () => {
  const content = defaultContent()
  let run = spawn('bug13-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'VN')
  run.currentMonth = 3
  run.lastResolvedMonth = 3
  run.player.served = 3
  run.player.stats.health = 80
  run.pendingEffects = [
    { id: 'delayed-injury', triggerMonth: 5, effects: { stats: { health: -15 } }, sourceEventId: 'EVT_TEST' },
  ]
  const mockNoEvents = { events: [eventById('EVT_POST_00')].filter(Boolean) }

  // Month 4: must NOT trigger yet
  const m4 = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW' }, mockNoEvents)
  assert.equal(m4.state.currentMonth, 4)
  assert.equal(m4.state.pendingEffects?.length, 1)

  // Save & load at month 4
  const loadedM4 = migrateSaveGame_v2_3_to_v2_4(JSON.stringify(m4.state))
  assert.equal(loadedM4.success, true)
  assert.equal(loadedM4.data!.pendingEffects?.length, 1)
  const healthBeforeM5 = loadedM4.data!.player.stats.health

  // Month 5: triggers -15 health once and clears pendingEffects
  const m5 = resolveMonth(loadedM4.data!, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW' }, mockNoEvents)
  assert.equal(m5.state.currentMonth, 5)
  assert.equal(m5.state.pendingEffects?.length, 0)
  assert.ok(m5.state.player.stats.health <= healthBeforeM5 - 15 + 2) // allow monthlyDecay/ambient <= +2

  // Save & load at month 5 -> month 6 must NOT trigger again
  const loadedM5 = migrateSaveGame_v2_3_to_v2_4(JSON.stringify(m5.state))
  assert.equal(loadedM5.success, true)
  assert.equal(loadedM5.data!.pendingEffects?.length, 0)
})
