import assert from 'node:assert/strict'
import test from 'node:test'
import { MultiplayerApiError, type MpRoomStateResponse } from '../src/entities/game-session/api/multiplayerApi.ts'
import { loadCurrentMpRoomId, loadPlayerToken, saveCurrentMpRoomId, savePlayerToken } from '../src/entities/game-session/model/playerTokenStorage.ts'
import {
  formatPlayerStanceLabel,
  formatTurnWait,
  getPresenceDisplay,
  getSharedStanceBonusDisplay,
  getSpeedLastUpdatedBy,
  getTurnReadiness,
  recoverMpLobbySession,
  startLobbyPoller,
} from '../src/entities/game-session/model/mpLobbyLogic.ts'

for (const [author, expected] of [[null, null], ['a', 'Bạn vừa đổi'], ['b', 'Lan vừa đổi']] as const) {
  test(`MP-7 speed attribution for ${author}`, () => {
    assert.equal(getSpeedLastUpdatedBy({ sharedSpeedUpdatedBy: author }, [{ id: 'b', name: 'Lan' }], 'a'), expected)
  })
}

test('MP-8 only current prisoners count towards turn readiness', () => {
  assert.deepEqual(getTurnReadiness([
    { name: 'An', status: 'in_prison', committedStance: 'LAY_LOW' },
    { name: 'Lan', status: 'in_prison', committedStance: null },
    { name: 'Minh', status: 'released', committedStance: null },
  ]), { ready: 1, total: 2, waiting: ['Lan'] })
})

test('MP-8 waiting list clears when all remaining prisoners commit', () => {
  assert.deepEqual(getTurnReadiness([{ name: 'Lan', status: 'in_prison', committedStance: 'SOCIALIZE' }]),
    { ready: 1, total: 1, waiting: [] })
  assert.deepEqual(getTurnReadiness([]), { ready: 0, total: 0, waiting: [] })
})

function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear() {
      map.clear()
    },
    getItem(key: string) {
      return map.get(key) ?? null
    },
    key(index: number) {
      return [...map.keys()][index] ?? null
    },
    removeItem(key: string) {
      map.delete(key)
    },
    setItem(key: string, value: string) {
      map.set(key, value)
    },
  }
}

function makeRoomState(status: 'lobby' | 'playing'): MpRoomStateResponse {
  return {
    mpVersion: '2.5-mp-alpha',
    room: {
      id: 'room-1',
      roomCode: 'SMKAC4Q8',
      seed: 'VN-2026-01',
      countryId: 'VN',
      crimeId: 'FRAUD',
      sentenceTotal: 72,
      initialStats: { health: 75, sanity: 70, rehab: 55, respect: 20, funds: 400 },
      familySupport: 2,
      hostPlayerId: 'p-1',
      currentMonth: 0,
      status,
      maxPlayers: 3,
      sharedSpeed: 1,
      sharedSpeedUpdatedBy: null,
      sharedSpeedUpdatedAt: null,
      currentTurnStartedAt: null,
      createdAt: '2026-12-17T08:00:00.000Z',
      startedAt: null,
      finishedAt: null,
    },
    players: [],
    myPrivate: {
      id: 'p-1',
      name: 'Minh',
      currentMonth: 0,
      status: 'in_prison',
      health: 'khỏe',
      respect: 20,
      gangTier: 0,
      solitaryMonths: 0,
      intendedStance: null,
      committedStance: null,
      lastSeenAt: '2026-12-17T08:00:00.000Z',
      presenceStatus: 'active',
      stats: { health: 75, sanity: 70, rehab: 55, respect: 20, funds: 400 },
      isSnitch: false,
      isWrongful: false,
      consequenceTags: [],
      pendingEffects: [],
    },
    recentChats: [],
  }
}

test('recoverMpLobbySession returns none when localStorage has no room/token', async () => {
  const storage = createMemoryStorage()
  const res = await recoverMpLobbySession({ storage })
  assert.deepEqual(res, { kind: 'none' })
})

test('recoverMpLobbySession restores room state when token + roomId exist', async () => {
  const storage = createMemoryStorage()
  saveCurrentMpRoomId('room-1', storage)
  savePlayerToken('room-1', 'tok-1', storage)

  const res = await recoverMpLobbySession({
    storage,
    fetchRoom: async () => makeRoomState('lobby'),
  })
  assert.equal(res.kind, 'recovered')
  if (res.kind === 'recovered') {
    assert.equal(res.state.room.roomCode, 'SMKAC4Q8')
    assert.equal(res.token, 'tok-1')
  }
})

test('recoverMpLobbySession clears token & roomId when API returns 401 or 404', async () => {
  const storage = createMemoryStorage()
  saveCurrentMpRoomId('room-1', storage)
  savePlayerToken('room-1', 'bad-tok', storage)

  const res = await recoverMpLobbySession({
    storage,
    fetchRoom: async () => {
      throw new MultiplayerApiError(401, 'UNAUTHORIZED', 'Invalid token')
    },
  })
  assert.equal(res.kind, 'cleared')
  assert.equal(loadCurrentMpRoomId(storage), null)
  assert.equal(loadPlayerToken('room-1', storage), null)
})

test('startLobbyPoller clears timeout on unmount/stop without leaking', () => {
  let scheduledFn: (() => void) | null = null
  let clearedId: number | null = null

  const stop = startLobbyPoller(
    'room-1',
    'tok-1',
    {
      onState: () => {},
      onPlaying: () => {},
      onUnauthorized: () => {},
      onRoomDeleted: () => {},
      onReconnecting: () => {},
    },
    {
      setTimer: fn => {
        scheduledFn = fn
        return 42
      },
      clearTimer: id => {
        clearedId = id
      },
    },
  )

  assert.ok(scheduledFn)
  stop()
  assert.equal(clearedId, 42)
})

test('startLobbyPoller stops polling immediately when room.status becomes playing', async () => {
  const queue: Array<() => void> = []
  let playingCount = 0

  startLobbyPoller(
    'room-1',
    'tok-1',
    {
      onState: () => {},
      onPlaying: () => {
        playingCount += 1
      },
      onUnauthorized: () => {},
      onRoomDeleted: () => {},
      onReconnecting: () => {},
    },
    {
      fetchRoom: async () => makeRoomState('playing'),
      setTimer: fn => {
        queue.push(fn)
        return queue.length
      },
      clearTimer: () => {},
    },
  )

  assert.equal(queue.length, 1)
  queue[0]!()
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(playingCount, 1)
  assert.equal(queue.length, 1) // no next timer scheduled
})

test('startLobbyPoller stops & clears token on 401 UNAUTHORIZED', async () => {
  const storage = createMemoryStorage()
  saveCurrentMpRoomId('room-1', storage)
  savePlayerToken('room-1', 'tok-1', storage)

  const queue: Array<() => void> = []
  let unauthMsg = ''

  startLobbyPoller(
    'room-1',
    'tok-1',
    {
      onState: () => {},
      onPlaying: () => {},
      onUnauthorized: msg => {
        unauthMsg = msg
      },
      onRoomDeleted: () => {},
      onReconnecting: () => {},
    },
    {
      storage,
      fetchRoom: async () => {
        throw new MultiplayerApiError(401, 'UNAUTHORIZED', 'Expired')
      },
      setTimer: fn => {
        queue.push(fn)
        return queue.length
      },
      clearTimer: () => {},
    },
  )

  queue[0]!()
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.ok(unauthMsg.length > 0)
  assert.equal(loadPlayerToken('room-1', storage), null)
  assert.equal(loadCurrentMpRoomId(storage), null)
  assert.equal(queue.length, 1)
})

test('startLobbyPoller stops & reports deleted room on 404 NOT_FOUND', async () => {
  const storage = createMemoryStorage()
  saveCurrentMpRoomId('room-1', storage)
  savePlayerToken('room-1', 'tok-1', storage)

  const queue: Array<() => void> = []
  let deletedMsg = ''

  startLobbyPoller(
    'room-1',
    'tok-1',
    {
      onState: () => {},
      onPlaying: () => {},
      onUnauthorized: () => {},
      onRoomDeleted: msg => {
        deletedMsg = msg
      },
      onReconnecting: () => {},
    },
    {
      storage,
      fetchRoom: async () => {
        throw new MultiplayerApiError(404, 'NOT_FOUND', 'Missing')
      },
      setTimer: fn => {
        queue.push(fn)
        return queue.length
      },
      clearTimer: () => {},
    },
  )

  queue[0]!()
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(deletedMsg, 'Phòng đã bị xóa.')
  assert.equal(queue.length, 1)
})

test('getPresenceDisplay maps active/idle/offline and hides dot for self', () => {
  assert.deepEqual(getPresenceDisplay({ id: 'p-1', presenceStatus: 'offline' }, 'p-1'), {
    isSelf: true,
    showDot: false,
    dotColor: null,
    label: 'Bạn',
  })
  assert.deepEqual(getPresenceDisplay({ id: 'p-2', presenceStatus: 'active' }, 'p-1'), {
    isSelf: false,
    showDot: true,
    dotColor: '#22c55e',
    label: 'Đang hoạt động',
  })
  assert.deepEqual(getPresenceDisplay({ id: 'p-2', presenceStatus: 'idle' }, 'p-1'), {
    isSelf: false,
    showDot: true,
    dotColor: '#eab308',
    label: 'Có vẻ không hoạt động',
  })
  assert.deepEqual(getPresenceDisplay({ id: 'p-2', presenceStatus: 'offline' }, 'p-1'), {
    isSelf: false,
    showDot: true,
    dotColor: '#ef4444',
    label: 'Có vẻ đang AFK',
  })
})

test('startLobbyPoller ignores 1 transient error and shows reconnecting after >3 consecutive failures', async () => {
  const queue: Array<() => void> = []
  const reconnectingEvents: boolean[] = []
  let shouldFail = true

  const stop = startLobbyPoller(
    'room-1',
    'tok-1',
    {
      onState: () => {},
      onPlaying: () => {},
      onUnauthorized: () => {},
      onRoomDeleted: () => {},
      onReconnecting: flag => {
        reconnectingEvents.push(flag)
      },
    },
    {
      fetchRoom: async () => {
        if (shouldFail) throw new Error('Network error')
        return makeRoomState('lobby')
      },
      setTimer: fn => {
        queue.push(fn)
        return queue.length
      },
      clearTimer: () => {},
    },
  )

  // 1st fail -> no reconnecting banner yet
  queue[0]!()
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(reconnectingEvents.includes(true), false)

  // 2nd, 3rd, 4th fail -> triggers reconnecting=true on 4th (>3)
  queue[1]!()
  await new Promise(resolve => setTimeout(resolve, 10))
  queue[2]!()
  await new Promise(resolve => setTimeout(resolve, 10))
  queue[3]!()
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(reconnectingEvents.includes(true), true)

  // Recovery -> emits reconnecting=false
  shouldFail = false
  queue[4]!()
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(reconnectingEvents[reconnectingEvents.length - 1], false)
  stop()
})

test('formatTurnWait formats elapsed minutes and seconds from server timestamp', () => {
  const start = '2026-12-17T08:00:00.000Z'
  assert.equal(formatTurnWait(null, Date.parse(start)), '0 phút 0 giây')
  assert.equal(formatTurnWait(start, Date.parse('2026-12-17T08:01:23.000Z')), '1 phút 23 giây')
})

test('formatPlayerStanceLabel renders committed, intended, empty, and terminal statuses', () => {
  const names = {
    HARD_LABOR: 'Lao động chăm chỉ',
    LAY_LOW: 'Nằm im giữ mình',
  }
  assert.equal(
    formatPlayerStanceLabel({ status: 'in_prison', committedStance: 'HARD_LABOR', intendedStance: 'HARD_LABOR' }, names),
    'Đã chốt: Lao động chăm chỉ',
  )
  assert.equal(
    formatPlayerStanceLabel({ status: 'in_prison', committedStance: null, intendedStance: 'LAY_LOW' }, names),
    'Đang chọn: Nằm im giữ mình (chưa chốt)',
  )
  assert.equal(
    formatPlayerStanceLabel({ status: 'in_prison', committedStance: null, intendedStance: null }, names),
    'Chưa chọn',
  )
  assert.equal(
    formatPlayerStanceLabel({ status: 'deceased', committedStance: null, intendedStance: null }, names),
    'Kết thúc (deceased)',
  )
})

test('getSharedStanceBonusDisplay shows bonus for 3/3 or 2/2 active and hides for mix/uncommitted/solo', () => {
  assert.equal(
    getSharedStanceBonusDisplay([
      { status: 'in_prison', committedStance: 'HARD_LABOR' },
      { status: 'in_prison', committedStance: 'HARD_LABOR' },
      { status: 'in_prison', committedStance: 'HARD_LABOR' },
    ])?.text,
    '🎉 Cả 3 cùng HARD_LABOR → +4 Funds',
  )
  assert.equal(
    getSharedStanceBonusDisplay([
      { status: 'in_prison', committedStance: 'HARD_LABOR' },
      { status: 'in_prison', committedStance: 'HARD_LABOR' },
      { status: 'in_prison', committedStance: 'LAY_LOW' },
    ]),
    null,
  )
  assert.equal(
    getSharedStanceBonusDisplay([
      { status: 'in_prison', committedStance: 'HARD_LABOR' },
      { status: 'in_prison', committedStance: null },
      { status: 'in_prison', committedStance: 'HARD_LABOR' },
    ]),
    null,
  )
  assert.equal(
    getSharedStanceBonusDisplay([
      { status: 'in_prison', committedStance: 'TRAIN_STUDY' },
      { status: 'in_prison', committedStance: 'TRAIN_STUDY' },
      { status: 'deceased', committedStance: null },
    ])?.text,
    '🎉 Cả 2 cùng TRAIN_STUDY → +1 Health',
  )
  assert.equal(
    getSharedStanceBonusDisplay([
      { status: 'in_prison', committedStance: 'LAY_LOW' },
      { status: 'kicked', committedStance: null },
      { status: 'deceased', committedStance: null },
    ]),
    null,
  )
})
