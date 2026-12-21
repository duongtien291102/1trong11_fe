import assert from 'node:assert/strict'
import test from 'node:test'
import { eventById } from '../src/entities/game-session/model/catalog.ts'
import { choiceUnlocked, eligible } from '../src/entities/game-session/model/events.ts'
import { defaultContent, resolveMonth } from '../src/entities/game-session/model/simulation.ts'
import { defaultMeta, spawn } from '../src/entities/game-session/model/spawn.ts'
import { buy } from '../src/entities/game-session/model/engine.ts'
import { migrateSaveGame_v2_3_to_v2_4 } from '../src/entities/game-session/model/storage.ts'
import { pressureWarnings, relationshipStatus } from '../src/entities/game-session/model/causality.ts'

test('delayed causality schedules follow-up event with pendingCause and records choiceHistory', () => {
  const run = spawn('causality-seed-1', { ...defaultMeta(), unlockedCountries: ['VN'] }, 'VN')
  const content = defaultContent()
  run.currentMonth = 3
  run.lastResolvedMonth = 2
  run.player.served = 3
  run.pending = 'EVT_ARC_BOSS_01'
  run.pendingEventId = 'EVT_ARC_BOSS_01'
  run.currentPhase = 'WAITING_FOR_EVENT_CHOICE'

  // Choose option 0: accept cellBoss cigarettes -> +2 cellBoss & delayed EVT_ARC_BOSS_02_DEBT in 4 months (month 7)
  const res = resolveMonth(run, { type: 'CHOOSE_EVENT_CHOICE', eventId: 'EVT_ARC_BOSS_01', choiceIndex: 0, month: 3 }, content)
  assert.equal(res.success, true)
  const next = res.state
  assert.ok(next.player.choiceHistory?.includes('EVT_ARC_BOSS_01:0'))
  assert.equal(next.player.relationships?.cellBoss, 2)
  assert.equal(relationshipStatus(next.player.relationships!.cellBoss).label, 'Nợ ân tình')
  assert.equal(next.pendingEffects?.length, 1)
  assert.equal(next.pendingEffects?.[0]?.triggerEventId, 'EVT_ARC_BOSS_02_DEBT')
  assert.equal(next.pendingEffects?.[0]?.triggerMonth, 7)

  // Advance directly to month 7
  next.currentMonth = 6
  next.lastResolvedMonth = 6
  next.player.served = 6
  const res7 = resolveMonth(next, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW', month: 7 }, content)
  assert.equal(res7.success, true)
  assert.equal(res7.state.pending, 'EVT_ARC_BOSS_02_DEBT')
  assert.equal(res7.state.pendingCause?.originMonth, 3)
  assert.ok(res7.state.pendingCause?.causeText.includes(next.player.cast!.cellBoss))
})

test('pressure escalation triggers crisis event and Canteen medicine reduces illness pressure', () => {
  const run = spawn('pressure-seed-1', { ...defaultMeta(), unlockedCountries: ['VN'] }, 'VN')
  const content = defaultContent()
  run.currentMonth = 5
  run.lastResolvedMonth = 5
  run.player.served = 5
  run.player.stats.funds = 100
  run.player.pressures = { illness: 82, tension: 10 }
  assert.equal(pressureWarnings(run.player.pressures)[0]?.tone, 'danger')

  // Using Canteen medicine lowers illness pressure below crisis threshold
  const bought = buy(run, 'medicine')
  assert.equal(bought, true)
  assert.ok((run.player.pressures?.illness ?? 100) < 60)

  // If neglected (>= 80), advancing triggers EVT_ARC_ILLNESS_CRISIS with pendingCause
  run.player.pressures!.illness = 85
  const res = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'HARD_LABOR', month: 6 }, content)
  assert.equal(res.success, true)
  assert.equal(res.state.pending, 'EVT_ARC_ILLNESS_CRISIS')
  assert.ok(res.state.pendingCause?.causeText.includes('Mầm bệnh'))
  assert.equal(res.state.player.pressures?.illness, 30)
})

test('requireRelationship gates choices and hasChoice unlocks post-release causality event', () => {
  const run = spawn('rel-seed-1', { ...defaultMeta(), unlockedCountries: ['VN'] }, 'VN')
  const crisis = eventById('EVT_ARC_ILLNESS_CRISIS')
  const mateChoice = crisis.choices.find(c => c.requireRelationship)!
  assert.equal(choiceUnlocked(mateChoice, run.player), false)

  run.player.relationships = { cellBoss: 0, cellmate: 3, guard: 0 }
  assert.equal(choiceUnlocked(mateChoice, run.player), true)

  const postEvent = eventById('EVT_ARC_POST_MATE_HELP')
  run.player.status = 'RELEASED'
  run.player.postMonth = 3
  assert.equal(eligible(postEvent, run.player, 'LAY_LOW', 30), false)

  run.player.choiceHistory = ['EVT_ARC_MATE_01:0']
  assert.equal(eligible(postEvent, run.player, 'LAY_LOW', 30), true)
})

test('save migration v2.4 preserves causality fields and stays backward-compatible', () => {
  const run = spawn('save-causality-1', { ...defaultMeta(), unlockedCountries: ['VN'] }, 'VN')
  run.player.relationships = { cellBoss: 3, cellmate: -2, guard: 4 }
  run.player.pressures = { illness: 52, tension: 61 }
  run.player.choiceHistory = ['EVT_ARC_BOSS_01:0']
  run.pendingCause = { originMonth: 2, causeText: 'Thử nghiệm nhân quả', sourceEventId: 'EVT_ARC_BOSS_01' }
  const migrated = migrateSaveGame_v2_3_to_v2_4(JSON.stringify({ ...run, speed: 1 }))
  assert.equal(migrated.error, undefined)
  assert.deepEqual(migrated.data?.player.relationships, { cellBoss: 3, cellmate: -2, guard: 4 })
  assert.deepEqual(migrated.data?.player.pressures, { illness: 52, tension: 61 })
  assert.deepEqual(migrated.data?.player.choiceHistory, ['EVT_ARC_BOSS_01:0'])
  assert.equal(migrated.data?.pendingCause?.originMonth, 2)
})

test('npcStep shares tag modifiers and resolves pressure crisis consistently with player', async () => {
  const { npcStep } = await import('../src/entities/game-session/model/simulation.ts')
  const run = spawn('npc-parity-1', { ...defaultMeta(), unlockedCountries: ['VN'] }, 'VN')
  const npc = run.npcs[0]!
  npc.tags = [{ id: 'REFORM_EDUCATED', sourceEvent: 'TEST', sourceChoice: '0', createdAt: 1, expiresAt: 10, intensity: 1 }]
  const rehabBefore = npc.stats.rehab
  npc.pressures = { illness: 85, tension: 10 }
  npcStep(npc, 5, false)
  assert.ok(npc.stats.rehab > rehabBefore, 'Expected NPC rehab to grow with REFORM_EDUCATED tag and stance')
  assert.equal(npc.pressures.illness < 80, true, 'Expected NPC illness crisis to trigger and reset pressure')
  assert.ok(npc.recentEventCooldowns['EVT_ARC_ILLNESS_CRISIS'] === 5)
})
