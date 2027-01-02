import assert from 'node:assert/strict'
import test from 'node:test'
import { createGameSession } from '../src/entities/game-session/model/session.ts'
import {
  ACTIVITY_BONUS_SEC, QUIZ_BONUS_FAST_SEC, QUIZ_CATEGORY_META, QUIZ_POOL, QUIZ_SOFT_BONUS_SEC,
  TIMING_HIT_CYCLE_SECS, TIMING_OVERTIME_MULT, TIMING_PERFECT_MIN,
  computeQuizReward, computeTimingReward, createQuizActivity, createTimingActivity,
  getCellCheckReply, getHiddenSpotDirectionHint, getLayLowReflection, getNpcMoodChip,
  hitTimingActivity, maybeGetHiddenSpotHint, pickTimingVariant, shouldTriggerCellCheck,
  tickQuizActivity, tickTimingActivity, tryMatchQuizPair, type SocializeState,
} from '../src/features/pixel-world/model/activities.ts'
import { loadBadgeState } from '../src/features/pixel-world/model/atmosphere.ts'
import { PixelWorldController } from '../src/features/pixel-world/model/controller.ts'
import { FOG_UNEXPLORED, updateFogVisibility } from '../src/features/pixel-world/model/fogOfWar.ts'
import { ZONE_BY_ID, tileIndex } from '../src/features/pixel-world/model/mapVn.ts'

function makeStore(seed = 'seed-p6') {
  const map = new Map<string, string>()
  const storage: Storage = {
    get length() { return map.size },
    clear() { map.clear() },
    getItem(k: string) { return map.get(k) ?? null },
    key(i: number) { return Array.from(map.keys())[i] ?? null },
    removeItem(k: string) { map.delete(k) },
    setItem(k: string, v: string) { map.set(k, v) },
  }
  const session = createGameSession(storage)
  session.getState().start('Bình', 'VN', seed, { forceCountry: true })
  session.getState().setClockOwner('pixel2d')
  return { session, storage }
}

test('HARD_LABOR: reward table capped at +30s, accelerating cycle, deterministic overtime & jammed unjam flow', () => {
  // Reward table: normal & jammed
  assert.equal(computeTimingReward({ ...createTimingActivity(), misses: 1 }).bonusSec, 15)
  assert.equal(computeTimingReward({ ...createTimingActivity(), misses: 0, perfectHits: 1 }).bonusSec, 20)
  assert.equal(computeTimingReward({ ...createTimingActivity(), misses: 0, perfectHits: 2 }).bonusSec, 25)
  assert.equal(computeTimingReward({ ...createTimingActivity(), misses: 0, perfectHits: 3 }).bonusSec, 25)

  // Reward table: overtime (AFK timeout never earns +30s or a badge)
  const ot = { ...createTimingActivity(), variant: 'overtime' as const }
  assert.equal(computeTimingReward({ ...ot, misses: 1, perfectHits: 2 }).bonusSec, 25)
  assert.equal(computeTimingReward({ ...ot, misses: 0, perfectHits: 0 }).bonusSec, 30)
  assert.equal(computeTimingReward({ ...ot, misses: 0, perfectHits: 3 }).bonusSec, 30)
  assert.deepEqual(computeTimingReward({ ...ot, autoCompleted: true, misses: 0, perfectHits: 0 }), { bonusSec: ACTIVITY_BONUS_SEC })
  assert.deepEqual(computeTimingReward({ ...ot, autoCompleted: true, misses: 0, perfectHits: 2 }), { bonusSec: ACTIVITY_BONUS_SEC })

  // Accelerating cycle: hit 0 (1.6s) < hit 1 (1.3s) < hit 2 (1.1s); overtime faster by 1.3x
  assert.deepEqual(TIMING_HIT_CYCLE_SECS, [1.6, 1.3, 1.1])
  const s0 = tickTimingActivity({ ...createTimingActivity(), hits: 0, pos: 0, dir: 1 }, 0.05).state
  const s1 = tickTimingActivity({ ...createTimingActivity(), hits: 1, pos: 0, dir: 1 }, 0.05).state
  const s2 = tickTimingActivity({ ...createTimingActivity(), hits: 2, pos: 0, dir: 1 }, 0.05).state
  assert.ok(s0.pos < s1.pos && s1.pos < s2.pos)
  const sot = tickTimingActivity({ ...createTimingActivity(), variant: 'overtime', hits: 0, pos: 0, dir: 1 }, 0.05).state
  assert.ok(Math.abs(sot.pos / s0.pos - TIMING_OVERTIME_MULT) < 1e-6)

  // Deterministic variants cover all 3 mutually exclusive states
  const seen = new Set<string>()
  for (let i = 1; i <= 200; i++) seen.add(pickTimingVariant('seed-var', 1, i))
  assert.deepEqual([...seen].sort(), ['jammed', 'normal', 'overtime'])

  // Jammed variant triggers jam after hit 1, pauses cursor until unjammed, then allows hit 2-3
  const jamState = { ...createTimingActivity(), variant: 'jammed' as const, pos: TIMING_PERFECT_MIN + 0.02 }
  const h1 = hitTimingActivity(jamState, false)
  assert.equal(h1.perfect, true)
  assert.equal(h1.state.isJammed, true)
  const jammedPos = h1.state.pos
  const ticked = tickTimingActivity(h1.state, 0.05).state
  assert.equal(ticked.pos, jammedPos)
  const unjam = hitTimingActivity(ticked, false)
  assert.equal(unjam.unjammed, true)
  assert.equal(unjam.state.isJammed, false)
  assert.equal(unjam.state.jamCleared, true)

  // Space during miss-lock is a no-op (never adds misses or resets missDelaySec)
  const missed = hitTimingActivity({ ...createTimingActivity(), pos: 0.05 }, false)
  assert.equal(missed.hit, false)
  assert.equal(missed.state.misses, 1)
  const locked = tickTimingActivity(missed.state, 0.05).state
  const ignoredHit = hitTimingActivity(locked, false)
  assert.equal(ignoredHit.ignored, true)
  assert.equal(ignoredHit.state.misses, 1)
  assert.equal(ignoredHit.state.missDelaySec, locked.missDelaySec)
})

test('TRAIN_STUDY: 3 categories, +25s fast/clean vs +20s slow/mistake, soft 10s never cancels, studiedFactsCount persists', () => {
  const cats = new Set(QUIZ_POOL.map(p => p.category))
  assert.deepEqual([...cats].sort(), ['law', 'life', 'vocational'])
  assert.ok(QUIZ_CATEGORY_META.law.badge && QUIZ_CATEGORY_META.vocational.badge && QUIZ_CATEGORY_META.life.badge)

  // Clean & <= 10s -> +25s
  const fast = tickQuizActivity(createQuizActivity('s-q6', 1, 1), 0.05)
  assert.equal(computeQuizReward({ ...fast, mistakes: 0, elapsedSec: 5 }).bonusSec, QUIZ_BONUS_FAST_SEC)
  // Mistake or > 10s -> +20s
  assert.equal(computeQuizReward({ ...fast, mistakes: 1, elapsedSec: 5 }).bonusSec, ACTIVITY_BONUS_SEC)
  assert.equal(computeQuizReward({ ...fast, mistakes: 0, elapsedSec: QUIZ_SOFT_BONUS_SEC + 0.1 }).bonusSec, ACTIVITY_BONUS_SEC)

  // Soft 10s timer never cancels matching
  let slow = { ...createQuizActivity('s-q6', 1, 1), elapsedSec: 12 }
  slow = tryMatchQuizPair(slow, slow.pairs[0]!.id, slow.pairs[0]!.id).state
  assert.equal(slow.matchedIds.length, 1)

  // Controller increments studiedFactsCount in localStorage without mutating player.stats
  const { session, storage } = makeStore('seed-p6-quiz')
  const ctrl = new PixelWorldController({ store: session, storage })
  const statsBefore = { ...session.getState().run!.player.stats }
  ctrl.fastTravelToZone('LIBRARY')
  ctrl.playerX = ZONE_BY_ID.LIBRARY.anchor.tx + 0.5
  ctrl.playerY = ZONE_BY_ID.LIBRARY.anchor.ty + 0.5
  assert.equal(ctrl.openActivity('TRAIN_STUDY'), true)
  const pairs = (ctrl.activitySession as ReturnType<typeof createQuizActivity>).pairs
  for (const p of pairs) {
    ctrl.selectQuizTerm(p.id)
    ctrl.selectQuizDef(p.id)
  }
  assert.equal(ctrl.getHudSnapshot().studiedFactsCount, 3)
  assert.equal(loadBadgeState(storage).studiedFactsCount, 3)
  assert.equal(ctrl.stanceSec.TRAIN_STUDY, QUIZ_BONUS_FAST_SEC)
  assert.deepEqual(session.getState().run!.player.stats, statsBefore)
})

test('SOCIALIZE: mood chips match relationships, rumors hint hidden spot without revealing fog, 1.5s speech bubble', () => {
  assert.equal(getNpcMoodChip(5).tone, 'good')
  assert.equal(getNpcMoodChip(0).tone, 'neutral')
  assert.equal(getNpcMoodChip(-3).tone, 'bad')

  assert.ok(getHiddenSpotDirectionHint({ tx: 9, ty: 2 }).includes('Nhà quản giáo'))
  assert.ok(getHiddenSpotDirectionHint({ tx: 57, ty: 14 }).includes('xưởng may'))

  let hintAttempt = 0
  for (let i = 1; i <= 50; i++) {
    if (maybeGetHiddenSpotHint('seed-p6-soc', 1, i, 5, [{ tx: 9, ty: 2 }])) { hintAttempt = i; break }
  }
  assert.ok(hintAttempt > 0)

  const { session, storage } = makeStore('seed-p6-soc')
  const ctrl = new PixelWorldController({ store: session, storage })
  const run = session.getState().run!
  if (run.player.relationships) run.player.relationships.cellmate = 5
  const relBefore = { ...run.player.relationships }
  const hidden = ctrl.getActiveSpots().find(s => s.isHidden)!
  const fogBefore = ctrl.fog[tileIndex(hidden.tx, hidden.ty)]

  let sawHint = false
  for (let i = 1; i <= hintAttempt; i++) {
    assert.equal(ctrl.openActivity('SOCIALIZE'), true)
    ctrl.chooseSocializeTopic('rumors')
    if ((ctrl.activitySession as SocializeState | null)?.hintText) sawHint = true
    ctrl.finishSocialize()
    ctrl.elapsedSec = 0
  }
  assert.equal(sawHint, true)
  assert.equal(ctrl.fog[tileIndex(hidden.tx, hidden.ty)], fogBefore)
  if (fogBefore === FOG_UNEXPLORED) assert.equal(ctrl.fog[tileIndex(hidden.tx, hidden.ty)], FOG_UNEXPLORED)
  assert.ok(ctrl.getRenderState().speechBubble !== null)
  assert.equal(ctrl.getRenderState().speechBubble?.durationSec, 1.5)
  for (let i = 0; i < 35; i++) ctrl.tick(0.05)
  assert.equal(ctrl.getRenderState().speechBubble, null)
  assert.deepEqual(session.getState().run!.player.relationships, relBefore)
})

test('LAY_LOW: context-accurate VN reflections, cell-check only in CELL_BLOCK (never SOLITARY), always +20s without stat mutation', () => {
  const ref1 = getLayLowReflection('seed-ll', 1, 1, false)
  const ref2 = getLayLowReflection('seed-ll', 1, 1, false)
  const sol1 = getLayLowReflection('seed-ll', 1, 1, true)
  assert.equal(ref1, ref2)
  assert.ok(ref1.length > 0 && sol1.length > 0 && ref1 !== sol1)
  assert.ok(!/Funds|Na Uy|lao động quá sức/i.test(ref1))
  assert.ok(!/Funds|Na Uy|lao động quá sức/i.test(sol1))

  // Never triggers in SOLITARY
  for (let i = 1; i <= 200; i++) {
    assert.equal(shouldTriggerCellCheck('seed-ll', 1, i, true), false)
  }

  // Triggers in CELL_BLOCK for some attempt and resolves to +20s LAY_LOW without mutating stats
  let checkAttempt = 0
  for (let i = 1; i <= 200; i++) {
    if (shouldTriggerCellCheck('seed-p6-check', 1, i, false)) { checkAttempt = i; break }
  }
  assert.ok(checkAttempt > 0)

  const { session, storage } = makeStore('seed-p6-check')
  const ctrl = new PixelWorldController({ store: session, storage })
  const statsBefore = { ...session.getState().run!.player.stats }
  // Run instant lay low until cell check triggers once, then resolve
  let sawCheck = false
  let sawReflection = false
  for (let i = 1; i <= checkAttempt; i++) {
    ctrl.elapsedSec = 0
    assert.equal(ctrl.openActivity('LAY_LOW'), true)
    const completed = ctrl.doInstantLayLow()
    if (ctrl.activitySession?.kind === 'LAY_LOW' && ctrl.activitySession.cellCheckActive) {
      assert.equal(completed, false)
      sawCheck = true
      assert.equal(ctrl.doInstantLayLow('pretend'), true)
      assert.equal(ctrl.activitySession, null)
      assert.equal(ctrl.elapsedSec, ACTIVITY_BONUS_SEC)
      assert.equal(ctrl.toast, getCellCheckReply('pretend'))
      break
    }
    assert.equal(completed, true)
    assert.ok(ctrl.toast.length > 0)
    sawReflection = true
  }
  assert.equal(sawCheck, true)
  if (!sawReflection) {
    ctrl.elapsedSec = 0
    assert.equal(ctrl.openActivity('LAY_LOW'), true)
    if (ctrl.doInstantLayLow()) assert.ok(ctrl.toast.length > 0)
  }
  assert.deepEqual(session.getState().run!.player.stats, statsBefore)
})

test('FloatingFeedback juice spawns on activity/spot and expires after 0.9s', () => {
  const { session, storage } = makeStore('seed-p6-juice')
  const ctrl = new PixelWorldController({ store: session, storage })
  const spot = ctrl.getActiveSpots()[0]!
  updateFogVisibility(ctrl.fog, spot.tx, spot.ty)
  ctrl.collectDiscoverySpot(spot)
  ctrl.closeDialogue()
  assert.ok(ctrl.getRenderState().floatingFeedbacks.length >= 1)
  for (let i = 0; i < 25; i++) ctrl.tick(0.05)
  assert.equal(ctrl.getRenderState().floatingFeedbacks.length, 0)
})

test('onHudChange fires on missDelaySec clear & 0.1s quiz tick, Esc does not reroll, external modal freezes clock, and SOCIALIZE picks local NPC', () => {
  const { session, storage } = makeStore('seed-p6-reg')
  let hudCount = 0
  const ctrl = new PixelWorldController({ store: session, storage, onHudChange: () => { hudCount++ } })

  // External modal freezes 60s clock and blocks opening activities
  ctrl.setExternalModalOpen(true)
  ctrl.tick(0.05)
  ctrl.tick(0.05)
  assert.equal(ctrl.elapsedSec, 0)
  assert.equal(ctrl.openActivity('LAY_LOW'), false)
  ctrl.setExternalModalOpen(false)

  // SOCIALIZE in CELL_BLOCK during afternoon (elapsedSec=35) picks cellmate
  ctrl.elapsedSec = 35
  assert.equal(ctrl.openActivity('SOCIALIZE'), true)
  assert.equal((ctrl.activitySession as SocializeState).npcId, 'cellmate')
  ctrl.cancelActivity()

  // SOCIALIZE in COURTYARD during morning (elapsedSec=5) picks closest of cellmate/cellBoss
  updateFogVisibility(ctrl.fog, ZONE_BY_ID.COURTYARD.anchor.tx, ZONE_BY_ID.COURTYARD.anchor.ty)
  ctrl.fastTravelToZone('COURTYARD')
  ctrl.elapsedSec = 5
  ctrl.playerX = 23.5
  ctrl.playerY = 20.5
  assert.equal(ctrl.openActivity('SOCIALIZE'), true)
  assert.equal((ctrl.activitySession as SocializeState).npcId, 'cellmate')
  ctrl.cancelActivity()

  // Esc cancel on HARD_LABOR does not reroll variant (same seed/month/attempt)
  updateFogVisibility(ctrl.fog, ZONE_BY_ID.WORKSHOP.anchor.tx, ZONE_BY_ID.WORKSHOP.anchor.ty)
  ctrl.fastTravelToZone('WORKSHOP')
  assert.equal(ctrl.openActivity('HARD_LABOR'), true)
  const firstVariant = ctrl.activitySession?.kind === 'HARD_LABOR' ? ctrl.activitySession.variant : ''
  ctrl.cancelActivity()
  assert.equal(ctrl.openActivity('HARD_LABOR'), true)
  assert.equal(ctrl.activitySession?.kind === 'HARD_LABOR' ? ctrl.activitySession.variant : '', firstVariant)

  // hudKey emits when missDelaySec expires (unlocking Space button)
  const missRes = ctrl.hitWorkshopTiming(false)
  assert.equal(missRes.hit, false)
  const ignoredRes = ctrl.hitWorkshopTiming(false)
  assert.equal(ignoredRes.ignored, true)
  const beforeUnlock = hudCount
  for (let i = 0; i < 20; i++) ctrl.tick(0.05)
  assert.ok(hudCount > beforeUnlock)
  ctrl.cancelActivity()

  // TRAIN_STUDY emits on 0.1s elapsed ticks
  updateFogVisibility(ctrl.fog, ZONE_BY_ID.LIBRARY.anchor.tx, ZONE_BY_ID.LIBRARY.anchor.ty)
  ctrl.fastTravelToZone('LIBRARY')
  assert.equal(ctrl.openActivity('TRAIN_STUDY'), true)
  const beforeQuizTick = hudCount
  for (let i = 0; i < 4; i++) ctrl.tick(0.05)
  assert.ok(hudCount > beforeQuizTick)
})
