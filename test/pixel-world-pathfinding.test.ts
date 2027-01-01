import assert from 'node:assert/strict'
import test from 'node:test'
import { createInitialFog } from '../src/features/pixel-world/model/fogOfWar.ts'
import { PLAYER_SPAWN, TILE_WALL, ZONES, createVnMap, tileIndex } from '../src/features/pixel-world/model/mapVn.ts'
import { MAX_REPATHS_PER_GOAL, findPath } from '../src/features/pixel-world/model/pathfinding.ts'
import { PixelWorldController } from '../src/features/pixel-world/model/controller.ts'
import { createGameSession } from '../src/entities/game-session/model/session.ts'

test('A* reaches all 9 zone anchors when solitary unlocked and blocks SOLITARY when locked', () => {
  const grid = createVnMap()
  for (const z of ZONES) {
    const path = findPath(PLAYER_SPAWN, z.anchor, grid, { solitaryLocked: false })
    assert.ok(path && path.length >= 0, `Expected path from spawn to ${z.id}`)
  }
  const lockedPath = findPath(PLAYER_SPAWN, ZONES.find(z => z.id === 'SOLITARY')!.anchor, grid, { solitaryLocked: true })
  assert.equal(lockedPath, null)
})

test('A* forbids diagonal corner-cutting and routes around walls', () => {
  const grid = createVnMap()
  // Block (10, 17) and (9, 18) leaving diagonal gap between (9, 17) and (10, 18)
  grid[tileIndex(10, 17)] = TILE_WALL
  grid[tileIndex(9, 18)] = TILE_WALL
  const path = findPath({ tx: 9, ty: 17 }, { tx: 10, ty: 18 }, grid, { solitaryLocked: false })
  assert.ok(path && path.length >= 3, 'Should detour around corner instead of cutting diagonally')
  // Verify no consecutive step is a diagonal jump across those two walls
  const full = [{ tx: 9, ty: 17 }, ...path]
  for (let i = 1; i < full.length; i++) {
    const prev = full[i - 1]!
    const curr = full[i]!
    const isCornerCut = prev.tx === 9 && prev.ty === 17 && curr.tx === 10 && curr.ty === 18
    assert.equal(isCornerCut, false)
  }
})

test('re-path triggers when unexplored tile turns out to be a wall and stops at MAX_REPATHS_PER_GOAL', () => {
  const session = createGameSession()
  session.getState().start('Tú', 'VN', 'seed-repath', { forceCountry: true })
  session.getState().setClockOwner('pixel2d')
  const ctrl = new PixelWorldController({ store: session })
  // Place player just beside unexplored area and plan into a tile that is actually a wall
  ctrl.fog = createInitialFog(PLAYER_SPAWN.tx, PLAYER_SPAWN.ty)
  // Force an obstacle right next to player after planning
  const clicked = ctrl.clickWorldTile(38, 18, 0)
  assert.equal(clicked, true)
  // Block the next tile repeatedly with advancing timestamps
  let t = 500
  for (let i = 0; i <= MAX_REPATHS_PER_GOAL + 2; i++) {
    if (ctrl.path.length === 0) break
    const node = ctrl.path[0]!
    ctrl.grid[tileIndex(node.tx, node.ty)] = TILE_WALL
    ctrl.tick(0.05, t)
    t += 300
  }
  assert.equal(ctrl.path.length, 0, 'Controller must stop cleanly instead of looping infinitely')
})
