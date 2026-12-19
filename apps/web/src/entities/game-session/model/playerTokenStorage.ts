const TOKEN_PREFIX = 'mp_player_token_'
const CURRENT_ROOM_KEY = 'mp_current_room_id'

function getStorage(storage?: Storage): Storage | null {
  if (storage) return storage
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function savePlayerToken(roomId: string, token: string, storage?: Storage): void {
  const target = getStorage(storage)
  if (!target || !roomId || !token) return
  try {
    target.setItem(`${TOKEN_PREFIX}${roomId}`, token)
  } catch {
    // Ignore storage quota or private-mode restriction
  }
}

export function loadPlayerToken(roomId: string, storage?: Storage): string | null {
  const target = getStorage(storage)
  if (!target || !roomId) return null
  try {
    return target.getItem(`${TOKEN_PREFIX}${roomId}`)
  } catch {
    return null
  }
}

export function clearPlayerToken(roomId: string, storage?: Storage): void {
  const target = getStorage(storage)
  if (!target || !roomId) return
  try {
    target.removeItem(`${TOKEN_PREFIX}${roomId}`)
  } catch {
    // Ignore storage errors
  }
}

export function saveCurrentMpRoomId(roomId: string, storage?: Storage): void {
  const target = getStorage(storage)
  if (!target || !roomId) return
  try {
    target.setItem(CURRENT_ROOM_KEY, roomId)
  } catch {
    // Ignore storage errors
  }
}

export function loadCurrentMpRoomId(storage?: Storage): string | null {
  const target = getStorage(storage)
  if (!target) return null
  try {
    return target.getItem(CURRENT_ROOM_KEY)
  } catch {
    return null
  }
}

export function clearCurrentMpRoomId(storage?: Storage): void {
  const target = getStorage(storage)
  if (!target) return
  try {
    target.removeItem(CURRENT_ROOM_KEY)
  } catch {
    // Ignore storage errors
  }
}
