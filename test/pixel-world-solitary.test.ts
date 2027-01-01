import assert from 'node:assert/strict'
import test from 'node:test'
import { purchaseAllowed } from '../src/entities/game-session/model/rules.ts'
import { createGameSession } from '../src/entities/game-session/model/session.ts'
import { PixelWorldController } from '../src/features/pixel-world/model/controller.ts'
import { SOLITARY_DOORS, SOLITARY_EVENT_STAND, isTileBlocked } from '../src/features/pixel-world/model/mapVn.ts'

test('solitary allows opening pending events, restricts purchases to lawyer, and unlocks doors at 0', () => {
  const session = createGameSession()
  session.getState().start('Đức', 'VN', 'seed-pw-solitary', { forceCountry: true })
  session.getState().setClockOwner('pixel2d')
  session.setState(s => ({
    ...s,
    run: {
      ...s.run!,
      pending: 'EVT_VN_AMNESTY_INFO',
      player: {
        ...s.run!.player,
        stats: { ...s.run!.player.stats, funds: 500 },
        flags: { ...s.run!.player.flags, solitaryMonths: 2 },
      },
    },
  }))

  const p = session.getState().run!.player
  assert.equal(purchaseAllowed(p, 'lawyer', 0), true)
  assert.equal(purchaseAllowed(p, 'medicine', 0), false)
  assert.equal(purchaseAllowed(p, 'letter', 0), false)

  const ctrl = new PixelWorldController({ store: session })
  const pendingNpc = ctrl.getNpcs().find(n => n.hasPending)
  assert.ok(pendingNpc)
  assert.equal(pendingNpc.tx, SOLITARY_EVENT_STAND.tx)
  assert.equal(pendingNpc.ty, SOLITARY_EVENT_STAND.ty)

  // Solitary door is locked while solitaryMonths > 0
  assert.equal(isTileBlocked(ctrl.grid, SOLITARY_DOORS[0]!.tx, SOLITARY_DOORS[0]!.ty, true), true)

  // Event can still be opened via button helper
  ctrl.openSolitaryPendingEvent()
  assert.equal(ctrl.eventModalOpen, true)

  // Resolve pending and step through solitary months
  session.setState(s => ({ ...s, run: { ...s.run!, pending: null, pauseReason: '' } }))
  ctrl.closeEventModal()
  session.getState().stepMonth('LAY_LOW')
  session.setState(s => ({ ...s, run: { ...s.run!, pending: null, pauseReason: '' } }))
  session.getState().stepMonth('LAY_LOW')
  assert.equal(session.getState().run!.player.flags.solitaryMonths, 0)
  assert.equal(isTileBlocked(ctrl.grid, SOLITARY_DOORS[0]!.tx, SOLITARY_DOORS[0]!.ty, false), false)
})
