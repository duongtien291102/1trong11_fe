import { isTileBlocked } from './mapVn.ts'

function boxBlocked(cx: number, cy: number, r: number, grid: Uint8Array, solitaryLocked: boolean): boolean {
  for (let ty = Math.floor(cy - r); ty <= Math.floor(cy + r); ty++) {
    for (let tx = Math.floor(cx - r); tx <= Math.floor(cx + r); tx++) {
      if (isTileBlocked(grid, tx, ty, solitaryLocked)) return true
    }
  }
  return false
}

export function moveWithCollision(
  x: number,
  y: number,
  dx: number,
  dy: number,
  grid: Uint8Array,
  solitaryLocked: boolean,
  radius = 0.28,
) {
  const collidedX = dx !== 0 && boxBlocked(x + dx, y, radius, grid, solitaryLocked)
  const nextX = collidedX ? x : x + dx
  const collidedY = dy !== 0 && boxBlocked(nextX, y + dy, radius, grid, solitaryLocked)
  const nextY = collidedY ? y : y + dy
  return { x: nextX, y: nextY, collidedX, collidedY }
}
