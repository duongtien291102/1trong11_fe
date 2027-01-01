import { FOG_UNEXPLORED } from './fogOfWar.ts'
import { MAP_HEIGHT, MAP_WIDTH, inBounds, isTileBlocked, tileIndex, type TilePoint } from './mapVn.ts'

export const MAX_REPATHS_PER_GOAL = 3
export const REPATH_COOLDOWN_MS = 250
export const DRAG_REPATH_THROTTLE_MS = 120

const DIRS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
] as const

const octile = (ax: number, ay: number, bx: number, by: number) => {
  const dx = Math.abs(ax - bx), dy = Math.abs(ay - by)
  return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy)
}

function canStep(tx: number, ty: number, grid: Uint8Array, solitaryLocked: boolean, fog?: Uint8Array): boolean {
  if (!inBounds(tx, ty)) return false
  if (fog && fog[tileIndex(tx, ty)] === FOG_UNEXPLORED) return true
  return !isTileBlocked(grid, tx, ty, solitaryLocked)
}

/** 8-direction A* without corner-cutting; UNEXPLORED tiles count as walkable when `fog` is given. */
export function findPath(
  start: TilePoint,
  goal: TilePoint,
  grid: Uint8Array,
  options: { fog?: Uint8Array; solitaryLocked: boolean },
): TilePoint[] | null {
  const sx = Math.floor(start.tx), sy = Math.floor(start.ty)
  const gx = Math.floor(goal.tx), gy = Math.floor(goal.ty)
  if (!inBounds(sx, sy) || !inBounds(gx, gy)) return null
  if (sx === gx && sy === gy) return []
  if (!canStep(gx, gy, grid, options.solitaryLocked, options.fog)) return null

  const total = MAP_WIDTH * MAP_HEIGHT
  const gScore = new Float32Array(total).fill(Infinity)
  const fScore = new Float32Array(total).fill(Infinity)
  const cameFrom = new Int32Array(total).fill(-1)
  const closed = new Uint8Array(total)
  const inOpen = new Uint8Array(total)
  const startIdx = tileIndex(sx, sy), goalIdx = tileIndex(gx, gy)
  const open = [startIdx]
  gScore[startIdx] = 0
  fScore[startIdx] = octile(sx, sy, gx, gy)
  inOpen[startIdx] = 1

  while (open.length > 0) {
    let bestPos = 0, bestIdx = open[0]!, bestF = fScore[bestIdx] ?? Infinity
    for (let i = 1; i < open.length; i++) {
      const idx = open[i]!, f = fScore[idx] ?? Infinity
      if (f < bestF) { bestF = f; bestIdx = idx; bestPos = i }
    }
    if (bestIdx === goalIdx) {
      const path: TilePoint[] = []
      for (let curr = goalIdx; curr !== -1 && curr !== startIdx; curr = cameFrom[curr] ?? -1) {
        path.push({ tx: curr % MAP_WIDTH, ty: Math.floor(curr / MAP_WIDTH) })
      }
      return path.reverse()
    }
    open.splice(bestPos, 1)
    inOpen[bestIdx] = 0
    closed[bestIdx] = 1
    const cx = bestIdx % MAP_WIDTH, cy = Math.floor(bestIdx / MAP_WIDTH)

    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx, ny = cy + dy
      if (!canStep(nx, ny, grid, options.solitaryLocked, options.fog)) continue
      if (dx !== 0 && dy !== 0 && (!canStep(cx + dx, cy, grid, options.solitaryLocked, options.fog) || !canStep(cx, cy + dy, grid, options.solitaryLocked, options.fog))) continue
      const nIdx = tileIndex(nx, ny)
      if (closed[nIdx]) continue
      const g = (gScore[bestIdx] ?? Infinity) + cost
      if (g < (gScore[nIdx] ?? Infinity)) {
        cameFrom[nIdx] = bestIdx
        gScore[nIdx] = g
        fScore[nIdx] = g + octile(nx, ny, gx, gy)
        if (!inOpen[nIdx]) { open.push(nIdx); inOpen[nIdx] = 1 }
      }
    }
  }
  return null
}

export function findNearestWalkableTile(
  target: TilePoint,
  from: TilePoint,
  grid: Uint8Array,
  solitaryLocked: boolean,
  fog?: Uint8Array,
  maxRadius = 2,
): TilePoint | null {
  const tx0 = Math.floor(target.tx), ty0 = Math.floor(target.ty)
  for (let r = 1; r <= maxRadius; r++) {
    let best: TilePoint | null = null, bestDist = Infinity
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue
        const nx = tx0 + dx, ny = ty0 + dy
        if (!canStep(nx, ny, grid, solitaryLocked, fog)) continue
        const d = Math.hypot(nx - from.tx, ny - from.ty)
        if (d < bestDist) { bestDist = d; best = { tx: nx, ty: ny } }
      }
    }
    if (best) return best
  }
  return null
}
