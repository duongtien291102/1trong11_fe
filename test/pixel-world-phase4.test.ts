import assert from 'node:assert/strict'
import test from 'node:test'
import { compactRemoteSave } from '../src/entities/game-session/api/gameApi.ts'
import { createGameSession } from '../src/entities/game-session/model/session.ts'
import {
  emptyBadgeState, evaluateBadges, getDayNightTint, getMonthlyWeather,
} from '../src/features/pixel-world/model/atmosphere.ts'
import { PixelWorldController } from '../src/features/pixel-world/model/controller.ts'
import { createInitialFog, encodeExploredMaskB64, updateFogVisibility } from '../src/features/pixel-world/model/fogOfWar.ts'
import { INTERACTIVE_PROPS, ZONES } from '../src/features/pixel-world/model/mapVn.ts'
import { getNpcPositionForShift, type NpcId } from '../src/features/pixel-world/model/npcMapping.ts'

function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() { return map.size },
    clear() { map.clear() },
    getItem(k: string) { return map.get(k) ?? null },
    key(i: number) { return Array.from(map.keys())[i] ?? null },
    removeItem(k: string) { map.delete(k) },
    setItem(k: string, v: string) { map.set(k, v) },
  }
}

test('NPC lerp across 30s..33s sets minimapDirty while player stands still doing activity', () => {
  const session = createGameSession(memoryStorage())
  session.getState().start('Hòa', 'VN', 'seed-p4-shift', { forceCountry: true })
  session.getState().setClockOwner('pixel2d')
  const ctrl = new PixelWorldController({ store: session })
  ctrl.elapsedSec = 29.98
  ctrl.minimapDirty = false

  ctrl.tick(0.05)
  assert.equal(ctrl.minimapDirty, true)
  const mid = getNpcPositionForShift('cellBoss', 31.5)
  assert.equal(mid.walking, true)
  assert.ok(mid.tx > 25 && mid.tx < 40)
  assert.equal(getNpcPositionForShift('cellBoss', 33).walking, false)
})

test('compactRemoteSave drops world2d fallback if payload remains > 58KB after cutting logs', () => {
  const session = createGameSession(memoryStorage())
  session.getState().start('An', 'VN', 'seed-p4-compact', { forceCountry: true })
  session.getState().syncWorld2D({
    mapId: 'VN_PRISON_V2',
    tx: 8.5, ty: 18.5, elapsedSec: 10,
    stanceSec: { HARD_LABOR: 0, TRAIN_STUDY: 0, SOCIALIZE: 0, LAY_LOW: 10 },
    exploredMaskB64: encodeExploredMaskB64(createInitialFog(8, 18)),
  })
  const hugeRun = {
    ...session.getState().run!,
    eventLog: Array.from({ length: 40 }, (_, i) => ({
      month: i, kind: 'note' as const, title: 'Note', text: 'x'.repeat(1600),
    })),
  }
  const compacted = compactRemoteSave(hugeRun)
  const parsed = JSON.parse(compacted) as { world2d?: unknown; seed: string }
  assert.equal(parsed.world2d, undefined)
  assert.equal(parsed.seed, 'seed-p4-compact')
})

test('first-entry zone toasts fire once per zone and persist across restore via seenZoneToasts', () => {
  const storage = memoryStorage()
  const session = createGameSession(storage)
  session.getState().start('Kiên', 'VN', 'seed-p4-toast', { forceCountry: true })
  session.getState().setClockOwner('pixel2d')
  const ctrl = new PixelWorldController({ store: session, storage })
  updateFogVisibility(ctrl.fog, 29, 21) // unlock COURTYARD anchor

  // First travel into COURTYARD fires toast and records seenZoneToasts
  assert.equal(ctrl.fastTravelToZone('COURTYARD'), true)
  assert.ok(ctrl.toast.includes('Sân chung'))
  assert.ok(session.getState().run!.world2d?.seenZoneToasts?.includes('COURTYARD'))

  // Reloading controller from saved run does not re-fire COURTYARD toast
  const ctrl2 = new PixelWorldController({ store: session, storage })
  ctrl2.dismissToast()
  assert.equal(ctrl2.fastTravelToZone('COURTYARD'), true)
  assert.equal(ctrl2.toast, '')
})

test('interactive props invoke instructions or flavor dialogue without mutating player stats', () => {
  const session = createGameSession(memoryStorage())
  session.getState().start('Bình', 'VN', 'seed-p4-props', { forceCountry: true })
  session.getState().setClockOwner('pixel2d')
  let instructionsOpened = 0
  const ctrl = new PixelWorldController({
    store: session,
    onOpenInstructions: () => { instructionsOpened++ },
  })
  const statsBefore = { ...session.getState().run!.player.stats }

  ctrl.interactWithProp(INTERACTIVE_PROPS.find(p => p.id === 'courtyard_board')!)
  assert.equal(instructionsOpened, 1)

  ctrl.interactWithProp(INTERACTIVE_PROPS.find(p => p.id === 'player_bed')!)
  assert.equal(ctrl.propDialogue?.title, 'Giường của bạn')
  ctrl.closeDialogue()

  ctrl.interactWithProp(INTERACTIVE_PROPS.find(p => p.id === 'solitary_bars')!)
  assert.equal(ctrl.propDialogue?.title, 'Song sắt biệt giam')
  assert.deepEqual(session.getState().run!.player.stats, statsBefore)
})

test('local badges unlock all 4 achievements and weather/tint are deterministic', () => {
  let state = emptyBadgeState()
  for (const z of ZONES) state = evaluateBadges(state, { zone: z.id }).state
  assert.ok(state.unlocked.includes('EXPLORE_ALL_9'))

  for (let i = 0; i < 3; i++) state = evaluateBadges(state, { completedStance: 'HARD_LABOR' }).state
  assert.ok(state.unlocked.includes('LABOR_STREAK_3'))

  const npcs: NpcId[] = ['cellmate', 'cellBoss', 'guard', 'foreman', 'instructor', 'canteen_staff', 'medic', 'visitor', 'visitation_guard', 'waiting_inmate']
  for (const n of npcs) state = evaluateBadges(state, { talkedNpc: n }).state
  assert.ok(state.unlocked.includes('TALK_ALL_10'))

  state = evaluateBadges(state, { cleanMonths: 6 }).state
  assert.ok(state.unlocked.includes('CLEAN_STREAK_6'))

  assert.equal(getMonthlyWeather('abc', 5), getMonthlyWeather('abc', 5))
  assert.ok(getDayNightTint(10))
  assert.equal(getDayNightTint(30), null)
  assert.ok(getDayNightTint(50))
})
