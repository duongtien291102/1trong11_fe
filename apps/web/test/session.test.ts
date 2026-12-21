import assert from 'node:assert/strict'
import test from 'node:test'
import { createGameSession, speeds } from '../src/entities/game-session/model/session.ts'
import type { MpRoomStateResponse } from '../src/entities/game-session/api/multiplayerApi.ts'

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

test('MP-10 resumes the surviving player at the saved month, including after reload', () => {
  const storage = memoryStorage()
  const session = createGameSession(storage)
  session.getState().start('Old', undefined, 'old')
  const original = session.getState().run!.player
  const solo = {
    currentMonth: 4, currentStance: 'LAY_LOW', rngState: { seed: 123, counter: 5 },
    player: { ...original, id: 'a', served: 4, consequenceTags: [], sentenceRemaining: 10 },
    eventLog: [], pendingEffects: [],
  }
  const state = { soloState: solo, room: { id: 'room', status: 'finished', initialStats: original.stats,
    sentenceTotal: original.sentenceTotal, familySupport: 1 }, myPrivate: { id: 'a' } } as unknown as MpRoomStateResponse
  session.getState().continueFromRoom(state)
  const resumed = createGameSession(storage)
  assert.equal(resumed.getState().month, 4)
  assert.deepEqual(resumed.getState().run!.player.rngState, solo.rngState)
  assert.equal(resumed.getState().run!.player.sentenceRemaining, 10)
  resumed.getState().play()
  resumed.getState().advanceMonth()
  resumed.getState().continueFromRoom(state)
  assert.equal(resumed.getState().month, 5)
})

test('ready and paused sessions ignore ticks, resuming preserves the month', () => {
  const session = createGameSession()
  const { start, advanceMonth, play, pause } = session.getState()
  advanceMonth()
  assert.equal(session.getState().month, 0)

  start('An', undefined, 'seed-session-1')
  assert.equal(session.getState().month, 0)
  assert.equal(session.getState().status, 'paused')

  advanceMonth()
  assert.equal(session.getState().month, 0)

  play()
  assert.equal(session.getState().status, 'running')
  advanceMonth()
  assert.equal(session.getState().month, 1)

  pause()
  assert.equal(session.getState().status, 'paused')
  advanceMonth()
  assert.equal(session.getState().month, 1)

  play()
  if (session.getState().run?.pending) {
    const r = session.getState().run!
    session.getState().choose(r.pending!, 0, r.currentMonth)
    session.getState().readOpeningChoice()
    session.getState().play()
  }
  advanceMonth()
  assert.equal(session.getState().month, 2)
})

test('each tick advances exactly one month at every playback speed', () => {
  for (const speed of speeds) {
    const session = createGameSession()
    session.getState().start('Bình', undefined, 'seed-speed-' + speed)
    session.getState().setSpeed(speed)
    session.getState().play()
    for (let tick = 0; tick < 6; tick++) {
      const r = session.getState().run!
      if (r.pending) {
        session.getState().choose(r.pending, 0, r.currentMonth)
      }
      if (session.getState().run?.openingChoice?.unread) session.getState().readOpeningChoice()
      if (session.getState().run?.pendingReflection) {
        session.getState().submitReflection('')
      }
      if (session.getState().status === 'paused') {
        session.getState().play()
      }
      session.getState().advanceMonth()
    }
    assert.equal(session.getState().month, 6)
  }
})

test('mid-event save and reload applies choice effects only once', () => {
  const storage = memoryStorage()
  const s1 = createGameSession(storage)
  s1.getState().start('Chi', undefined, 'seed-mid-event')
  s1.getState().play()

  // Advance until an event is pending
  for (let i = 0; i < 24 && !s1.getState().run?.pending; i++) {
    if (s1.getState().status === 'paused') s1.getState().play()
    s1.getState().advanceMonth()
  }
  const pendingBefore = s1.getState().run?.pending
  const monthBefore = s1.getState().month
  assert.ok(pendingBefore, 'Expected a pending event within 24 months')

  // Reload from storage into a fresh session
  const s2 = createGameSession(storage)
  assert.equal(s2.getState().run?.pending, pendingBefore)
  assert.equal(s2.getState().month, monthBefore)
  assert.equal(s2.getState().status, 'paused')

  const logsBefore = s2.getState().run!.eventLog.length
  s2.getState().choose(pendingBefore!, 0, monthBefore)
  assert.equal(s2.getState().run?.pending, null)
  assert.equal(s2.getState().run!.eventLog.length, logsBefore + 1)

  // Attempting to choose again for the same event/month is a no-op
  s2.getState().choose(pendingBefore!, 0, monthBefore)
  assert.equal(s2.getState().run!.eventLog.length, logsBefore + 1)
})

test('stance, canteen buy, facts toggle, note, and nextRun guard', () => {
  const session = createGameSession()
  session.getState().start('Dũng', undefined, 'seed-controls')
  session.getState().setStance('HARD_LABOR')
  assert.equal(session.getState().run?.currentStance, 'HARD_LABOR')

  session.getState().setFacts(false)
  assert.equal(session.getState().run?.settings.showRealWorldFacts, false)

  session.getState().note('  Ghi chú thử nghiệm  ')
  assert.equal(session.getState().run?.eventLog.at(-1)?.text, 'Ghi chú thử nghiệm')

  // nextRun should be ignored while run has no ending
  session.getState().nextRun()
  assert.ok(session.getState().run)
})

test('playback resumes after acknowledging the first event outcome', () => {
  const session = createGameSession()
  session.getState().start('Hải', undefined, 'seed-auto-resume')
  session.getState().play()
  for (let i = 0; i < 12 && !session.getState().run?.pending; i++) {
    session.getState().advanceMonth()
  }
  const pending = session.getState().run?.pending
  assert.ok(pending)
  assert.equal(session.getState().status, 'paused')

  session.getState().choose(pending!, 0, session.getState().month)
  assert.equal(session.getState().run?.pending, null)
  assert.equal(session.getState().status, 'paused')
  session.getState().readOpeningChoice()
  assert.equal(session.getState().status, 'running')
})

test('milestone reflections log optional notes, resume on submit/skip, and finalReflection caps at 160 chars', () => {
  const session = createGameSession()
  session.getState().start('Khánh', undefined, 'seed-reflect-1')
  const logsInitial = session.getState().run!.eventLog.length

  session.getState().openReflection('INTAKE')
  assert.equal(session.getState().run?.pendingReflection, 'INTAKE')
  assert.equal(session.getState().status, 'paused')

  session.getState().submitReflection('  Hơi lo lắng nhưng cố giữ bình tĩnh.  ')
  assert.equal(session.getState().run?.pendingReflection, null)
  assert.deepEqual(session.getState().run?.completedReflections, ['INTAKE'])
  assert.equal(session.getState().run!.eventLog.length, logsInitial + 1)
  assert.equal(session.getState().run!.eventLog.at(-1)?.title, 'Cảm nhận nhập trại')
  assert.equal(session.getState().run!.eventLog.at(-1)?.text, 'Hơi lo lắng nhưng cố giữ bình tĩnh.')
  assert.equal(session.getState().status, 'running')

  // Skipping MONTH_3 does not add an empty log entry and still resumes
  session.getState().openReflection('MONTH_3')
  assert.equal(session.getState().status, 'paused')
  session.getState().submitReflection('   ')
  assert.equal(session.getState().run?.pendingReflection, null)
  assert.deepEqual(session.getState().run?.completedReflections, ['INTAKE', 'MONTH_3'])
  assert.equal(session.getState().run!.eventLog.length, logsInitial + 1)
  assert.equal(session.getState().status, 'running')

  // setFinalReflection only applies after ending and caps at 160 chars
  session.getState().setFinalReflection('Ignored before ending')
  assert.equal(session.getState().run?.finalReflection, undefined)
  session.setState(s => ({ ...s, run: { ...s.run!, ending: 'REHABILITATED' } }))
  session.getState().setFinalReflection('a'.repeat(200))
  assert.equal(session.getState().run?.finalReflection?.length, 160)
})

test('microEventLog stays uncapped locally during play and clears when run ends', () => {
  const session = createGameSession()
  session.getState().start('Linh', undefined, 'seed-micro-cap')
  session.setState(s => ({
    ...s,
    status: 'running',
    run: {
      ...s.run!,
      pauseReason: '',
      microEventLog: Array.from({ length: 130 }, (_, i) => ({ month: i, title: 'Cũ', text: `Item ${i}` })),
    },
  }))

  session.getState().advanceMonth()
  assert.ok(session.getState().run!.microEventLog.length >= 130)

  session.setState(s => ({
    ...s,
    status: 'running',
    run: {
      ...s.run!,
      pending: null,
      pauseReason: '',
      player: { ...s.run!.player, stats: { ...s.run!.player.stats, health: 1 } },
    },
  }))
  session.getState().setStance('HARD_LABOR')
  session.getState().advanceMonth()
  assert.equal(session.getState().run?.ending, 'DECEASED')
  assert.equal(session.getState().run?.microEventLog.length, 0)
})


test('month one stance and first choice survive reload, and month three recalls the same decision', () => {
  const storage = memoryStorage()
  let session = createGameSession(storage)
  session.getState().start('An', undefined, 'opening-choice')
  session.getState().setStance('TRAIN_STUDY')
  session = createGameSession(storage)
  assert.equal(session.getState().run!.currentStance, 'TRAIN_STUDY')
  session.getState().play()
  session.getState().advanceMonth()
  const first = session.getState().run!
  assert.ok(first.pending)
  const stats = { ...first.player.stats }
  session.getState().choose(first.pending, 0, 1)
  const memory = session.getState().run!.openingChoice!
  assert.ok(memory.choice && memory.outcome && memory.unread)
  for (const k of Object.keys(stats) as Array<keyof typeof stats>) {
    assert.equal(memory.delta[k], session.getState().run!.player.stats[k] - stats[k])
  }
  session = createGameSession(storage)
  session.getState().play()
  session.getState().advanceMonth()
  assert.equal(session.getState().month, 1)
  assert.deepEqual(session.getState().run!.openingChoice, memory)
  session.getState().readOpeningChoice()
  for (const month of [2,3]) {
    session.getState().play()
    session.getState().advanceMonth()
    const r = session.getState().run!
    if (r.pending) session.getState().choose(r.pending, 0, month)
  }
  assert.equal(session.getState().run!.pendingReflection, 'MONTH_3')
  assert.equal(session.getState().run!.openingChoice!.choice, memory.choice)
})
