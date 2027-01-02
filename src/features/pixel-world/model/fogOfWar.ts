import { MAP_HEIGHT, MAP_WIDTH, PLAYER_SPAWN, ZONE_BY_ID, tileIndex, type ZoneId } from './mapVn.ts'

export const FOG_UNEXPLORED = 0
export const FOG_EXPLORED = 1
export const FOG_VISIBLE = 2
export const VISION_RADIUS = 6
export const FOG_TILE_COUNT = MAP_WIDTH * MAP_HEIGHT // 2640
export const FOG_BYTE_LENGTH = FOG_TILE_COUNT / 8 // 330
export const FOG_B64_LENGTH = 440

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const B64_IDX = new Int8Array(128).fill(-1)
for (let i = 0; i < B64.length; i++) B64_IDX[B64.charCodeAt(i)] = i

export function createInitialFog(centerTx = PLAYER_SPAWN.tx, centerTy = PLAYER_SPAWN.ty): Uint8Array {
  const fog = new Uint8Array(FOG_TILE_COUNT)
  // Reveal CELL_BLOCK interior, its doorway, and the front courtyard edge.
  for (let y = 16; y <= 27; y++) {
    for (let x = 4; x <= 23; x++) {
      if (x === 17 && y !== 21 && y !== 22) continue
      fog[tileIndex(x, y)] = FOG_EXPLORED
    }
  }
  updateFogVisibility(fog, centerTx, centerTy)
  return fog
}

export function updateFogVisibility(fog: Uint8Array, centerTx: number, centerTy: number): { newlyExplored: boolean } {
  const cx = Math.floor(centerTx)
  const cy = Math.floor(centerTy)
  for (let i = 0; i < FOG_TILE_COUNT; i++) {
    if (fog[i] === FOG_VISIBLE) fog[i] = FOG_EXPLORED
  }
  let newlyExplored = false
  const r2 = VISION_RADIUS * VISION_RADIUS
  for (let y = Math.max(0, cy - VISION_RADIUS); y <= Math.min(MAP_HEIGHT - 1, cy + VISION_RADIUS); y++) {
    for (let x = Math.max(0, cx - VISION_RADIUS); x <= Math.min(MAP_WIDTH - 1, cx + VISION_RADIUS); x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 > r2) continue
      const idx = tileIndex(x, y)
      if (fog[idx] === FOG_UNEXPLORED) newlyExplored = true
      fog[idx] = FOG_VISIBLE
    }
  }
  return { newlyExplored }
}

export function encodeExploredMaskB64(fog: Uint8Array): string {
  const bytes = new Uint8Array(FOG_BYTE_LENGTH)
  for (let i = 0; i < Math.min(fog.length, FOG_TILE_COUNT); i++) {
    if ((fog[i] ?? 0) > FOG_UNEXPLORED) bytes[i >> 3] = (bytes[i >> 3] ?? 0) | (1 << (i & 7))
  }
  let out = ''
  for (let i = 0; i < FOG_BYTE_LENGTH; i += 3) {
    const b0 = bytes[i] ?? 0, b1 = bytes[i + 1] ?? 0, b2 = bytes[i + 2] ?? 0
    out += B64[b0 >> 2]! + B64[((b0 & 3) << 4) | (b1 >> 4)]! + B64[((b1 & 15) << 2) | (b2 >> 6)]! + B64[b2 & 63]!
  }
  return out
}

export function decodeExploredMaskB64(b64: string): Uint8Array | null {
  if (b64.length !== FOG_B64_LENGTH) return null
  const bytes = new Uint8Array(FOG_BYTE_LENGTH)
  let o = 0
  for (let i = 0; i < b64.length; i += 4) {
    const v = [0, 1, 2, 3].map(k => {
      const code = b64.charCodeAt(i + k)
      return code < 128 ? (B64_IDX[code] ?? -1) : -1
    })
    if (v.some(n => n < 0)) return null
    bytes[o++] = (v[0]! << 2) | (v[1]! >> 4)
    bytes[o++] = ((v[1]! & 15) << 4) | (v[2]! >> 2)
    bytes[o++] = ((v[2]! & 3) << 6) | v[3]!
  }
  const fog = new Uint8Array(FOG_TILE_COUNT)
  for (let i = 0; i < FOG_TILE_COUNT; i++) {
    if (((bytes[i >> 3] ?? 0) >> (i & 7)) & 1) fog[i] = FOG_EXPLORED
  }
  return fog
}

export function restoreFogFromMask(b64: string | undefined, centerTx: number, centerTy: number): Uint8Array {
  const fog = (b64 && decodeExploredMaskB64(b64)) || createInitialFog(centerTx, centerTy)
  updateFogVisibility(fog, centerTx, centerTy)
  return fog
}

export function isNpcVisibleInFog(fog: Uint8Array, tx: number, ty: number): boolean {
  const x = Math.floor(tx), y = Math.floor(ty)
  return x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT && fog[tileIndex(x, y)] === FOG_VISIBLE
}

export function isZoneUnlocked(fog: Uint8Array, zoneId: ZoneId): boolean {
  const a = ZONE_BY_ID[zoneId].anchor
  return (fog[tileIndex(a.tx, a.ty)] ?? 0) > FOG_UNEXPLORED
}
