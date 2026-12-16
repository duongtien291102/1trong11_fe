export function seedValue(seed: string) {
  let hash = 2166136261
  for (const letter of seed) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619)
  return hash >>> 0
}
export function random(state: {rng: number}) {
  state.rng = (Math.imul(state.rng, 1664525) + 1013904223) >>> 0
  return state.rng / 4294967296
}
export function weighted<T>(items: readonly T[], weight: (item: T) => number, state: {rng:number}): T {
  if (!items.length) throw new RangeError('Empty weighted pool')
  let point = random(state) * items.reduce((sum, item) => sum + weight(item), 0)
  for (const item of items) {
    point -= weight(item)
    if (point < 0) return item
  }
  return items[items.length - 1]!
}
