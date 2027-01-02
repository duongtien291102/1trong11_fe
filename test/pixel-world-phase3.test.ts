import assert from 'node:assert/strict'
import test from 'node:test'
import { createGameSession } from '../src/entities/game-session/model/session.ts'
import { PixelWorldController } from '../src/features/pixel-world/model/controller.ts'
import { getNpcPositionForShift } from '../src/features/pixel-world/model/npcMapping.ts'
import { FOG_EXPLORED, FOG_VISIBLE, updateFogVisibility } from '../src/features/pixel-world/model/fogOfWar.ts'
import { ZONE_BY_ID, tileIndex, zoneAt } from '../src/features/pixel-world/model/mapVn.ts'

test('NPC schedule transitions cellBoss, guard, and cellmate at elapsedSec = 30', () => {
  assert.equal(getNpcPositionForShift('cellBoss', 10).zone, 'COURTYARD')
  assert.equal(getNpcPositionForShift('cellBoss', 30).zone, 'INFIRMARY_ALLEY')

  assert.equal(getNpcPositionForShift('guard', 29.9).zone, 'WARD_NORTH')
  assert.equal(getNpcPositionForShift('guard', 30).zone, 'COURTYARD')

  assert.equal(getNpcPositionForShift('cellmate', 5).zone, 'COURTYARD')
  assert.equal(getNpcPositionForShift('cellmate', 45).zone, 'CELL_BLOCK')
})

test('fastTravel allows only explored zones and blocks during solitary or open modal', () => {
  const session = createGameSession()
  session.getState().start('Long', 'VN', 'seed-pw-p3', { forceCountry: true })
  session.getState().setClockOwner('pixel2d')
  const ctrl = new PixelWorldController({ store: session })

  // CELL_BLOCK is unlocked at spawn; LIBRARY is unexplored
  assert.equal(ctrl.fastTravelToZone('LIBRARY'), false)
  assert.equal(ctrl.fastTravelToZone('CELL_BLOCK'), true)
  assert.equal(zoneAt(ctrl.playerX, ctrl.playerY), 'CELL_BLOCK')

  // Fast Travel to an already-explored zone moves FOG_VISIBLE to target and downgrades old tile to FOG_EXPLORED
  const courtyardAnchor = ZONE_BY_ID.COURTYARD.anchor
  updateFogVisibility(ctrl.fog, courtyardAnchor.tx, courtyardAnchor.ty)
  updateFogVisibility(ctrl.fog, ZONE_BY_ID.CELL_BLOCK.anchor.tx, ZONE_BY_ID.CELL_BLOCK.anchor.ty)
  assert.equal(ctrl.fog[tileIndex(ZONE_BY_ID.CELL_BLOCK.anchor.tx, ZONE_BY_ID.CELL_BLOCK.anchor.ty)], FOG_VISIBLE)
  assert.equal(ctrl.fastTravelToZone('COURTYARD'), true)
  assert.equal(ctrl.fog[tileIndex(courtyardAnchor.tx, courtyardAnchor.ty)], FOG_VISIBLE)
  assert.equal(ctrl.fog[tileIndex(ZONE_BY_ID.CELL_BLOCK.anchor.tx, ZONE_BY_ID.CELL_BLOCK.anchor.ty)], FOG_EXPLORED)
  assert.equal(ctrl.minimapDirty, true)

  // Opening a modal blocks fast travel
  ctrl.openCanteen('canteen')
  assert.equal(ctrl.fastTravelToZone('CELL_BLOCK'), false)
  ctrl.closeCanteen()

  // Solitary blocks fast travel
  session.setState(s => ({
    ...s,
    run: {
      ...s.run!,
      player: { ...s.run!.player, flags: { ...s.run!.player.flags, solitaryMonths: 1 } },
    },
  }))
  assert.equal(ctrl.fastTravelToZone('CELL_BLOCK'), false)
})
