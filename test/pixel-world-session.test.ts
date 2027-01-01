import assert from 'node:assert/strict'
import test from 'node:test'
import { createGameSession } from '../src/entities/game-session/model/session.ts'
import { defaultMeta, spawn } from '../src/entities/game-session/model/spawn.ts'

function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() { return map.size },
    clear() { map.clear() },
    getItem(key: string) { return map.get(key) ?? null },
    key(index: number) { return Array.from(map.keys())[index] ?? null },
    removeItem(key: string) { map.delete(key) },
    setItem(key: string, value: string) { map.set(key, value) },
  }
}

test('spawn with forceCountry always produces VN without modifying meta.unlockedCountries', () => {
  const meta = defaultMeta()
  assert.deepEqual(meta.unlockedCountries, [])
  for (let i = 0; i < 10; i++) {
    const run = spawn(`seed-vn-${i}`, meta, 'VN', 'Minh', { forceCountry: true })
    assert.equal(run.player.countryId, 'VN')
    assert.deepEqual(meta.unlockedCountries, [])
    assert.deepEqual(run.meta.unlockedCountries, [])
  }
})

test('stepMonth advances 1 month while paused and blocks on pending/reflection/ending', () => {
  const session = createGameSession(memoryStorage())
  session.getState().start('An', 'VN', 'seed-step-month', { forceCountry: true })
  assert.equal(session.getState().status, 'paused')
  assert.equal(session.getState().month, 0)

  session.getState().stepMonth('HARD_LABOR')
  assert.equal(session.getState().month, 1)
  assert.equal(session.getState().status, 'paused')
  assert.equal(session.getState().run?.currentStance, 'HARD_LABOR')

  // Block when pendingReflection is set
  session.setState(s => ({ ...s, run: { ...s.run!, pendingReflection: 'INTAKE' } }))
  session.getState().stepMonth('LAY_LOW')
  assert.equal(session.getState().month, 1)

  // Block when pending event is set
  session.setState(s => ({ ...s, run: { ...s.run!, pendingReflection: null, pending: 'EVT_CELL_VN_01' } }))
  session.getState().stepMonth('SOCIALIZE')
  assert.equal(session.getState().month, 1)

  // Solitary preserves existing stance when stepMonth is called
  session.setState(s => ({
    ...s,
    run: {
      ...s.run!,
      pending: null,
      currentStance: 'LAY_LOW',
      player: { ...s.run!.player, flags: { ...s.run!.player.flags, solitaryMonths: 2 } },
    },
  }))
  session.getState().stepMonth('HARD_LABOR')
  assert.equal(session.getState().month, 2)
  assert.equal(session.getState().run?.currentStance, 'LAY_LOW')

  // Block when ending is set
  session.setState(s => ({ ...s, run: { ...s.run!, ending: 'DECEASED' } }))
  session.getState().stepMonth('TRAIN_STUDY')
  assert.equal(session.getState().month, 2)
})

test('clockOwner=pixel2d prevents dismissOutcome, submitReflection, and choose from resuming classic clock', () => {
  const storage = memoryStorage()
  const session = createGameSession(storage)
  session.getState().start('Bình', 'VN', 'seed-clock-owner', { forceCountry: true })
  session.getState().setClockOwner('pixel2d')
  assert.equal(session.getState().clockOwner, 'pixel2d')

  // play() then switching to pixel2d forces pause
  session.getState().setClockOwner('classic')
  session.getState().play()
  assert.equal(session.getState().status, 'running')
  session.getState().setClockOwner('pixel2d')
  assert.equal(session.getState().status, 'paused')

  // advanceMonth is a no-op under pixel2d
  session.getState().advanceMonth()
  assert.equal(session.getState().month, 0)

  // submitReflection keeps status paused
  session.getState().openReflection('INTAKE')
  session.getState().submitReflection('Bắt đầu')
  assert.equal(session.getState().status, 'paused')

  // choose (with fastEvents=true) keeps status paused
  session.getState().setFastEvents(true)
  session.setState(s => ({ ...s, run: { ...s.run!, pending: 'EVT_CELL_VN_01' } }))
  session.getState().choose('EVT_CELL_VN_01', 0, session.getState().month)
  assert.equal(session.getState().status, 'paused')

  // choose (with lastOutcome) + dismissOutcome keeps status paused
  session.getState().setFastEvents(false)
  session.setState(s => ({ ...s, run: { ...s.run!, pending: 'EVT_CELL_VN_02' } }))
  session.getState().choose('EVT_CELL_VN_02', 0, session.getState().month)
  assert.ok(session.getState().lastOutcome)
  session.getState().dismissOutcome()
  assert.equal(session.getState().lastOutcome, null)
  assert.equal(session.getState().status, 'paused')
})
