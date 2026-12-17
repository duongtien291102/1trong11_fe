import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MultiplayerApiError,
  commitMpStance,
  createMpRoom,
  getMpRoom,
  joinMpRoom,
  sendMpQuickChat,
  setMpIntendedStance,
  setMpSharedSpeed,
  voteKickMpPlayer,
} from '../src/entities/game-session/api/multiplayerApi.ts'

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

test('createMpRoom sends POST /rooms and returns room + raw token', async () => {
  let calledUrl = ''
  let calledMethod = ''
  const fetchImpl: typeof fetch = async (url, init) => {
    calledUrl = String(url)
    calledMethod = init?.method ?? 'GET'
    return jsonResponse(201, {
      ok: true,
      data: {
        room: { id: 'room-1', roomCode: 'SMKAC4Q8', status: 'lobby' },
        me: { id: 'p-1', name: 'Minh', playerToken: 'tok-123' },
      },
    })
  }

  const res = await createMpRoom({ hostName: 'Minh' }, { baseUrl: '/api/mp', fetchImpl })
  assert.equal(calledUrl, '/api/mp/rooms')
  assert.equal(calledMethod, 'POST')
  assert.equal(res.room.roomCode, 'SMKAC4Q8')
  assert.equal(res.me.playerToken, 'tok-123')
})

test('joinMpRoom supports roomCode and encodes URL segment', async () => {
  let calledUrl = ''
  const fetchImpl: typeof fetch = async url => {
    calledUrl = String(url)
    return jsonResponse(201, {
      ok: true,
      data: {
        room: { id: 'room-1', roomCode: 'SMKAC4Q8', status: 'lobby' },
        me: { id: 'p-2', name: 'Lan', playerToken: 'tok-456' },
      },
    })
  }

  const res = await joinMpRoom('SMKAC4Q8', { playerName: 'Lan' }, { baseUrl: '/api/mp', fetchImpl })
  assert.equal(calledUrl, '/api/mp/rooms/SMKAC4Q8/join')
  assert.equal(res.me.id, 'p-2')
})

test('getMpRoom attaches X-Player-Token header', async () => {
  let tokenHeader: string | null = null
  const fetchImpl: typeof fetch = async (_url, init) => {
    tokenHeader = new Headers(init?.headers).get('X-Player-Token')
    return jsonResponse(200, {
      ok: true,
      data: {
        mpVersion: '2.5-mp-alpha',
        room: { id: 'room-1', roomCode: 'SMKAC4Q8', status: 'lobby' },
        players: [],
        myPrivate: { id: 'p-1', stats: { health: 75, sanity: 70, rehab: 55, respect: 20, funds: 400 } },
        recentChats: [],
      },
    })
  }

  const res = await getMpRoom('room-1', 'tok-abc', { baseUrl: '/api/mp', fetchImpl })
  assert.equal(tokenHeader, 'tok-abc')
  assert.equal(res.mpVersion, '2.5-mp-alpha')
})

test('setMpIntendedStance sends PATCH /stance with token and stance body', async () => {
  let method = ''
  let body = ''
  const fetchImpl: typeof fetch = async (_url, init) => {
    method = init?.method ?? 'GET'
    body = String(init?.body ?? '')
    return jsonResponse(200, { ok: true, data: { ok: true, intendedStance: 'HARD_LABOR' } })
  }

  const res = await setMpIntendedStance('room-1', 'tok', 'HARD_LABOR', { baseUrl: '/api/mp', fetchImpl })
  assert.equal(method, 'PATCH')
  assert.equal(body, JSON.stringify({ intendedStance: 'HARD_LABOR' }))
  assert.equal(res.intendedStance, 'HARD_LABOR')
})

test('commitMpStance sends POST /commit and returns allCommitted', async () => {
  const fetchImpl: typeof fetch = async () =>
    jsonResponse(200, { ok: true, data: { ok: true, committedStance: 'LAY_LOW', allCommitted: true } })

  const res = await commitMpStance('room-1', 'tok', 'LAY_LOW', { baseUrl: '/api/mp', fetchImpl })
  assert.equal(res.committedStance, 'LAY_LOW')
  assert.equal(res.allCommitted, true)
})

test('setMpSharedSpeed sends PATCH /speed with speed 1|4|16', async () => {
  const fetchImpl: typeof fetch = async (url, init) => {
    assert.equal(String(url), '/api/mp/rooms/room-1/speed')
    assert.equal(init?.method, 'PATCH')
    assert.equal(new Headers(init?.headers).get('X-Player-Token'), 'tok')
    assert.deepEqual(JSON.parse(String(init?.body)), { speed: 16 })
    return jsonResponse(200, { ok: true, data: { ok: true, sharedSpeed: 16 } })
  }

  const res = await setMpSharedSpeed('room-1', 'tok', 16, { baseUrl: '/api/mp', fetchImpl })
  assert.equal(res.sharedSpeed, 16)
})

for (const status of [400, 401, 404]) {
  test(`MP-7 speed PATCH propagates HTTP ${status}`, async () => {
    await assert.rejects(setMpSharedSpeed('room-1', 'tok', 4, {
      fetchImpl: async () => jsonResponse(status, { ok: false }),
    }), (err: unknown) => err instanceof MultiplayerApiError && err.status === status)
  })
}

test('sendMpQuickChat sends POST /quickchat with presetCode', async () => {
  const fetchImpl: typeof fetch = async (url, init) => {
    assert.equal(String(url), '/api/mp/rooms/room-1/quickchat')
    assert.equal(init?.method, 'POST')
    assert.equal(new Headers(init?.headers).get('X-Player-Token'), 'tok')
    assert.deepEqual(JSON.parse(String(init?.body)), { presetCode: 'WAIT_FOR_ME' })
    return jsonResponse(201, { ok: true, data: { ok: true, messageId: 'm-1', presetCode: 'WAIT_FOR_ME' } })
  }

  const res = await sendMpQuickChat('room-1', 'tok', 'WAIT_FOR_ME', { baseUrl: '/api/mp', fetchImpl })
  assert.equal(res.presetCode, 'WAIT_FOR_ME')
})

test('voteKickMpPlayer sends POST /votekick and returns tally', async () => {
  const fetchImpl: typeof fetch = async (url, init) => {
    assert.equal(String(url), '/api/mp/rooms/room-1/votekick')
    assert.equal(init?.method, 'POST')
    assert.equal(new Headers(init?.headers).get('X-Player-Token'), 'tok')
    assert.deepEqual(JSON.parse(String(init?.body)), { targetPlayerId: 'p-3' })
    return jsonResponse(200, { ok: true, data: { ok: true, targetPlayerId: 'p-3', votes: 2, needed: 2, passed: true } })
  }

  const res = await voteKickMpPlayer('room-1', 'tok', 'p-3', { baseUrl: '/api/mp', fetchImpl })
  assert.equal(res.votes, 2)
  assert.equal(res.passed, true)
})

test('MP-9 rejects a malformed room tally and a receipt for another target', async () => {
  const response = (data: unknown) => ({ fetchImpl: async () => jsonResponse(200, { ok: true, data }) })
  const tally = { targetPlayerId: 'b', votes: 1, needed: 2, passed: false }
  await assert.rejects(getMpRoom('room', 'tok', response({ kickVotes: [tally] })), MultiplayerApiError)
  await assert.rejects(voteKickMpPlayer('room', 'tok', 'c', response({ ...tally, ok: true })), MultiplayerApiError)
})

test('mpRequest throws MultiplayerApiError on HTTP error JSON and non-JSON responses', async () => {
  const err409: typeof fetch = async () =>
    jsonResponse(409, { ok: false, error: { code: 'CONFLICT', message: 'Phòng đã đầy.' } })

  await assert.rejects(
    () => joinMpRoom('room-1', { playerName: 'D' }, { baseUrl: '/api/mp', fetchImpl: err409 }),
    err => err instanceof MultiplayerApiError && err.status === 409 && err.code === 'CONFLICT',
  )

  const err500: typeof fetch = async () => new Response('Bad Gateway', { status: 502 })
  await assert.rejects(
    () => createMpRoom({ hostName: 'A' }, { baseUrl: '/api/mp', fetchImpl: err500 }),
    err => err instanceof MultiplayerApiError && err.status === 502 && err.code === 'INTERNAL',
  )
})
