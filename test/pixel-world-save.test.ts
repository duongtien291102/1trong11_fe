import assert from 'node:assert/strict'
import test from 'node:test'
import { compactRemoteSave } from '../src/entities/game-session/api/gameApi.ts'
import { createGameSession } from '../src/entities/game-session/model/session.ts'
import { migrateSaveGame } from '../src/entities/game-session/model/storage.ts'
import { createInitialFog, encodeExploredMaskB64 } from '../src/features/pixel-world/model/fogOfWar.ts'

test('World2DState roundtrips through migrateSaveGame / runSchema without being stripped', () => {
  const session = createGameSession()
  session.getState().start('Nam', 'VN', 'seed-pw-save', { forceCountry: true })
  const mask = encodeExploredMaskB64(createInitialFog(8, 18))
  const world2d = {
    mapId: 'VN_PRISON_V1' as const,
    tx: 12.25,
    ty: 18.5,
    elapsedSec: 27.5,
    stanceSec: { HARD_LABOR: 10, TRAIN_STUDY: 0, SOCIALIZE: 7.5, LAY_LOW: 10 },
    exploredMaskB64: mask,
  }
  session.getState().syncWorld2D(world2d)

  const serialized = JSON.stringify({ ...session.getState().run!, speed: 1 })
  const restored = migrateSaveGame(serialized)
  assert.equal(restored.success, true)
  assert.deepEqual(restored.data?.world2d, world2d)
})

test('compactRemoteSave preserves world2d even when compacting a save > 58KB', () => {
  const session = createGameSession()
  session.getState().start('Quân', 'VN', 'seed-pw-compact', { forceCountry: true })
  const world2d = {
    mapId: 'VN_PRISON_V1' as const,
    tx: 20.5,
    ty: 18.5,
    elapsedSec: 42,
    stanceSec: { HARD_LABOR: 0, TRAIN_STUDY: 0, SOCIALIZE: 42, LAY_LOW: 0 },
    exploredMaskB64: encodeExploredMaskB64(createInitialFog(20, 18)),
  }
  session.getState().syncWorld2D(world2d)

  const largeRun = {
    ...session.getState().run!,
    microEventLog: Array.from({ length: 400 }, (_, i) => ({
      month: i,
      title: 'Chi tiết tháng',
      text: 'x'.repeat(160),
    })),
  }
  const compacted = compactRemoteSave(largeRun)
  assert.ok(new TextEncoder().encode(compacted).length <= 58_000)
  const parsed = JSON.parse(compacted) as { world2d?: typeof world2d }
  assert.deepEqual(parsed.world2d, world2d)
})
