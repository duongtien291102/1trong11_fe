import type { RNGState } from './types.ts'

export function seedValue(seed: string) {
  let hash = 2166136261
  for (const letter of seed) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619)
  return hash >>> 0
}
export function lcg32(seed: number): number {
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0
}
export function migrateRngState(legacyRng: number): RNGState {
  return { seed: legacyRng >>> 0, counter: 0 }
}
export function nextRNG(state: RNGState): { value: number; nextState: RNGState } {
  const newSeed = lcg32(state.seed)
  return {
    value: newSeed / 4294967296,
    nextState: { seed: newSeed, counter: state.counter + 1 },
  }
}
export function rollChance(state: RNGState, chance: number): { hit: boolean; nextState: RNGState } {
  const { value, nextState } = nextRNG(state)
  return { hit: value < chance, nextState }
}
export function weightedRandom<T>(
  state: RNGState,
  items: readonly { item: T; weight: number }[],
): { selected: T; nextState: RNGState } {
  if (!items.length) throw new RangeError('Empty weighted pool')
  const { value, nextState } = nextRNG(state)
  const total = items.reduce((sum, entry) => sum + entry.weight, 0)
  let point = value * total
  for (const entry of items) {
    point -= entry.weight
    if (point < 0) return { selected: entry.item, nextState }
  }
  return { selected: items[items.length - 1]!.item, nextState }
}
export function random(state: {rng: number}) {
  state.rng = lcg32(state.rng)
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
