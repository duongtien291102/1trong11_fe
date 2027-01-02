import assert from 'node:assert/strict'
import test from 'node:test'
import { createGameSession } from '../src/entities/game-session/model/session.ts'
import { moveWithCollision } from '../src/features/pixel-world/model/collision.ts'
import {
  MONTH_DURATION_SEC,
  PixelWorldController,
  computeDominantStance,
} from '../src/features/pixel-world/model/controller.ts'
import { PLAYER_SPAWN, SOLITARY_SPAWN, createVnMap, zoneAt } from '../src/features/pixel-world/model/mapVn.ts'

function makeSession(seed = 'seed-pw-ctrl') {
  const session = createGameSession()
  session.getState().start('Hùng', 'VN', seed, { forceCountry: true })
  session.getState().setClockOwner('pixel2d')
  return session
}

test('computeDominantStance handles highest value, tie-break to lastStance, and all-zero fallback to LAY_LOW', () => {
  assert.equal(
    computeDominantStance({ HARD_LABOR: 10, TRAIN_STUDY: 25, SOCIALIZE: 5, LAY_LOW: 2 }, 'HARD_LABOR'),
    'TRAIN_STUDY',
  )
  assert.equal(
    computeDominantStance({ HARD_LABOR: 20, TRAIN_STUDY: 20, SOCIALIZE: 0, LAY_LOW: 0 }, 'TRAIN_STUDY'),
    'TRAIN_STUDY',
  )
  assert.equal(
    computeDominantStance({ HARD_LABOR: 0, TRAIN_STUDY: 0, SOCIALIZE: 0, LAY_LOW: 0 }, null),
    'LAY_LOW',
  )
})

test('60s clock auto-flows when unpaused, freezes on modal/tabHidden/Pause, and prevents double-trigger', () => {
  const session = makeSession('seed-pw-clock')
  const ctrl = new PixelWorldController({ store: session })

  // Tab hidden freezes clock
  ctrl.setTabHidden(true)
  ctrl.tick(0.05)
  assert.equal(ctrl.elapsedSec, 0)
  ctrl.setTabHidden(false)

  // Modal open freezes clock
  session.setState(s => ({ ...s, run: { ...s.run!, pendingReflection: 'INTAKE' } }))
  ctrl.tick(0.05)
  assert.equal(ctrl.elapsedSec, 0)
  session.setState(s => ({ ...s, run: { ...s.run!, pendingReflection: null } }))

  // Manual Pause freezes clock
  ctrl.setPaused(true)
  ctrl.tick(0.05)
  assert.equal(ctrl.elapsedSec, 0)
  ctrl.setPaused(false)

  // Crossing 60s triggers stepMonth EXACTLY once
  ctrl.playerX = PLAYER_SPAWN.tx + 0.5
  ctrl.playerY = PLAYER_SPAWN.ty + 0.5
  ctrl.elapsedSec = MONTH_DURATION_SEC - 0.02
  ctrl.tick(0.05)
  ctrl.tick(0.05)
  ctrl.tick(0.05)
  assert.equal(session.getState().month, 1)
  assert.ok(ctrl.elapsedSec < 1)
})

test('axis-separated collision slides smoothly along wall without tunneling', () => {
  const grid = createVnMap()
  // Walk diagonally into north wall of CELL_BLOCK (Map v2: y=16 is wall, y=17 is open interior)
  const startX = 12.5
  const startY = 17.3
  const moved = moveWithCollision(startX, startY, 0.25, -0.25, grid, false)
  assert.equal(moved.collidedY, true)
  assert.equal(moved.collidedX, false)
  assert.ok(moved.x > startX)
  assert.equal(moved.y, startY)
})

test('solitary teleport defers while modal is open and clears activity/path/dialogue', () => {
  const session = makeSession('seed-pw-solitary-tp')
  const ctrl = new PixelWorldController({ store: session })
  ctrl.openCanteen('canteen')
  session.setState(s => ({
    ...s,
    run: {
      ...s.run!,
      player: { ...s.run!.player, flags: { ...s.run!.player.flags, solitaryMonths: 2 } },
    },
  }))

  // While canteen modal is open, teleport must defer
  ctrl.tick(0.05)
  assert.notEqual(zoneAt(ctrl.playerX, ctrl.playerY), 'SOLITARY')

  // Once closed, teleport clears overlays and places player at SOLITARY_SPAWN
  ctrl.closeCanteen()
  ctrl.tick(0.05)
  assert.equal(zoneAt(ctrl.playerX, ctrl.playerY), 'SOLITARY')
  assert.equal(Math.floor(ctrl.playerX), SOLITARY_SPAWN.tx)
  assert.equal(Math.floor(ctrl.playerY), SOLITARY_SPAWN.ty)
  assert.equal(ctrl.activitySession, null)
  assert.equal(ctrl.path.length, 0)
  assert.equal(ctrl.dialogueNpcId, null)
})

test('fast-forward blocks when pending, cancels mid-animation, and falls back to LAY_LOW when all stanceSec are 0', () => {
  const session = makeSession('seed-pw-ff')
  const ctrl = new PixelWorldController({ store: session })

  // Blocked while pending
  session.setState(s => ({ ...s, run: { ...s.run!, pending: 'EVT_CELL_VN_01' } }))
  assert.equal(ctrl.triggerFastForward(), false)
  assert.equal(ctrl.fastForwarding, false)

  // Unblock and start fast-forward with zero stanceSec -> uses LAY_LOW
  session.setState(s => ({ ...s, run: { ...s.run!, pending: null } }))
  assert.equal(ctrl.triggerFastForward(), true)
  assert.equal(ctrl.lastStance, 'LAY_LOW')
  ctrl.tick(0.05)

  // Interrupt mid-animation with pending -> cancels and clamps <= 59.9
  ctrl.elapsedSec = 59.95
  session.setState(s => ({ ...s, run: { ...s.run!, pending: 'EVT_CELL_VN_01' } }))
  ctrl.tick(0.05)
  assert.equal(ctrl.fastForwarding, false)
  assert.ok(ctrl.elapsedSec <= 59.9)
})

test('RELEASED status exits to classic and stops advancing elapsedSec', () => {
  const session = makeSession('seed-pw-release')
  const ctrl = new PixelWorldController({ store: session })
  session.setState(s => ({
    ...s,
    run: {
      ...s.run!,
      player: { ...s.run!.player, status: 'RELEASED', sentenceRemaining: 0 },
    },
  }))
  ctrl.tick(0.05)
  assert.equal(ctrl.exitToClassic, true)
  assert.equal(session.getState().clockOwner, 'classic')
  const before = ctrl.elapsedSec
  ctrl.tick(0.05)
  assert.equal(ctrl.elapsedSec, before)
})

test('closeEventModal does not re-auto-open pending modal while standing next to pending NPC', () => {
  const session = makeSession('seed-pw-defer')
  const ctrl = new PixelWorldController({ store: session })
  session.setState(s => ({ ...s, run: { ...s.run!, pending: 'EVT_CELL_VN_01' } }))
  const pendingNpc = ctrl.getNpcs().find(n => n.hasPending)!
  ctrl.playerX = pendingNpc.tx + 0.5
  ctrl.playerY = pendingNpc.ty + 0.5

  ctrl.tick(0.05)
  assert.equal(ctrl.eventModalOpen, true)

  ctrl.closeEventModal()
  assert.equal(ctrl.eventModalOpen, false)
  ctrl.tick(0.05)
  assert.equal(ctrl.eventModalOpen, false)
})

test('triggerFastForward preserves dominant stance from stanceSec', () => {
  const session = makeSession('seed-pw-ff-active')
  const ctrl = new PixelWorldController({ store: session })
  ctrl.stanceSec.HARD_LABOR = 20
  ctrl.lastStance = 'HARD_LABOR'
  assert.equal(ctrl.triggerFastForward(), true)
  assert.equal(ctrl.lastStance, 'HARD_LABOR')
})

test('openCanteen separates canteenCategories between canteen and inmate/black_market', () => {
  const session = makeSession('seed-pw-canteen-split')
  const ctrl = new PixelWorldController({ store: session })

  ctrl.openCanteen('canteen')
  assert.deepEqual(ctrl.getHudSnapshot().canteenCategories, ['canteen'])

  ctrl.openCanteen('black_market')
  assert.deepEqual(ctrl.getHudSnapshot().canteenCategories, ['inmate', 'black_market'])

  ctrl.openCanteen('inmate')
  assert.deepEqual(ctrl.getHudSnapshot().canteenCategories, ['inmate', 'black_market'])
})
