import type { CountryId, Purchase, Stance } from '../model/types'

export type MpRoomStatus = 'lobby' | 'playing' | 'finished'
export type MpPlayerStatus =
  | 'in_prison'
  | 'released'
  | 'deceased'
  | 'escaped'
  | 'exonerated'
  | 'recidivist'
  | 'kicked'
export type MpSpeed = 1 | 4 | 16
export type HealthBand = 'khỏe' | 'mệt' | 'yếu' | 'nguy kịch'
export type PresenceStatus = 'active' | 'idle' | 'offline'
export type QuickChatCode =
  | 'COME_HARD_LABOR'
  | 'I_PICK_TRAIN_STUDY'
  | 'I_PICK_SOCIALIZE'
  | 'I_PICK_LAY_LOW'
  | 'I_AM_AFK'
  | 'WAIT_FOR_ME'
  | 'KEEP_SILENT'
  | 'WATCH_SNITCH'
  | 'NEED_FUNDS_HELP'
  | 'COVER_SHAKEDOWN'
  | 'PLAN_BREAKOUT'
  | 'PAY_DEBT_NOW'

export type MpDilemmaId =
  | 'DILEMMA_INTERROGATION_00'
  | 'DILEMMA_SHAKEDOWN'
  | 'DILEMMA_BLOOD_DEBT'
  | 'DILEMMA_RIOT_CELL'
  | 'DILEMMA_ESCAPE_PACT'

export type MpTransferAction = 'GIFT_FUNDS' | 'SMUGGLE_MEDS' | 'EXTORT_CELLMATE'
export type MpOutsideAction = 'SEND_CARE_PACK' | 'SMUGGLE_CONTRABAND' | 'RAID_STASH'

export interface MpDilemmaOption {
  id: string
  label: string
  hint: string
}

export interface MpSharedDilemmaView {
  id: MpDilemmaId
  month: number
  kicker: string
  title: string
  description: string
  options: MpDilemmaOption[]
  readyCount: number
  totalCount: number
  waitingNames: string[]
  myChoice: string | null
}

export interface MpCaseBrief {
  kicker: string
  title: string
  synopsis: string
  stakes: string
}

export interface MpRoomStoryView {
  caseBrief: MpCaseBrief
  interrogationResolved: boolean
  roomAlert: string | null
  activeDilemma: MpSharedDilemmaView | null
  canTransferThisMonth: boolean
  canActOutsideThisMonth: boolean
}

export interface MpStats {
  health: number
  sanity: number
  rehab: number
  respect: number
  funds: number
}

export interface MpRoomView {
  id: string
  roomCode: string
  seed: string
  countryId: CountryId
  crimeId: string
  sentenceTotal: number
  initialStats: MpStats
  familySupport: number
  hostPlayerId: string | null
  currentMonth: number
  status: MpRoomStatus
  maxPlayers: number
  sharedSpeed: MpSpeed
  sharedSpeedUpdatedBy: string | null
  sharedSpeedUpdatedAt: string | null
  currentTurnStartedAt: string | null
  createdAt: string
  startedAt: string | null
  finishedAt: string | null
}

export interface PublicPlayerView {
  id: string
  name: string
  currentMonth: number
  status: MpPlayerStatus
  health: HealthBand
  respect: number
  gangTier: number
  solitaryMonths: number
  intendedStance: Stance | null
  committedStance: Stance | null
  lastSeenAt: string
  presenceStatus: PresenceStatus
}

export interface PrivatePlayerView extends PublicPlayerView {
  stats: MpStats
  isSnitch: boolean
  isWrongful: boolean
  consequenceTags: string[]
  pendingEffects: Array<{ triggerMonth: number; stats?: Partial<MpStats>; note?: string }>
  sentenceTotal?: number
  sentenceRemaining?: number
  recentLogs?: Array<{ month: number; title: string; text: string }>
  pendingEventId?: string | null
  spentMonth?: number
  hasInmateContact?: boolean
  strikes?: number
  familySupport?: number
  lawyerBonus?: number
  totalReductionsCount?: number
}

export interface MpMessageView {
  id: string
  roomId: string
  playerId: string
  presetCode: QuickChatCode
  text: string
  createdAt: string
}

export interface MpCreateOrJoinResponse {
  room: MpRoomView
  me: {
    id: string
    name: string
    playerToken: string
  }
}

export interface MpRoomStateResponse {
  soloState?: {
    currentMonth: number
    currentStance: Stance | null
    rngState: { seed: number; counter: number }
    player: {
      id: string; name: string; countryId: CountryId; crimeId: string; stats: MpStats
      flags: { familySupport: number; gangTier: number; strikes: number; solitaryMonths: number; isSnitch: boolean; isWrongful: boolean }
      served: number; postMonth: number; cleanMonths: number; sentenceRemaining: number; sentenceTotal: number
      consequenceTags: string[]
    }
    eventLog: { month: number; title: string; text: string }[]
    pendingEffects: PrivatePlayerView['pendingEffects']
  }
  kickVotes?: {
    targetPlayerId: string
    votes: number
    needed: number
    passed: boolean
    hasVoted: boolean
  }[]
  mpVersion: '2.5-mp-alpha'
  room: MpRoomView
  players: PublicPlayerView[]
  myPrivate: PrivatePlayerView
  recentChats: MpMessageView[]
  storyState?: MpRoomStoryView
}

export class MultiplayerApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: Record<string, unknown>

  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message)
    this.name = 'MultiplayerApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export interface MpApiOptions {
  baseUrl?: string
  fetchImpl?: typeof fetch
  signal?: AbortSignal
}

function defaultBaseUrl(): string {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env
  const root = (env?.VITE_API_URL ?? '').replace(/\/$/, '')
  return `${root}/api/mp`
}

interface MpEnvelope<T> {
  ok?: boolean
  data?: T
  error?: { code?: string; message?: string; details?: Record<string, unknown> }
}

async function mpRequest<T>(
  path: string,
  init: RequestInit,
  options: MpApiOptions = {},
): Promise<T> {
  const fetchFn = options.fetchImpl ?? globalThis.fetch
  const baseUrl = (options.baseUrl ?? defaultBaseUrl()).replace(/\/$/, '')
  const response = await fetchFn(`${baseUrl}${path}`, {
    ...init,
    signal: options.signal,
  })

  let payload: MpEnvelope<T> | null = null

  try {
    payload = (await response.json()) as MpEnvelope<T>
  } catch {
    payload = null
  }

  if (!response.ok || !payload?.ok) {
    const code = payload?.error?.code ?? (response.status >= 500 ? 'INTERNAL' : 'REQUEST_FAILED')
    const message = payload?.error?.message ?? `Yêu cầu thất bại (${response.status}).`
    throw new MultiplayerApiError(response.status, code, message, payload?.error?.details)
  }

  return payload.data as T
}

export function createMpRoom(input: { hostName: string }, options?: MpApiOptions): Promise<MpCreateOrJoinResponse> {
  return mpRequest<MpCreateOrJoinResponse>(
    '/rooms',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
    options,
  )
}

export function joinMpRoom(
  roomRef: string,
  input: { playerName: string },
  options?: MpApiOptions,
): Promise<MpCreateOrJoinResponse> {
  return mpRequest<MpCreateOrJoinResponse>(
    `/rooms/${encodeURIComponent(roomRef)}/join`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
    options,
  )
}

function validVoteCounts(value: unknown): value is { targetPlayerId: string; votes: number; needed: number; passed: boolean } {
  if (!value || typeof value !== 'object') return false
  return 'targetPlayerId' in value && typeof value.targetPlayerId === 'string'
    && 'votes' in value && typeof value.votes === 'number' && Number.isSafeInteger(value.votes) && value.votes >= 0
    && 'needed' in value && typeof value.needed === 'number' && Number.isSafeInteger(value.needed) && value.needed > 0
    && 'passed' in value && typeof value.passed === 'boolean'
}

export async function getMpRoom(
  roomRef: string,
  playerToken: string,
  options?: MpApiOptions,
): Promise<MpRoomStateResponse> {
  const state = await mpRequest<MpRoomStateResponse>(
    `/rooms/${encodeURIComponent(roomRef)}`,
    {
      method: 'GET',
      headers: { 'X-Player-Token': playerToken },
    },
    options,
  )
  if (state.kickVotes !== undefined && (!Array.isArray(state.kickVotes) ||
    !state.kickVotes.every(v => validVoteCounts(v) && typeof v.hasVoted === 'boolean'))) {
    throw new MultiplayerApiError(502, 'INVALID_RESPONSE', 'Dữ liệu phiếu của phòng không hợp lệ.')
  }
  return state
}

export async function updateMpLobby(roomId: string, token: string, action: 'start' | 'kick' | 'leave', targetPlayerId?: string) {
  const result = await mpRequest<{ ok: boolean }>(`/rooms/${encodeURIComponent(roomId)}/${action}`, {
    method: 'POST',
    headers: { 'X-Player-Token': token, 'Content-Type': 'application/json' },
    body: JSON.stringify(action === 'kick' ? { targetPlayerId } : {}),
  })
  if (result?.ok !== true) throw new Error('Phản hồi sảnh không hợp lệ.')
}

export function setMpIntendedStance(
  roomRef: string,
  playerToken: string,
  intendedStance: Stance,
  options?: MpApiOptions,
): Promise<{ ok: true; intendedStance: Stance }> {
  return mpRequest<{ ok: true; intendedStance: Stance }>(
    `/rooms/${encodeURIComponent(roomRef)}/stance`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Player-Token': playerToken },
      body: JSON.stringify({ intendedStance }),
    },
    options,
  )
}

export function commitMpStance(
  roomRef: string,
  playerToken: string,
  stance: Stance,
  expectedMonth: number,
  options?: MpApiOptions,
): Promise<{ ok: true; committedStance: Stance; allCommitted: boolean; resolved?: boolean; myPrivate?: PrivatePlayerView }> {
  return mpRequest<{ ok: true; committedStance: Stance; allCommitted: boolean; resolved?: boolean; myPrivate?: PrivatePlayerView }>(
    `/rooms/${encodeURIComponent(roomRef)}/commit`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Player-Token': playerToken },
      body: JSON.stringify({ stance, expectedMonth }),
    },
    options,
  )
}

export function setMpSharedSpeed(
  roomRef: string,
  playerToken: string,
  speed: MpSpeed,
  options?: MpApiOptions,
): Promise<{ ok: true; sharedSpeed: MpSpeed }> {
  return mpRequest<{ ok: true; sharedSpeed: MpSpeed }>(
    `/rooms/${encodeURIComponent(roomRef)}/speed`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Player-Token': playerToken },
      body: JSON.stringify({ speed }),
    },
    options,
  )
}

export function sendMpQuickChat(
  roomRef: string,
  playerToken: string,
  presetCode: QuickChatCode,
  options?: MpApiOptions,
): Promise<{ ok: true; messageId: string; presetCode: QuickChatCode }> {
  return mpRequest<{ ok: true; messageId: string; presetCode: QuickChatCode }>(
    `/rooms/${encodeURIComponent(roomRef)}/quickchat`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Player-Token': playerToken },
      body: JSON.stringify({ presetCode }),
    },
    options,
  )
}

export function chooseMpEvent(
  roomRef: string,
  playerToken: string,
  eventId: string,
  choiceIndex: number,
  options?: MpApiOptions,
): Promise<{ ok: true; log: string; myPrivate: PrivatePlayerView }> {
  return mpRequest<{ ok: true; log: string; myPrivate: PrivatePlayerView }>(
    `/rooms/${encodeURIComponent(roomRef)}/choose`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Player-Token': playerToken },
      body: JSON.stringify({ eventId, choiceIndex }),
    },
    options,
  )
}

export function forfeitMpRoom(
  roomRef: string,
  playerToken: string,
  options?: MpApiOptions,
): Promise<{ ok: true }> {
  return mpRequest<{ ok: true }>(
    `/rooms/${encodeURIComponent(roomRef)}/forfeit`,
    {
      method: 'POST',
      headers: { 'X-Player-Token': playerToken },
    },
    options,
  )
}

export function buyMpItem(
  roomRef: string,
  playerToken: string,
  action: Purchase,
  options?: MpApiOptions,
): Promise<{ ok: true; caught: boolean; scammed: boolean; outcomeNote: string; myPrivate: PrivatePlayerView }> {
  return mpRequest<{ ok: true; caught: boolean; scammed: boolean; outcomeNote: string; myPrivate: PrivatePlayerView }>(
    `/rooms/${encodeURIComponent(roomRef)}/buy`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Player-Token': playerToken },
      body: JSON.stringify({ action }),
    },
    options,
  )
}

export async function voteKickMpPlayer(
  roomRef: string,
  playerToken: string,
  targetPlayerId: string,
  options?: MpApiOptions,
): Promise<{ ok: true; targetPlayerId: string; votes: number; needed: number; passed: boolean }> {
  const result = await mpRequest<{ ok: true; targetPlayerId: string; votes: number; needed: number; passed: boolean }>(
    `/rooms/${encodeURIComponent(roomRef)}/votekick`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Player-Token': playerToken },
      body: JSON.stringify({ targetPlayerId }),
    },
    options,
  )
  if (!validVoteCounts(result) || result.targetPlayerId !== targetPlayerId || result.ok !== true) {
    throw new MultiplayerApiError(502, 'INVALID_RESPONSE', 'Phản hồi bỏ phiếu không hợp lệ.')
  }
  return result
}

export function submitMpDilemmaChoice(
  roomRef: string,
  playerToken: string,
  choiceId: string,
  options?: MpApiOptions,
): Promise<{ ok: true; dilemmaId: MpDilemmaId; choiceId: string; resolved: boolean; roomAlert?: string }> {
  return mpRequest<{ ok: true; dilemmaId: MpDilemmaId; choiceId: string; resolved: boolean; roomAlert?: string }>(
    `/rooms/${encodeURIComponent(roomRef)}/dilemma`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Player-Token': playerToken },
      body: JSON.stringify({ choiceId }),
    },
    options,
  )
}

export function transferMpResource(
  roomRef: string,
  playerToken: string,
  targetPlayerId: string,
  action: MpTransferAction,
  options?: MpApiOptions,
): Promise<{ ok: true; action: MpTransferAction; targetPlayerId: string; summary: string }> {
  return mpRequest<{ ok: true; action: MpTransferAction; targetPlayerId: string; summary: string }>(
    `/rooms/${encodeURIComponent(roomRef)}/transfer`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Player-Token': playerToken },
      body: JSON.stringify({ targetPlayerId, action }),
    },
    options,
  )
}

export function performMpOutsideAction(
  roomRef: string,
  playerToken: string,
  action: MpOutsideAction,
  targetPlayerId?: string | null,
  options?: MpApiOptions,
): Promise<{ ok: true; action: MpOutsideAction; roomAlert: string }> {
  return mpRequest<{ ok: true; action: MpOutsideAction; roomAlert: string }>(
    `/rooms/${encodeURIComponent(roomRef)}/outside`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Player-Token': playerToken },
      body: JSON.stringify({ action, ...(targetPlayerId ? { targetPlayerId } : {}) }),
    },
    options,
  )
}
