import assert from 'node:assert/strict'
import test from 'node:test'
import {
  FOG_B64_LENGTH,
  FOG_EXPLORED,
  FOG_TILE_COUNT,
  FOG_UNEXPLORED,
  FOG_VISIBLE,
  createInitialFog,
  decodeExploredMaskB64,
  encodeExploredMaskB64,
  isNpcVisibleInFog,
  restoreFogFromMask,
  updateFogVisibility,
} from '../src/features/pixel-world/model/fogOfWar.ts'
import { MAP_WIDTH, tileIndex } from '../src/features/pixel-world/model/mapVn.ts'

test('vision radius R=6 distinguishes UNEXPLORED, EXPLORED, VISIBLE and hides NPCs outside VISIBLE', () => {
  const fog = createInitialFog(10, 21)
  // Spawn is VISIBLE
  assert.equal(fog[tileIndex(10, 21)], FOG_VISIBLE)
  assert.equal(isNpcVisibleInFog(fog, 10, 21), true)
  // Distance 6 along X (16, 21) is VISIBLE
  assert.equal(fog[tileIndex(16, 21)], FOG_VISIBLE)
  // West cell block corner (4, 16) is pre-EXPLORED but outside R=6
  assert.equal(fog[tileIndex(4, 16)], FOG_EXPLORED)
  assert.equal(isNpcVisibleInFog(fog, 4, 16), false)
  // Far corner (50, 38) is UNEXPLORED
  assert.equal(fog[tileIndex(50, 38)], FOG_UNEXPLORED)
  assert.equal(isNpcVisibleInFog(fog, 50, 38), false)

  // Moving away turns old VISIBLE tile into EXPLORED
  updateFogVisibility(fog, 24, 21)
  assert.equal(fog[tileIndex(10, 21)], FOG_EXPLORED)
  assert.equal(isNpcVisibleInFog(fog, 10, 21), false)
  assert.equal(fog[tileIndex(24, 21)], FOG_VISIBLE)
  assert.equal(isNpcVisibleInFog(fog, 24, 21), true)

  // Moving back inside ALREADY EXPLORED tiles still moves VISIBLE and downgrades old tiles to EXPLORED
  updateFogVisibility(fog, 14, 21)
  assert.equal(fog[tileIndex(14, 21)], FOG_VISIBLE)
  assert.equal(fog[tileIndex(24, 21)], FOG_EXPLORED)
  assert.equal(fog[tileIndex(4, 21)], FOG_EXPLORED)
})

test('Base64 bitset roundtrip covers edge bits 0, 7, 8, last bit, all-0, all-1, alternating, and length=440', () => {
  const cases: Uint8Array[] = []

  // All 0
  cases.push(new Uint8Array(FOG_TILE_COUNT))

  // All 1
  const allOne = new Uint8Array(FOG_TILE_COUNT).fill(FOG_EXPLORED)
  cases.push(allOne)

  // Edge bits 0, 7, 8, last
  const edges = new Uint8Array(FOG_TILE_COUNT)
  for (const idx of [0, 7, 8, FOG_TILE_COUNT - 1]) edges[idx] = FOG_VISIBLE
  cases.push(edges)

  // Alternating pattern
  const alt = new Uint8Array(FOG_TILE_COUNT)
  for (let i = 0; i < FOG_TILE_COUNT; i++) alt[i] = i % 2 === 0 ? FOG_EXPLORED : FOG_UNEXPLORED
  cases.push(alt)

  for (const fog of cases) {
    const encoded = encodeExploredMaskB64(fog)
    assert.equal(encoded.length, FOG_B64_LENGTH)
    assert.ok(!encoded.includes('='), 'Base64 must have no padding')
    const decoded = decodeExploredMaskB64(encoded)
    assert.ok(decoded)
    for (let i = 0; i < FOG_TILE_COUNT; i++) {
      assert.equal(decoded[i], (fog[i] ?? 0) > 0 ? FOG_EXPLORED : FOG_UNEXPLORED)
    }
  }

  // Verify little-endian bit order on index 0..7
  const le = new Uint8Array(FOG_TILE_COUNT)
  le[0] = 1
  le[7] = 1
  le[MAP_WIDTH] = 1
  const leDecoded = decodeExploredMaskB64(encodeExploredMaskB64(le))!
  assert.equal(leDecoded[0], 1)
  assert.equal(leDecoded[1], 0)
  assert.equal(leDecoded[7], 1)
  assert.equal(leDecoded[MAP_WIDTH], 1)
})

test('corrupted Base64 falls back safely to initial fog', () => {
  assert.equal(decodeExploredMaskB64('invalid'), null)
  assert.equal(decodeExploredMaskB64('!'.repeat(FOG_B64_LENGTH)), null)
  const restored = restoreFogFromMask('corrupted-data', 10, 21)
  assert.equal(restored[tileIndex(10, 21)], FOG_VISIBLE)
  assert.equal(restored[tileIndex(4, 16)], FOG_EXPLORED)
  assert.equal(restored[tileIndex(54, 40)], FOG_UNEXPLORED)
})
