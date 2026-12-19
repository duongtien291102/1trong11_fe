import assert from 'node:assert/strict'
import test from 'node:test'
import { eligible, matchesConditions } from '../src/entities/game-session/model/events.ts'
import { defaultMeta, spawn } from '../src/entities/game-session/model/spawn.ts'
import {
  applyChoiceTags,
  consequenceTagDefinitions,
  evaluateEventTags,
  hasActiveTag,
  processExpiredTags,
} from '../src/entities/game-session/model/tag-engine.ts'
import type { GameEvent } from '../src/entities/game-session/model/types.ts'

test('consequence-tags.json defines all 10 official tags', () => {
  assert.equal(consequenceTagDefinitions.length, 10)
})

test('(a) expired tag at expiresAt <= currentMonth no longer locks events in the next month', () => {
  const actor = spawn('tag-exp-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'US').player
  actor.served = 15
  actor.tags = [
    { id: 'SNITCH_KNOWN', sourceEvent: 'EVT_TEST', sourceChoice: 'c0', createdAt: 1, expiresAt: 10, intensity: 2 },
  ]
  const gangEvent: GameEvent = {
    id: 'EVT_GANG_02',
    phase: 'MID',
    priority: 'NORMAL',
    weight: 10,
    oneTime: false,
    conditions: { allOf: [{ countries: ['US'] }] },
    title: 'Gang 2',
    description: 'Gang 2',
    choices: [{ text: 'ok', log: 'ok', effects: {} }],
  }

  assert.equal(eligible(gangEvent, actor, 'LAY_LOW', 9), false)
  processExpiredTags(actor, 11)
  assert.equal(hasActiveTag(actor, 'SNITCH_KNOWN', 11), false)
  assert.equal(eligible(gangEvent, actor, 'LAY_LOW', 11), true)
  // Historical record remains in actor.tags
  assert.equal(actor.tags.length, 1)
})

test('(b) 2 tags accelerating the same event double weight (2.0x) and priority is lock > accelerate > unlock', () => {
  const actor = spawn('tag-accel-seed', defaultMeta(), 'VN').player
  actor.tags = [
    { id: 'REFORM_EDUCATED', sourceEvent: 'E1', sourceChoice: 'c', createdAt: 1, expiresAt: null, intensity: 1 },
    { id: 'TRUSTED_INMATE', sourceEvent: 'E2', sourceChoice: 'c', createdAt: 1, expiresAt: 20, intensity: 1 },
  ]
  const res = evaluateEventTags(actor, 'EVT_VN_AMNESTY', 5)
  assert.equal(res.locked, false)
  assert.equal(res.weightMultiplier, 2.0)

  // Adding RIOT_LEADER locks EVT_VN_AMNESTY even with 2 accelerate tags (lock > accelerate)
  actor.tags.push({ id: 'RIOT_LEADER', sourceEvent: 'E3', sourceChoice: 'c', createdAt: 5, expiresAt: 17, intensity: 2 })
  const lockedRes = evaluateEventTags(actor, 'EVT_VN_AMNESTY', 6)
  assert.equal(lockedRes.locked, true)
  assert.equal(lockedRes.weightMultiplier, 0)
})

test('(c) 2 tags locking the same event keep it locked', () => {
  const actor = spawn('tag-lock2-seed', defaultMeta(), 'US').player
  actor.tags = [
    { id: 'SNITCH_KNOWN', sourceEvent: 'E1', sourceChoice: 'c', createdAt: 1, expiresAt: null, intensity: 2 },
    { id: 'FORMER_GANG_MEMBER', sourceEvent: 'E2', sourceChoice: 'c', createdAt: 2, expiresAt: null, intensity: 1 },
  ]
  assert.equal(evaluateEventTags(actor, 'EVT_GANG_02', 5).locked, true)
})

test('(d) hasTag and notHasTag filter conditions accurately', () => {
  const actor = spawn('tag-cond-seed', defaultMeta(), 'US').player
  actor.tags = [
    { id: 'SNITCH_KNOWN', sourceEvent: 'E1', sourceChoice: 'c', createdAt: 1, expiresAt: null, intensity: 2 },
  ]
  assert.equal(matchesConditions({ allOf: [{ hasTag: 'SNITCH_KNOWN' }, { notHasTag: 'FORMER_GANG_MEMBER' }] }, actor, 'LAY_LOW', 5), true)
  assert.equal(matchesConditions({ allOf: [{ hasTag: 'FORMER_GANG_MEMBER' }] }, actor, 'LAY_LOW', 5), false)
})

test('applyChoiceTags refreshes expiry without stacking intensity and marks removal with expiresAt = currentMonth', () => {
  const actor = spawn('tag-add-rem', defaultMeta(), 'US').player
  applyChoiceTags(actor, { add: ['VIOLENT_REPUTATION'], intensity: 2 }, 'EVT_1', 'c1', 3)
  assert.equal(actor.tags?.length, 1)
  assert.equal(actor.tags?.[0]?.expiresAt, 15)
  assert.equal(actor.tags?.[0]?.intensity, 2)

  // Re-adding refreshes expiry but keeps intensity=2 (<=3)
  applyChoiceTags(actor, { add: ['VIOLENT_REPUTATION'], intensity: 3 }, 'EVT_2', 'c2', 10)
  assert.equal(actor.tags?.length, 1)
  assert.equal(actor.tags?.[0]?.expiresAt, 22)
  assert.equal(actor.tags?.[0]?.intensity, 2)

  // Removal sets expiresAt = currentMonth and preserves record
  applyChoiceTags(actor, { remove: ['VIOLENT_REPUTATION'] }, 'EVT_3', 'c3', 12)
  assert.equal(actor.tags?.length, 1)
  assert.equal(actor.tags?.[0]?.expiresAt, 12)
  assert.equal(hasActiveTag(actor, 'VIOLENT_REPUTATION', 12), false)
})

test('GOOD_CONDUCT is conditional (expiresAt=null) and removed immediately when strikes increase', async () => {
  const { defaultContent, resolveMonth } = await import('../src/entities/game-session/model/simulation.ts')
  const run = spawn('gc-strike', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'US')
  run.player.tags = [
    { id: 'GOOD_CONDUCT', sourceEvent: 'EVT_VN_EARLY_01', sourceChoice: 'c0', createdAt: 1, expiresAt: null, intensity: 1 },
  ]
  const strikeEvent: GameEvent = {
    id: 'EVT_TEST_STRIKE',
    phase: 'EARLY',
    priority: 'MANDATORY',
    weight: 999,
    oneTime: true,
    conditions: { allOf: [{ countries: ['US'] }] },
    title: 'Vi phạm',
    description: 'Vi phạm',
    choices: [{ text: 'Vi phạm', log: 'Vi phạm', effects: { flags: { strikes: 1 } } }],
  }
  const step1 = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW' }, { events: [strikeEvent], tagDefinitions: consequenceTagDefinitions })
  assert.equal(step1.state.pending, 'EVT_TEST_STRIKE')
  const step2 = resolveMonth(
    step1.state,
    { type: 'CHOOSE_EVENT_CHOICE', eventId: 'EVT_TEST_STRIKE', choiceIndex: 0, month: step1.state.currentMonth },
    { ...defaultContent(), events: [strikeEvent] },
  )
  assert.equal(step2.state.player.flags.strikes, 1)
  assert.equal(hasActiveTag(step2.state.player, 'GOOD_CONDUCT', step2.state.currentMonth), false)
})
