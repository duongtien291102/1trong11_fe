import {
  MultiplayerApiError,
  getMpRoom,
  type MpRoomStateResponse,
  type PublicPlayerView,
} from '../api/multiplayerApi.ts'
import {
  clearCurrentMpRoomId,
  clearPlayerToken,
  loadCurrentMpRoomId,
  loadPlayerToken,
} from './playerTokenStorage.ts'

export function getSpeedLastUpdatedBy(
  room: Pick<MpRoomStateResponse['room'], 'sharedSpeedUpdatedBy'>,
  players: ReadonlyArray<Pick<PublicPlayerView, 'id' | 'name'>>,
  myId: string,
): string | null {
  if (room.sharedSpeedUpdatedBy === myId) return 'Bạn vừa đổi'
  const author = players.find(player => player.id === room.sharedSpeedUpdatedBy)
  return author ? `${author.name} vừa đổi` : null
}

export function getTurnReadiness(players: Pick<PublicPlayerView, 'status' | 'committedStance' | 'name'>[]) {
  const active = players.filter(p => p.status === 'in_prison')
  const waiting = active.filter(p => p.committedStance === null).map(p => p.name)
  return { total: active.length, ready: active.length - waiting.length, waiting }
}

export interface PresenceDisplay {
  isSelf: boolean
  showDot: boolean
  dotColor: '#22c55e' | '#eab308' | '#ef4444' | null
  label: string
}

export function getPresenceDisplay(player: Pick<PublicPlayerView, 'id' | 'presenceStatus'>, myId: string): PresenceDisplay {
  if (player.id === myId) {
    return { isSelf: true, showDot: false, dotColor: null, label: 'Bạn' }
  }
  if (player.presenceStatus === 'active') {
    return { isSelf: false, showDot: true, dotColor: '#22c55e', label: 'Đang hoạt động' }
  }
  if (player.presenceStatus === 'idle') {
    return { isSelf: false, showDot: true, dotColor: '#eab308', label: 'Có vẻ không hoạt động' }
  }
  return { isSelf: false, showDot: true, dotColor: '#ef4444', label: 'Có vẻ đang AFK' }
}

export function formatTurnWait(currentTurnStartedAt: string | null, nowMs: number): string {
  if (!currentTurnStartedAt) return '0 phút 0 giây'
  const startMs = Date.parse(currentTurnStartedAt)
  if (!Number.isFinite(startMs)) return '0 phút 0 giây'
  const elapsedSec = Math.max(0, Math.floor((nowMs - startMs) / 1000))
  const mins = Math.floor(elapsedSec / 60)
  const secs = elapsedSec % 60
  return `${mins} phút ${secs} giây`
}

export function formatPlayerStanceLabel(
  player: Pick<PublicPlayerView, 'committedStance' | 'intendedStance' | 'status'>,
  stanceNames: Record<string, string>,
): string {
  if (player.status !== 'in_prison') return `Kết thúc (${player.status})`
  if (player.committedStance) {
    return `Đã chốt: ${stanceNames[player.committedStance] ?? player.committedStance}`
  }
  if (player.intendedStance) {
    return `Đang chọn: ${stanceNames[player.intendedStance] ?? player.intendedStance} (chưa chốt)`
  }
  return 'Chưa chọn'
}

export interface SharedStanceDisplay {
  stance: string
  count: number
  bonusType: 'funds' | 'health' | 'respect' | 'sanity'
  bonusAmount: number
  text: string
}

const SHARED_STANCE_SPECS: Record<
  string,
  { bonusType: SharedStanceDisplay['bonusType']; base: number; label: string }
> = {
  HARD_LABOR: { bonusType: 'funds', base: 15, label: 'Funds' },
  TRAIN_STUDY: { bonusType: 'health', base: 2, label: 'Health' },
  SOCIALIZE: { bonusType: 'respect', base: 3, label: 'Respect' },
  LAY_LOW: { bonusType: 'sanity', base: 1, label: 'Sanity' },
}

export function getSharedStanceBonusDisplay(
  players: Array<Pick<PublicPlayerView, 'status' | 'committedStance'>>,
): SharedStanceDisplay | null {
  const active = players.filter(p => p.status === 'in_prison')
  if (active.length < 2) return null
  const first = active[0]?.committedStance ?? null
  if (!first) return null
  if (!active.every(p => p.committedStance === first)) return null

  const spec = SHARED_STANCE_SPECS[first]
  if (!spec) return null
  const bonusAmount = Math.max(1, Math.round(spec.base * 0.25))
  return {
    stance: first,
    count: active.length,
    bonusType: spec.bonusType,
    bonusAmount,
    text: `🎉 Cả ${active.length} cùng ${first} → +${bonusAmount} ${spec.label}`,
  }
}

export type LobbyRecoveryResult =
  | { kind: 'none' }
  | { kind: 'recovered'; state: MpRoomStateResponse; token: string }
  | { kind: 'cleared'; message: string }

export async function recoverMpLobbySession(deps?: {
  storage?: Storage
  fetchRoom?: (roomId: string, token: string) => Promise<MpRoomStateResponse>
}): Promise<LobbyRecoveryResult> {
  const savedRoomId = loadCurrentMpRoomId(deps?.storage)
  if (!savedRoomId) return { kind: 'none' }

  const savedToken = loadPlayerToken(savedRoomId, deps?.storage)
  if (!savedToken) {
    clearCurrentMpRoomId(deps?.storage)
    return { kind: 'none' }
  }

  const fetchRoom = deps?.fetchRoom ?? ((id, tok) => getMpRoom(id, tok))
  try {
    const state = await fetchRoom(savedRoomId, savedToken)
    return { kind: 'recovered', state, token: savedToken }
  } catch (err) {
    if (err instanceof MultiplayerApiError && (err.status === 401 || err.status === 404)) {
      clearPlayerToken(savedRoomId, deps?.storage)
      clearCurrentMpRoomId(deps?.storage)
      return {
        kind: 'cleared',
        message:
          err.status === 401
            ? 'Phiên chơi trước đã hết hạn. Vui lòng tạo hoặc vào phòng lại.'
            : 'Phòng trước đó không còn tồn tại.',
      }
    }
    return { kind: 'none' }
  }
}

export interface PollerCallbacks {
  onState: (state: MpRoomStateResponse) => void
  onPlaying: (state: MpRoomStateResponse) => void
  onUnauthorized: (message: string) => void
  onRoomDeleted: (message: string) => void
  onReconnecting: (reconnecting: boolean) => void
}

export function startLobbyPoller(
  roomId: string,
  token: string,
  callbacks: PollerCallbacks,
  options?: {
    intervalMs?: number
    storage?: Storage
    fetchRoom?: (roomId: string, token: string) => Promise<MpRoomStateResponse>
    setTimer?: (fn: () => void, ms: number) => number
    clearTimer?: (id: number) => void
  },
): () => void {
  let stopped = false
  let timerId: number | undefined
  let failCount = 0

  const intervalMs = options?.intervalMs ?? 3000
  const fetchRoom = options?.fetchRoom ?? ((id, tok) => getMpRoom(id, tok))
  const setTimer = options?.setTimer ?? ((fn, ms) => window.setTimeout(fn, ms))
  const clearTimer = options?.clearTimer ?? (id => window.clearTimeout(id))

  async function tick() {
    if (stopped) return
    try {
      const state = await fetchRoom(roomId, token)
      if (stopped) return
      failCount = 0
      callbacks.onReconnecting(false)
      callbacks.onState(state)
      if (state.room.status === 'playing') {
        stopped = true
        callbacks.onPlaying(state)
        return
      }
    } catch (err) {
      if (stopped) return
      if (err instanceof MultiplayerApiError) {
        if (err.status === 401) {
          stopped = true
          clearPlayerToken(roomId, options?.storage)
          clearCurrentMpRoomId(options?.storage)
          callbacks.onUnauthorized('Phiên đã hết hạn. Vui lòng tạo/join lại.')
          return
        }
        if (err.status === 404) {
          stopped = true
          clearPlayerToken(roomId, options?.storage)
          clearCurrentMpRoomId(options?.storage)
          callbacks.onRoomDeleted('Phòng đã bị xóa.')
          return
        }
      }
      failCount += 1
      if (failCount > 3) {
        callbacks.onReconnecting(true)
      }
    }

    if (!stopped) {
      timerId = setTimer(() => void tick(), intervalMs)
    }
  }

  timerId = setTimer(() => void tick(), intervalMs)

  return () => {
    stopped = true
    if (timerId !== undefined) clearTimer(timerId)
  }
}
