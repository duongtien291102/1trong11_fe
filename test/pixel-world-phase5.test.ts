import assert from 'node:assert/strict'
import test from 'node:test'
import { createGameSession } from '../src/entities/game-session/model/session.ts'
import { migrateSaveGame } from '../src/entities/game-session/model/storage.ts'
import {
  ACTIVITY_BONUS_SEC, QUIZ_POOL, QUIZ_POOL_MIN, SOCIALIZE_REPLIES, TIMING_SOFT_TIMEOUT_SEC,
  createQuizActivity, createTimingActivity, getSocializeReply, hitTimingActivity, tickTimingActivity, tryMatchQuizPair,
} from '../src/features/pixel-world/model/activities.ts'
import { MONTH_DURATION_SEC, PixelWorldController, computeDominantStance } from '../src/features/pixel-world/model/controller.ts'
import { SOLITARY_SPOT_POOL, generateDiscoverySpots } from '../src/features/pixel-world/model/discoverySpots.ts'
import { FOG_VISIBLE, updateFogVisibility } from '../src/features/pixel-world/model/fogOfWar.ts'
import { tileIndex } from '../src/features/pixel-world/model/mapVn.ts'

function makeStore(seed = 'seed-p5') {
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
  session.getState().start('Minh', 'VN', seed, { forceCountry: true })
  session.getState().setClockOwner('pixel2d')
  return { session, storage }
}

test('auto-flow 1x advances only elapsedSec, all-zero falls back to LAY_LOW, and tie breaks to lastStance', () => {
  const { session, storage } = makeStore('seed-p5-flow')
  const ctrl = new PixelWorldController({ store: session, storage })
  ctrl.tick(0.05)
  assert.ok(ctrl.elapsedSec > 0)
  assert.deepEqual(ctrl.stanceSec, { HARD_LABOR: 0, TRAIN_STUDY: 0, SOCIALIZE: 0, LAY_LOW: 0 })
  assert.equal(computeDominantStance(ctrl.stanceSec, null), 'LAY_LOW')
  assert.equal(computeDominantStance({ HARD_LABOR: 20, TRAIN_STUDY: 20, SOCIALIZE: 0, LAY_LOW: 0 }, 'TRAIN_STUDY'), 'TRAIN_STUDY')

  // Fixed 0.6s fast-forward animation regardless of speedMultiplier
  ctrl.setSpeedMultiplier(4)
  ctrl.elapsedSec = 0
  ctrl.isPaused = true
  assert.equal(ctrl.triggerFastForward(), true)
  ctrl.tick(0.05)
  assert.ok(ctrl.elapsedSec < 10, `Expected fixed 0.6s animation step, got elapsedSec=${ctrl.elapsedSec}`)
})

test('tryStepMonth resets isPaused=false, clamps pending at 59.9, and triggers MANDATORY pulse from any source', () => {
  const { session, storage } = makeStore('seed-p5-step')
  const ctrl = new PixelWorldController({ store: session, storage })
  ctrl.setPaused(true)
  ctrl.advanceClock(60)
  assert.equal(ctrl.tryStepMonth('activity'), true)
  assert.equal(ctrl.isPaused, false)
  assert.ok(ctrl.toast.includes('Tháng mới'))

  // Pending clamps advanceClock to 59.9
  session.setState(s => ({ ...s, run: { ...s.run!, pending: 'EVT_CELL_VN_01' } }))
  ctrl.advanceClock(65)
  assert.equal(ctrl.elapsedSec, 59.9)
  assert.equal(ctrl.tryStepMonth('tick'), false)

  // MANDATORY pending pulse triggers on tick even when injected outside stepMonth
  session.setState(s => ({ ...s, run: { ...s.run!, pending: 'EVT_VN_AMNESTY' } }))
  ctrl.tick(0.05)
  assert.ok(ctrl.getRenderState().mandatoryPulseAgeSec !== null)
})

test('4 activities: open while paused, cancel on Esc without +20s, instant LAY_LOW, sleep forces LAY_LOW, no stat mutation', () => {
  const { session, storage } = makeStore('seed-p5-acts')
  const ctrl = new PixelWorldController({ store: session, storage })
  const statsBefore = { ...session.getState().run!.player.stats }
  const relBefore = { ...session.getState().run!.player.relationships }

  // Open while paused is allowed
  ctrl.setPaused(true)
  assert.equal(ctrl.openActivity('LAY_LOW'), true)
  assert.equal(ctrl.cancelActivity(), undefined)
  assert.equal(ctrl.elapsedSec, 0)

  // Instant Chợp mắt adds +20s to elapsedSec & LAY_LOW and closes overlay
  ctrl.openActivity('LAY_LOW')
  ctrl.doInstantLayLow()
  assert.equal(ctrl.activitySession, null)
  assert.equal(ctrl.elapsedSec, ACTIVITY_BONUS_SEC)
  assert.equal(ctrl.stanceSec.LAY_LOW, ACTIVITY_BONUS_SEC)
  assert.equal(ctrl.lastStance, 'LAY_LOW')

  // sleepUntilEndOfMonth fills remaining seconds into LAY_LOW even if HARD_LABOR was already done
  ctrl.stanceSec.HARD_LABOR = 20
  ctrl.stanceSec.LAY_LOW = 0
  ctrl.elapsedSec = 20
  ctrl.openActivity('LAY_LOW')
  assert.equal(ctrl.sleepUntilEndOfMonth(), true)
  ctrl.tick(0.05)
  assert.ok(ctrl.stanceSec.LAY_LOW > 0)

  // Cancel on other modal open
  ctrl.fastForwarding = false
  ctrl.openCanteen('canteen')
  assert.equal(ctrl.openActivity('LAY_LOW'), false)
  ctrl.closeCanteen()

  assert.deepEqual(session.getState().run!.player.stats, statsBefore)
  assert.deepEqual(session.getState().run!.player.relationships, relBefore)
})

test('timing bar soft timeout 15s, quiz pool >= 12, and 18 socialize replies vary by relationship tier', () => {
  let timing = createTimingActivity()
  for (let i = 0; i < Math.ceil(TIMING_SOFT_TIMEOUT_SEC / 0.05) + 1; i++) {
    const res = tickTimingActivity(timing, 0.05)
    timing = res.state
    if (res.completed) break
  }
  assert.equal(timing.autoCompleted, true)
  assert.equal(hitTimingActivity(createTimingActivity(), true).hit, true)

  assert.ok(QUIZ_POOL.length >= QUIZ_POOL_MIN)
  let quiz = createQuizActivity('seed-q', 1, 1)
  assert.equal(quiz.pairs.length, 3)
  for (const pair of quiz.pairs) {
    const res = tryMatchQuizPair(quiz, pair.id, pair.id)
    quiz = res.state
    assert.equal(res.matched, true)
  }
  assert.equal(quiz.matchedIds.length, 3)

  let replyCount = 0
  for (const npc of ['cellmate', 'cellBoss'] as const) {
    for (const topic of ['family', 'rumors', 'daily'] as const) {
      assert.equal(SOCIALIZE_REPLIES[npc][topic].length, 3)
      replyCount += 3
      const pos = getSocializeReply(npc, topic, 5)
      const mid = getSocializeReply(npc, topic, 0)
      const neg = getSocializeReply(npc, topic, -5)
      assert.notEqual(pos, mid)
      assert.notEqual(mid, neg)
    }
  }
  assert.equal(replyCount, 18)
})

test('discovery spots are deterministic, exclude SOLITARY when open, persist collectedSpotIds, and skip regen on RELEASED', () => {
  const s1 = generateDiscoverySpots('seed-spots', 1, false)
  const s2 = generateDiscoverySpots('seed-spots', 1, false)
  assert.deepEqual(s1, s2)
  assert.ok(s1.length >= 2 && s1.length <= 3)
  assert.ok(s1.some(s => s.title.includes('Vật phẩm ẩn')))
  assert.ok(s1.every(s => s.zone !== 'SOLITARY'))

  const sol = generateDiscoverySpots('seed-spots', 1, true)
  const allowed = new Set(SOLITARY_SPOT_POOL.map(p => `${p.tx},${p.ty}`))
  assert.ok(sol.every(s => allowed.has(`${s.tx},${s.ty}`)))

  const { session, storage } = makeStore('seed-spots')
  const ctrl = new PixelWorldController({ store: session, storage })
  const spot = ctrl.getActiveSpots()[0]!
  updateFogVisibility(ctrl.fog, spot.tx, spot.ty)
  assert.equal(ctrl.fog[tileIndex(spot.tx, spot.ty)], FOG_VISIBLE)

  assert.equal(ctrl.collectDiscoverySpot(spot), true)
  assert.equal(ctrl.getActiveSpots().some(s => s.id === spot.id), false)
  const serialized = JSON.stringify({ ...session.getState().run!, speed: 1 })
  const restored = migrateSaveGame(serialized)
  assert.equal(restored.success, true)
  assert.ok(restored.data?.world2d?.collectedSpotIds?.includes(spot.id))

  // RELEASED skips regenerating new month spots and exits to classic
  session.setState(s => ({ ...s, run: { ...s.run!, player: { ...s.run!.player, sentenceRemaining: 1 } } }))
  ctrl.elapsedSec = MONTH_DURATION_SEC
  ctrl.tryStepMonth('tick')
  assert.equal(ctrl.exitToClassic, true)
})
