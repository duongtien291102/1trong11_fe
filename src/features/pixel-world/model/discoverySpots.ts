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
}

interface RawFact { id: string; countryId: string; text: string }
interface RawMicro { id: string; text: string }

const VN_FACTS = (factsRaw as RawFact[]).filter(f => f.countryId === 'VN' && f.text)
const MICRO_TEXTS = (microRaw as RawMicro[]).filter(m => m.text)

const NORMAL_POOL: readonly { tx: number; ty: number; zone: ZoneId }[] = [
  { tx: 10, ty: 14, zone: 'CELL_BLOCK' },
  { tx: 9, ty: 22, zone: 'CELL_BLOCK' },
  { tx: 28, ty: 15, zone: 'COURTYARD' },
  { tx: 18, ty: 14, zone: 'COURTYARD' },
  { tx: 36, ty: 15, zone: 'WORKSHOP' },
  { tx: 40, ty: 22, zone: 'WORKSHOP' },
  { tx: 35, ty: 5, zone: 'LIBRARY' },
  { tx: 28, ty: 29, zone: 'CANTEEN' },
  { tx: 5, ty: 8, zone: 'WARD_NORTH' },
  { tx: 25, ty: 8, zone: 'VISITATION' },
  { tx: 35, ty: 31, zone: 'INFIRMARY_ALLEY' },
  { tx: 43, ty: 29, zone: 'INFIRMARY_ALLEY' },
]

// Exact verified safe tiles in SOLITARY avoiding bed (4..5,31), spawn (8,29), event stand (14,29), door (16,29..30).
export const SOLITARY_SPOT_POOL: readonly { tx: number; ty: number; zone: ZoneId }[] = [
  { tx: 6, ty: 27, zone: 'SOLITARY' },
  { tx: 11, ty: 31, zone: 'SOLITARY' },
  { tx: 13, ty: 27, zone: 'SOLITARY' },
]

export function generateDiscoverySpots(seed: string, month: number, inSolitary: boolean): DiscoverySpot[] {
  const rng = mulberry32(fnv1a32(`${seed}:spots:${month}:${inSolitary ? 'sol' : 'open'}`))
  const pool = [...(inSolitary ? SOLITARY_SPOT_POOL : NORMAL_POOL)]
  const count = rng() < 0.5 ? 1 : 2
  const spots: DiscoverySpot[] = []

  for (let i = 0; i < count && pool.length > 0; i++) {
    const idx = Math.floor(rng() * pool.length)
    const loc = pool.splice(idx, 1)[0]!
    const useFact = MICRO_TEXTS.length === 0 || rng() < 0.45
    if (useFact && VN_FACTS.length > 0) {
      const fact = VN_FACTS[Math.floor(rng() * VN_FACTS.length)]!
      spots.push({
        id: `m${month}_${loc.tx}_${loc.ty}`,
        tx: loc.tx, ty: loc.ty, zone: loc.zone,
        title: 'Tư liệu thực tế (VN)',
        text: fact.text,
        source: 'fact',
      })
    } else if (MICRO_TEXTS.length > 0) {
      // Read text only; ignore effects so exploration never shifts simulation balance.
      const micro = MICRO_TEXTS[Math.floor(rng() * MICRO_TEXTS.length)]!
      spots.push({
        id: `m${month}_${loc.tx}_${loc.ty}`,
        tx: loc.tx, ty: loc.ty, zone: loc.zone,
        title: 'Tin đồn trong trại',
        text: micro.text,
        source: 'micro',
      })
    }
  }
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
