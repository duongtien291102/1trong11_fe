import factsRaw from '../../../entities/game-session/data/facts.json' with { type: 'json' }
import microRaw from '../../../entities/game-session/data/micro_events.json' with { type: 'json' }
import { fnv1a32, mulberry32 } from './atmosphere.ts'
import type { ZoneId } from './mapVn.ts'

export interface DiscoverySpot {
  id: string
  tx: number
  ty: number
  zone: ZoneId
  title: string
  text: string
  source: 'fact' | 'micro'
  isHidden?: boolean
}

interface RawFact { id: string; countryId: string; text: string }
interface RawMicro { id: string; text: string }

const VN_FACTS = (factsRaw as RawFact[]).filter(f => f.countryId === 'VN' && f.text)
const MICRO_TEXTS = (microRaw as RawMicro[]).filter(m => m.text)

export const NORMAL_SPOT_POOL: readonly { tx: number; ty: number; zone: ZoneId }[] = [
  { tx: 10, ty: 18, zone: 'CELL_BLOCK' },
  { tx: 11, ty: 25, zone: 'CELL_BLOCK' },
  { tx: 36, ty: 18, zone: 'COURTYARD' },
  { tx: 20, ty: 24, zone: 'COURTYARD' },
  { tx: 47, ty: 18, zone: 'WORKSHOP' },
  { tx: 50, ty: 25, zone: 'WORKSHOP' },
  { tx: 48, ty: 6, zone: 'LIBRARY' },
  { tx: 35, ty: 35, zone: 'CANTEEN' },
  { tx: 7, ty: 9, zone: 'WARD_NORTH' },
  { tx: 31, ty: 9, zone: 'VISITATION' },
  { tx: 45, ty: 37, zone: 'INFIRMARY_ALLEY' },
  { tx: 53, ty: 35, zone: 'INFIRMARY_ALLEY' },
]

/** Hidden spots tucked in outer perimeter alleys behind the buildings. */
export const HIDDEN_PERIMETER_POOL: readonly { tx: number; ty: number; zone: ZoneId }[] = [
  { tx: 9, ty: 2, zone: 'COURTYARD' },
  { tx: 29, ty: 2, zone: 'COURTYARD' },
  { tx: 50, ty: 2, zone: 'COURTYARD' },
  { tx: 2, ty: 14, zone: 'COURTYARD' },
  { tx: 2, ty: 29, zone: 'COURTYARD' },
  { tx: 57, ty: 14, zone: 'COURTYARD' },
  { tx: 57, ty: 29, zone: 'COURTYARD' },
  { tx: 9, ty: 41, zone: 'COURTYARD' },
  { tx: 29, ty: 41, zone: 'COURTYARD' },
  { tx: 50, ty: 41, zone: 'COURTYARD' },
]

// Exact verified safe tiles in SOLITARY avoiding bed (6..7,37), spawn (10,35), event stand (10,33), door (10..11,32).
export const SOLITARY_SPOT_POOL: readonly { tx: number; ty: number; zone: ZoneId }[] = [
  { tx: 6, ty: 34, zone: 'SOLITARY' },
  { tx: 14, ty: 34, zone: 'SOLITARY' },
  { tx: 14, ty: 37, zone: 'SOLITARY' },
]

function pickSpotContent(rng: () => number, month: number, loc: { tx: number; ty: number; zone: ZoneId }, isHidden: boolean): DiscoverySpot {
  const useFact = MICRO_TEXTS.length === 0 || rng() < 0.45
  if (useFact && VN_FACTS.length > 0) {
    const fact = VN_FACTS[Math.floor(rng() * VN_FACTS.length)]!
    return {
      id: `m${month}_${loc.tx}_${loc.ty}`,
      tx: loc.tx, ty: loc.ty, zone: loc.zone,
      title: isHidden ? 'Vật phẩm ẩn · Tư liệu (VN)' : 'Tư liệu thực tế (VN)',
      text: fact.text,
      source: 'fact',
      ...(isHidden ? { isHidden: true } : {}),
    }
  }
  const micro = MICRO_TEXTS[Math.floor(rng() * MICRO_TEXTS.length)]!
  return {
    id: `m${month}_${loc.tx}_${loc.ty}`,
    tx: loc.tx, ty: loc.ty, zone: loc.zone,
    title: isHidden ? 'Vật phẩm ẩn sau tường' : 'Tin đồn trong trại',
    text: micro.text,
    source: 'micro',
    ...(isHidden ? { isHidden: true } : {}),
  }
}

export function generateDiscoverySpots(seed: string, month: number, inSolitary: boolean): DiscoverySpot[] {
  const rng = mulberry32(fnv1a32(`${seed}:spots:${month}:${inSolitary ? 'sol' : 'open'}`))
  const spots: DiscoverySpot[] = []
  if (inSolitary) {
    const pool = [...SOLITARY_SPOT_POOL]
    const count = rng() < 0.5 ? 1 : 2
    for (let i = 0; i < count && pool.length > 0; i++) {
      const loc = pool.splice(Math.floor(rng() * pool.length), 1)[0]!
      spots.push(pickSpotContent(rng, month, loc, false))
    }
    return spots
  }
  // Guarantee at least 1 hidden spot in the outer perimeter alleys behind the buildings.
  const hiddenPool = [...HIDDEN_PERIMETER_POOL]
  const hiddenCount = rng() < 0.45 ? 1 : 2
  for (let i = 0; i < hiddenCount && hiddenPool.length > 0; i++) {
    const loc = hiddenPool.splice(Math.floor(rng() * hiddenPool.length), 1)[0]!
    spots.push(pickSpotContent(rng, month, loc, true))
  }
  const normalPool = [...NORMAL_SPOT_POOL]
  const normalLoc = normalPool[Math.floor(rng() * normalPool.length)]!
  spots.push(pickSpotContent(rng, month, normalLoc, false))
  return spots
}

export function findDiscoverySpotAt(
  spots: readonly DiscoverySpot[],
  collectedIds: ReadonlySet<string>,
  tx: number,
  ty: number,
): DiscoverySpot | null {
  const x = Math.floor(tx), y = Math.floor(ty)
  return spots.find(s => !collectedIds.has(s.id) && s.tx === x && s.ty === y) ?? null
}

export function findNearbyDiscoverySpot(
  spots: readonly DiscoverySpot[],
  collectedIds: ReadonlySet<string>,
  px: number,
  py: number,
  maxDist: number,
): DiscoverySpot | null {
  let best: DiscoverySpot | null = null, bestDist = maxDist
  for (const s of spots) {
    if (collectedIds.has(s.id)) continue
    const d = Math.hypot(s.tx + 0.5 - px, s.ty + 0.5 - py)
    if (d <= bestDist) { bestDist = d; best = s }
  }
  return best
}
