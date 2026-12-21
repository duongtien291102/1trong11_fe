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

test('pendingEffect is preserved across release month and not dropped by EVT_POST_00', () => {
  const run = spawn('release-defer-1', { ...defaultMeta(), unlockedCountries: ['VN'] }, 'VN')
  const content = defaultContent()
  run.currentMonth = 59
  run.lastResolvedMonth = 59
  run.player.served = 59
  run.player.sentenceTotal = 60
  run.player.sentenceRemaining = 1
  run.pendingEffects = [
    {
      id: 'post-echo-1',
      triggerMonth: 60,
      effects: {},
      sourceEventId: 'EVT_ARC_BOSS_02_DEBT',
      triggerEventId: 'EVT_ARC_POST_BOSS_DEBT',
      causeText: 'Món nợ cũ theo ra tận ngoài đời',
      originMonth: 10,
    },
  ]
  const res = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW', month: 60 }, content)
  assert.equal(res.success, true)
  assert.equal(res.state.pending, 'EVT_POST_00')
  assert.ok(
    res.state.pendingEffects?.some(e => e.triggerEventId === 'EVT_ARC_POST_BOSS_DEBT' && e.triggerMonth === 61),
    'Expected POST_RELEASE delayed event to be deferred to month 61 rather than dropped',
  )
})

test('autoCanteen buys medicine proactively when illness pressure >= 65', () => {
  const run = spawn('auto-pressure-1', { ...defaultMeta(), unlockedCountries: ['VN'] }, 'VN')
  const content = defaultContent()
  run.settings.autoCanteen = {
    enabled: true,
    medicine: true,
    medicineBelow: 40,
    discipline: false,
    letter: false,
    lawyer: false,
    countrySpecialty1: false,
    countrySpecialty2: false,
  }
  run.player.stats.health = 75
  run.player.stats.funds = 100
  run.player.pressures = { illness: 70, tension: 0 }
  const res = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW', month: 1 }, content)
  assert.equal(res.success, true)
  assert.ok(res.state.eventLog.some(e => e.title === 'Tự động chi tiêu' && e.text.includes('Thuốc bổ')))
})

test('post-release outsideMonth reacts to living mode and relationships scale black market risk', async () => {
  const { outsideMonth } = await import('../src/entities/game-session/model/rules.ts')
  const { purchaseRiskChance } = await import('../src/entities/game-session/model/catalog.ts')
  const run = spawn('post-mode-1', { ...defaultMeta(), unlockedCountries: ['VN'] }, 'VN')
  const p = run.player
  p.status = 'RELEASED'
  p.stats.funds = 100
  p.stats.rehab = 75
  p.tags = [{ id: 'REFORM_EDUCATED', sourceEvent: 'TEST', sourceChoice: '0', createdAt: 1, expiresAt: null, intensity: 1 }]
  outsideMonth(p, 'TRAIN_STUDY')
  assert.ok(p.stats.funds > 100, 'Expected educated former inmate in formal work to earn net positive income')

  p.relationships = { cellBoss: 0, cellmate: 0, guard: 5 }
  const lowRisk = purchaseRiskChance('bm_burner_phone', p)
  p.relationships.guard = -5
  const highRisk = purchaseRiskChance('bm_burner_phone', p)
  assert.ok(highRisk > lowRisk, 'Expected hostile guard relationship to raise black market caught risk')
})

test('stopReason pauses only on threshold crossing, comparison updates every month, and newbie autoSpeed locks 1x in months 1-3', async () => {
  const { autoSpeed } = await import('../src/entities/game-session/model/engine.ts')
  const run = spawn('onboarding-1', { ...defaultMeta(), unlockedCountries: ['VN'] }, 'VN')
  const content = defaultContent()
  assert.equal(autoSpeed(run, 16, true), 1)
  assert.equal(autoSpeed(run, 16, false), 16)
  run.currentMonth = 3
  assert.equal(autoSpeed(run, 16, true), 16)

  run.currentMonth = 0
  run.lastResolvedMonth = -1
  run.player.stats.health = 20 // already below 25 before month 1
  const res = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW', month: 1 }, content)
  assert.equal(res.success, true)
  assert.equal(res.state.comparisonMonth, 1)
  // Should NOT pause again for health already < 25 if no event fired
  if (!res.state.pending) {
    assert.ok(!res.state.pauseReason.includes('dưới 25'))
  }
})
