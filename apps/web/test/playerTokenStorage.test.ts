import assert from 'node:assert/strict'
import test from 'node:test'
import {
  clearCurrentMpRoomId,
  clearPlayerToken,
  loadCurrentMpRoomId,
  loadPlayerToken,
  saveCurrentMpRoomId,
  savePlayerToken,
} from '../src/entities/game-session/model/playerTokenStorage.ts'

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

test('savePlayerToken / loadPlayerToken / clearPlayerToken use mp_player_token_<roomId>', () => {
  const storage = createMemoryStorage()
  savePlayerToken('room-abc', 'secret-token-1', storage)
  assert.equal(storage.getItem('mp_player_token_room-abc'), 'secret-token-1')
  assert.equal(loadPlayerToken('room-abc', storage), 'secret-token-1')

  clearPlayerToken('room-abc', storage)
  assert.equal(loadPlayerToken('room-abc', storage), null)
})

test('saveCurrentMpRoomId / loadCurrentMpRoomId / clearCurrentMpRoomId manage mp_current_room_id', () => {
  const storage = createMemoryStorage()
  assert.equal(loadCurrentMpRoomId(storage), null)
  saveCurrentMpRoomId('room-xyz', storage)
  assert.equal(storage.getItem('mp_current_room_id'), 'room-xyz')
  assert.equal(loadCurrentMpRoomId(storage), 'room-xyz')

  clearCurrentMpRoomId(storage)
  assert.equal(loadCurrentMpRoomId(storage), null)
})

test('token storage functions are SSR-safe when window is undefined', () => {
  assert.doesNotThrow(() => {
    savePlayerToken('room-ssr', 'tok')
    assert.equal(loadPlayerToken('room-ssr'), null)
    clearPlayerToken('room-ssr')
    saveCurrentMpRoomId('room-ssr')
    assert.equal(loadCurrentMpRoomId(), null)
    clearCurrentMpRoomId()
  })
})

test('token storage functions swallow QuotaExceededError gracefully', () => {
  const brokenStorage: Storage = {
    length: 0,
    clear() {},
    getItem() {
      throw new Error('SecurityError')
    },
    key() {
      return null
    },
    removeItem() {
      throw new Error('SecurityError')
    },
    setItem() {
      throw new Error('QuotaExceededError')
    },
  }

  assert.doesNotThrow(() => {
    savePlayerToken('room-1', 'tok', brokenStorage)
    assert.equal(loadPlayerToken('room-1', brokenStorage), null)
    clearPlayerToken('room-1', brokenStorage)
    saveCurrentMpRoomId('room-1', brokenStorage)
    assert.equal(loadCurrentMpRoomId(brokenStorage), null)
    clearCurrentMpRoomId(brokenStorage)
  })
})

test('savePlayerToken ignores empty roomId or token', () => {
  const storage = createMemoryStorage()
  savePlayerToken('', 'tok', storage)
  savePlayerToken('room-1', '', storage)
  assert.equal(storage.length, 0)
})

test('separate rooms keep isolated tokens', () => {
  const storage = createMemoryStorage()
  savePlayerToken('room-1', 'tok-1', storage)
  savePlayerToken('room-2', 'tok-2', storage)
  assert.equal(loadPlayerToken('room-1', storage), 'tok-1')
  assert.equal(loadPlayerToken('room-2', storage), 'tok-2')
  clearPlayerToken('room-1', storage)
  assert.equal(loadPlayerToken('room-1', storage), null)
  assert.equal(loadPlayerToken('room-2', storage), 'tok-2')
})
