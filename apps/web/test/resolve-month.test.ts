import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, choose } from '../src/entities/game-session/model/engine.ts'
import { defaultContent, resolveMonth } from '../src/entities/game-session/model/simulation.ts'
import { defaultMeta, spawn } from '../src/entities/game-session/model/spawn.ts'
import type { GameEvent } from '../src/entities/game-session/model/types.ts'

test('resolveMonth is deterministic: identical state, action, and content yield identical output', () => {
  const content = defaultContent()
  const s1 = spawn('det-resolve-1', defaultMeta(), 'VN')
  const s2 = spawn('det-resolve-1', defaultMeta(), 'VN')

  const r1 = resolveMonth(s1, { type: 'ADVANCE_MONTH', stance: 'HARD_LABOR' }, content)
  const r2 = resolveMonth(s2, { type: 'ADVANCE_MONTH', stance: 'HARD_LABOR' }, content)

  assert.equal(r1.success, true)
  assert.deepEqual(r1, r2)
})

test('BUG-14: resolving the same month twice is rejected with error', () => {
  const content = defaultContent()
  const run = spawn('bug14-seed', defaultMeta(), 'VN')
  run.player.served = 4

  const first = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW', month: 1 }, content)
  assert.equal(first.success, true)

  // Clear pending if an event popped so only duplicate-month guard is tested
  const stateSameMonth = { ...first.state, pending: null, currentPhase: 'WAITING_FOR_STANCE' as const }
  const second = resolveMonth(stateSameMonth, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW', month: 1 }, content)
  assert.equal(second.success, false)
  assert.ok(second.error?.includes('already resolved'))
})

test('BUG-09: health <= 0 immediately returns ENDING without running events', () => {
  const content = defaultContent()
  const run = spawn('bug09-seed', defaultMeta(), 'US')
  run.player.stats.health = 0
  const logsBefore = run.eventLog.length

  const res = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'HARD_LABOR' }, content)
  assert.equal(res.phase, 'ENDING')
  assert.equal(res.state.ending, 'DECEASED')
  assert.equal(res.state.pending, null)
  assert.equal(res.state.eventLog.length, logsBefore)
})

test('BUG-02: event with 2 invalid/unaffordable choices is skipped cleanly without stalling', () => {
  const run = spawn('bug02-seed', defaultMeta(), 'US')
  run.player.stats.funds = 10
  const mockEvent: GameEvent = {
    id: 'EVT_MOCK_INVALID_CHOICES',
    phase: 'EARLY',
    priority: 'MANDATORY',
    weight: 999,
    oneTime: true,
    conditions: { allOf: [{ countries: ['US'] }] },
    title: 'Mock event with unaffordable choices',
    description: 'Both choices cost more than available funds.',
    choices: [
      { text: 'Choice A', log: 'A', dynamicCost: true, effects: { stats: { funds: -100 } } },
      { text: 'Choice B', log: 'B', dynamicCost: true, effects: { stats: { funds: -200 } } },
    ],
  }

  const res = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW' }, { events: [mockEvent] })
  assert.equal(res.success, true)
  assert.equal(res.state.pending, null)
  assert.equal(res.phase, 'WAITING_FOR_STANCE')
})

test('24-month VN regression: adapter advance/choose matches direct resolveMonth and pre-refactor snapshot', () => {
  const content = defaultContent()
  const viaAdapter = spawn('reg-24m-vn', defaultMeta(), 'VN')
  viaAdapter.currentStance = 'TRAIN_STUDY'

  let viaDirect = spawn('reg-24m-vn', defaultMeta(), 'VN')
  viaDirect.currentStance = 'TRAIN_STUDY'

  for (let m = 1; m <= 24; m++) {
    advance(viaAdapter)
    if (viaAdapter.pending) choose(viaAdapter, viaAdapter.pending, 0, viaAdapter.currentMonth)

    const step = resolveMonth(viaDirect, { type: 'ADVANCE_MONTH', stance: 'TRAIN_STUDY' }, content)
    assert.equal(step.success, true)
    viaDirect = step.state
    if (viaDirect.pending) {
      const ch = resolveMonth(
        viaDirect,
        { type: 'CHOOSE_EVENT_CHOICE', eventId: viaDirect.pending, choiceIndex: 0, month: viaDirect.currentMonth },
        content,
      )
      assert.equal(ch.success, true)
      viaDirect = ch.state
    }
  }

  assert.deepEqual(viaAdapter.player.stats, viaDirect.player.stats)
  assert.deepEqual(viaAdapter.player.flags, viaDirect.player.flags)
  assert.equal(viaAdapter.player.rng, viaDirect.player.rng)
  assert.equal(viaAdapter.currentMonth, 24)
  assert.deepEqual(viaAdapter.player.stats, { health: 94, sanity: 100, rehab: 100, respect: 76, funds: 430 })
  assert.equal(viaAdapter.player.sentenceRemaining, 75)
  assert.equal(viaAdapter.player.rng, 3026900684)
})

test('single-player pacing: quiet months between normal events, choice recorded, non-repeating minor lines, quarterly recap', () => {
  const content = defaultContent()
  let run = spawn('pacing-unit-1', defaultMeta(), 'VN')
  for (let m = 1; m <= 24 && !run.ending; m++) {
    run = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW' }, content).state
    while (run.pending && !run.ending) {
      run = resolveMonth(
        run,
        { type: 'CHOOSE_EVENT_CHOICE', eventId: run.pending, choiceIndex: 0, month: run.currentMonth },
        content,
      ).state
    }
  }

  const quarters = run.eventLog.filter(e => e.kind === 'quarter')
  assert.ok(quarters.length >= 6, `Expected quarterly recaps, got ${quarters.length}`)
  assert.ok(quarters.every(q => q.month % 3 === 0), 'Quarterly recaps must land on months divisible by 3')

  const majorEntries = run.eventLog.filter(e => e.eventId)
  assert.ok(majorEntries.length > 0 && majorEntries.every(e => Boolean(e.choice)), 'Every major event entry must record player choice')

  const normalMajorMonths = majorEntries
    .filter(e => content.events.find(ev => ev.id === e.eventId)?.priority !== 'MANDATORY')
    .map(e => e.month)
  for (let i = 1; i < normalMajorMonths.length; i++) {
    assert.ok(
      normalMajorMonths[i]! - normalMajorMonths[i - 1]! >= 3,
      `Expected >=2 quiet months between normal major events, got ${normalMajorMonths[i - 1]} -> ${normalMajorMonths[i]}`,
    )
  }

  const seen = new Map<string, number>()
  for (const e of run.microEventLog) {
    if (!e.eventId) continue
    const prev = seen.get(e.eventId)
    if (prev !== undefined) assert.ok(e.month - prev >= 12, `Minor event ${e.eventId} repeated at ${prev} -> ${e.month}`)
    seen.set(e.eventId, e.month)
  }
})
