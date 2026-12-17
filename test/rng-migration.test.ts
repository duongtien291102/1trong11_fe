import assert from 'node:assert/strict'
import test from 'node:test'
import { migrateRngState, nextRNG, random } from '../src/entities/game-session/model/random.ts'

test('RNG migration equivalence: legacy actor.rng=12345 matches 10x random() calls', () => {
  const legacyActor = { rng: 12345 }
  let rngState = migrateRngState(12345)
  assert.deepEqual(rngState, { seed: 12345, counter: 0 })

  for (let i = 0; i < 10; i++) {
    const expected = random(legacyActor)
    const step = nextRNG(rngState)
    assert.equal(step.value, expected)
    assert.equal(step.nextState.seed, legacyActor.rng)
    assert.equal(step.nextState.counter, i + 1)
    rngState = step.nextState
  }
})

test('migrateRngState preserves legacyRng=0 (not falsy fallback)', () => {
  const state = migrateRngState(0)
  assert.deepEqual(state, { seed: 0, counter: 0 })
  const step = nextRNG(state)
  const legacy = { rng: 0 }
  assert.equal(step.value, random(legacy))
  assert.equal(step.nextState.seed, legacy.rng)
})

test('migrateRngState preserves max uint32 (4294967295)', () => {
  const max = 4294967295
  const state = migrateRngState(max)
  assert.deepEqual(state, { seed: max, counter: 0 })
  const step = nextRNG(state)
  const legacy = { rng: max }
  assert.equal(step.value, random(legacy))
  assert.equal(step.nextState.seed, legacy.rng)
})

test('nextRNG counter is audit-only and does not alter generated value or next seed', () => {
  const a = nextRNG({ seed: 12345, counter: 0 })
  const b = nextRNG({ seed: 12345, counter: 5 })
  assert.equal(a.value, b.value)
  assert.equal(a.nextState.seed, b.nextState.seed)
  assert.equal(a.nextState.counter, 1)
  assert.equal(b.nextState.counter, 6)
})
