import { eventById } from '../../../entities/game-session/model/catalog.ts'
import type { LastChoiceOutcome } from '../../../entities/game-session/model/session.ts'
import type { Purchase, PurchaseCategory, Run, Stance, World2DState } from '../../../entities/game-session/model/types.ts'
import {
  ACTIVITY_BONUS_SEC, createLayLowActivity, createQuizActivity, createSocializeActivity, createTimingActivity,
  getSocializeReply, hitTimingActivity, tickTimingActivity, tryMatchQuizPair,
  type ActivitySession, type SocializeTopicId,
} from './activities.ts'
import {
  BADGE_DEFINITIONS, evaluateBadges, getMonthlyWeather, loadBadgeState, saveBadgeState, syncBadgeRunSeed,
  type BadgeId, type BadgeProgressState, type WeatherKind,
} from './atmosphere.ts'
import { moveWithCollision } from './collision.ts'
import {
  findDiscoverySpotAt, findNearbyDiscoverySpot, generateDiscoverySpots, type DiscoverySpot,
} from './discoverySpots.ts'
import { createInitialFog, encodeExploredMaskB64, isZoneUnlocked, restoreFogFromMask, updateFogVisibility } from './fogOfWar.ts'
import {
  MAP_HEIGHT, MAP_WIDTH, PLAYER_BED, PLAYER_SPAWN, SOLITARY_SPAWN, WALK_SPEED, ZONES, ZONE_BY_ID, ZONE_INTRO_TOASTS,
  createVnMap, findInteractivePropAt, findNearbyInteractiveProp, isTileBlocked, zoneAt,
  type InteractivePropDef, type TilePoint, type ZoneId,
} from './mapVn.ts'
import { NPC_SHIFT_START_SEC, NPC_SHIFT_WALK_SEC, getNpcRoster, type NpcId, type NpcPlacement } from './npcMapping.ts'
import { MAX_REPATHS_PER_GOAL, REPATH_COOLDOWN_MS, findNearestWalkableTile, findPath } from './pathfinding.ts'

export const MONTH_DURATION_SEC = 60
export const INTERACT_DISTANCE = 1.8
export const BED_LAY_LOW_RADIUS = 2.5
export const FAST_FORWARD_ANIM_SEC = 0.6
export const PAUSED_REMINDER_SEC = 20
export const SAVE_DEBOUNCE_MS = 3000

const STANCES: readonly Stance[] = ['HARD_LABOR', 'TRAIN_STUDY', 'SOCIALIZE', 'LAY_LOW']
const ZONE_ACTIVITIES: Record<ZoneId, readonly Stance[]> = {
  WORKSHOP: ['HARD_LABOR'], LIBRARY: ['TRAIN_STUDY'], COURTYARD: ['SOCIALIZE'],
  CELL_BLOCK: ['LAY_LOW', 'SOCIALIZE'], SOLITARY: ['LAY_LOW'],
  WARD_NORTH: [], VISITATION: [], CANTEEN: [], INFIRMARY_ALLEY: [],
}

const zeroStances = (): Record<Stance, number> => ({ HARD_LABOR: 0, TRAIN_STUDY: 0, SOCIALIZE: 0, LAY_LOW: 0 })
const round2 = (n: number) => Math.round(n * 100) / 100

/** Max stanceSec wins; tie breaks to lastStance; all-zero defaults to LAY_LOW. */
export function computeDominantStance(stanceSec: Record<Stance, number>, lastStance: Stance | null): Stance {
  const max = Math.max(...STANCES.map(s => stanceSec[s]))
  if (max <= 0) return 'LAY_LOW'
  const tied = STANCES.filter(s => stanceSec[s] === max)
  return tied.length === 1 ? tied[0]! : (lastStance && tied.includes(lastStance) ? lastStance : tied[0]!)
}

export interface SessionStoreSlice {
  getState: () => {
    run: Run | null
    lastOutcome: LastChoiceOutcome | null
    stepMonth: (stance: Stance) => void
    syncWorld2D: (world2d: World2DState) => void
    setClockOwner: (owner: 'classic' | 'pixel2d') => void
  }
}

export interface InputKeys { up: boolean; down: boolean; left: boolean; right: boolean }
export interface ClickPing { tx: number; ty: number; ageSec: number }
export interface PropDialogue { title: string; text: string }

export interface HudSnapshot {
  elapsedSecInt: number; elapsedSec: number; stanceSec: Record<Stance, number>; dominantStance: Stance
  skipTargetStance: Stance; isPaused: boolean; speedMultiplier: 1 | 2 | 4; fastForwarding: boolean
  isAdvancing: boolean; activitySession: ActivitySession | null
  zone: ZoneId; zoneLabel: string; inSolitary: boolean; nearBed: boolean
  nearbyNpc: NpcPlacement | null; nearbyProp: InteractivePropDef | null; nearbySpot: DiscoverySpot | null
  pendingNpc: NpcPlacement | null; dialogueNpcId: NpcId | null; propDialogue: PropDialogue | null
  canteenOpen: boolean; canteenTab: PurchaseCategory; canteenCategories: PurchaseCategory[]; canteenOnlyAction: Purchase | null
  eventModalOpen: boolean; fullMapOpen: boolean
  toast: string; idleReminder: boolean; unlockedZones: ZoneId[]; unlockedBadges: BadgeId[]
  weather: WeatherKind; canFastForward: boolean; exitToClassic: boolean; exitToast: string
  announcement: string; isBlockedByModal: boolean
}

export interface RenderState {
  playerX: number; playerY: number; isMoving: boolean; walkPhase: number
  elapsedSec: number; weather: WeatherKind
  mandatoryPulseAgeSec: number | null; napDimAgeSec: number | null
  grid: Uint8Array; fog: Uint8Array; npcs: NpcPlacement[]; discoverySpots: DiscoverySpot[]
  solitaryLocked: boolean; path: TilePoint[]; clickPing: ClickPing | null; minimapDirty: boolean
}

export class PixelWorldController {
  readonly grid = createVnMap()
  fog: Uint8Array
  private readonly store: SessionStoreSlice
  private readonly now: () => number
  private readonly onHudChange?: (hud: HudSnapshot) => void
  private readonly onOpenInstructions?: () => void
  private readonly storage?: Storage

  playerX = PLAYER_SPAWN.tx + 0.5
  playerY = PLAYER_SPAWN.ty + 0.5
  walkPhase = 0
  private lastTileX = PLAYER_SPAWN.tx
  private lastTileY = PLAYER_SPAWN.ty
  private lastZone: ZoneId = 'CELL_BLOCK'
  private seenZoneToasts = new Set<ZoneId>()
  private collectedSpotIds = new Set<string>()
  private discoverySpots: DiscoverySpot[] = []
  private badges: BadgeProgressState

  elapsedSec = 0
  private prevElapsedSec = 0
  stanceSec = zeroStances()
  lastStance: Stance | null = null
  isPaused = false
  private pausedSec = 0
  speedMultiplier: 1 | 2 | 4 = 1

  fastForwarding = false
  private ffRemainingSec = 0
  private ffStartElapsed = 0
  private ffTargetStance: Stance = 'LAY_LOW'

  activitySession: ActivitySession | null = null
  private quizAttempt = 0
  private queuedToasts: string[] = []

  keys: InputKeys = { up: false, down: false, left: false, right: false }
  path: TilePoint[] = []
  private goalTile: TilePoint | null = null
  private goalNpcId: NpcId | null = null
  private goalPropId: InteractivePropDef['id'] | null = null
  private goalSpotId: string | null = null
  private repathCount = 0
  private lastRepathMs = -Infinity

  dialogueNpcId: NpcId | null = null
  propDialogue: PropDialogue | null = null
  canteenOpen = false
  canteenTab: PurchaseCategory = 'canteen'
  canteenOnlyAction: Purchase | null = null
  eventModalOpen = false
  fullMapOpen = false
  private autoOpenedPendingKey: string | null = null
  private mandatoryPulseAgeSec: number | null = null
  private napDimAgeSec: number | null = null
  private prevPendingPriority: string | null = null

  tabHidden = false
  toast = ''
  private pendingSaveAtMs: number | null = null
  private pendingSolitaryTeleport = false
  private prevSolitaryMonths = 0
  isAdvancing = false
  exitToClassic = false
  exitToast = ''
  private announcement = ''
  clickPing: ClickPing | null = null
  minimapDirty = true
  private lastPendingKey = ''
  private lastHudKey = ''

  constructor(options: {
    store: SessionStoreSlice
    now?: () => number
    onHudChange?: (hud: HudSnapshot) => void
    onOpenInstructions?: () => void
    storage?: Storage
  }) {
    this.store = options.store
    this.now = options.now ?? (() => Date.now())
    this.onHudChange = options.onHudChange
    this.onOpenInstructions = options.onOpenInstructions
    this.storage = options.storage
    this.badges = loadBadgeState(this.storage)
    this.fog = createInitialFog(PLAYER_SPAWN.tx, PLAYER_SPAWN.ty)
    this.restoreFromRun()
  }

  restoreFromRun() {
    const run = this.store.getState().run
    if (!run) return
    const saved = run.world2d
    const inSolitary = run.player.flags.solitaryMonths > 0
    this.prevSolitaryMonths = run.player.flags.solitaryMonths
    this.badges = syncBadgeRunSeed(this.badges, run.seed)
    saveBadgeState(this.storage, this.badges)

    if (saved && saved.mapId === 'VN_PRISON_V1') {
      this.playerX = Number.isFinite(saved.tx) && saved.tx >= 2 && saved.tx < MAP_WIDTH - 2 ? saved.tx : PLAYER_SPAWN.tx + 0.5
      this.playerY = Number.isFinite(saved.ty) && saved.ty >= 2 && saved.ty < MAP_HEIGHT - 2 ? saved.ty : PLAYER_SPAWN.ty + 0.5
      this.elapsedSec = Math.max(0, Math.min(MONTH_DURATION_SEC, saved.elapsedSec))
      this.stanceSec = {
        HARD_LABOR: Math.max(0, saved.stanceSec.HARD_LABOR ?? 0),
        TRAIN_STUDY: Math.max(0, saved.stanceSec.TRAIN_STUDY ?? 0),
        SOCIALIZE: Math.max(0, saved.stanceSec.SOCIALIZE ?? 0),
        LAY_LOW: Math.max(0, saved.stanceSec.LAY_LOW ?? 0),
      }
      this.fog = restoreFogFromMask(saved.exploredMaskB64, Math.floor(this.playerX), Math.floor(this.playerY))
      this.seenZoneToasts = new Set(saved.seenZoneToasts ?? [])
      this.collectedSpotIds = new Set(saved.collectedSpotIds ?? [])
    } else {
      this.playerX = PLAYER_SPAWN.tx + 0.5
      this.playerY = PLAYER_SPAWN.ty + 0.5
      this.elapsedSec = 0
      this.stanceSec = zeroStances()
      this.fog = createInitialFog(PLAYER_SPAWN.tx, PLAYER_SPAWN.ty)
      this.seenZoneToasts = new Set()
      this.collectedSpotIds = new Set()
    }
    this.prevElapsedSec = this.elapsedSec

    if (inSolitary && zoneAt(this.playerX, this.playerY) !== 'SOLITARY') {
      this.playerX = SOLITARY_SPAWN.tx + 0.5
      this.playerY = SOLITARY_SPAWN.ty + 0.5
    } else if (isTileBlocked(this.grid, Math.floor(this.playerX), Math.floor(this.playerY), inSolitary)) {
      const safe = inSolitary ? SOLITARY_SPAWN : PLAYER_SPAWN
      this.playerX = safe.tx + 0.5
      this.playerY = safe.ty + 0.5
    }
    this.lastTileX = Math.floor(this.playerX)
    this.lastTileY = Math.floor(this.playerY)
    this.lastZone = zoneAt(this.playerX, this.playerY) ?? 'CELL_BLOCK'
    this.prevPendingPriority = run.pending ? (eventById(run.pending)?.priority ?? null) : null
    if (run.player.status === 'IN_PRISON') {
      this.discoverySpots = generateDiscoverySpots(run.seed, run.currentMonth, inSolitary)
    }
    this.recordBadgeProgress({ zone: this.lastZone })
    updateFogVisibility(this.fog, this.lastTileX, this.lastTileY)
    this.minimapDirty = true
    this.emitHud(true)
  }

  getWorld2DState(): World2DState {
    return {
      mapId: 'VN_PRISON_V1',
      tx: round2(this.playerX),
      ty: round2(this.playerY),
      elapsedSec: round2(Math.min(MONTH_DURATION_SEC, Math.max(0, this.elapsedSec))),
      stanceSec: {
        HARD_LABOR: round2(this.stanceSec.HARD_LABOR),
        TRAIN_STUDY: round2(this.stanceSec.TRAIN_STUDY),
        SOCIALIZE: round2(this.stanceSec.SOCIALIZE),
        LAY_LOW: round2(this.stanceSec.LAY_LOW),
      },
      exploredMaskB64: encodeExploredMaskB64(this.fog),
      ...(this.seenZoneToasts.size > 0 ? { seenZoneToasts: Array.from(this.seenZoneToasts) } : {}),
      ...(this.collectedSpotIds.size > 0 ? { collectedSpotIds: Array.from(this.collectedSpotIds) } : {}),
    }
  }

  flushWorld2D() {
    this.pendingSaveAtMs = null
    if (this.store.getState().run) this.store.getState().syncWorld2D(this.getWorld2DState())
  }

  private pushToast(msg: string) {
    if (!msg) return
    if (this.activitySession) {
      this.queuedToasts.push(msg)
      return
    }
    this.toast = msg
  }

  private flushQueuedToast() {
    if (!this.activitySession && this.queuedToasts.length > 0) {
      this.toast = this.queuedToasts.shift()!
    }
  }

  private recordBadgeProgress(ctx: { zone?: ZoneId; talkedNpc?: NpcId; completedStance?: Stance; cleanMonths?: number }) {
    const res = evaluateBadges(this.badges, ctx)
    if (res.state === this.badges) return
    this.badges = res.state
    saveBadgeState(this.storage, this.badges)
    if (res.newlyUnlocked.length > 0) {
      const title = BADGE_DEFINITIONS.find(b => b.id === res.newlyUnlocked[0])?.title ?? res.newlyUnlocked[0]!
      const msg = `Mở khóa huy hiệu: ${title}!`
      this.pushToast(msg)
      this.announcement = msg
    }
  }

  private markZoneEntered(zone: ZoneId): boolean {
    this.lastZone = zone
    this.announcement = `Khu vực: ${ZONE_BY_ID[zone].label}`
    this.recordBadgeProgress({ zone })
    if (!this.seenZoneToasts.has(zone)) {
      this.seenZoneToasts.add(zone)
      this.pushToast(ZONE_INTRO_TOASTS[zone])
      return true
    }
    return false
  }

  private clearPath() {
    this.path = []
    this.goalTile = null
    this.goalNpcId = null
    this.goalPropId = null
    this.goalSpotId = null
    this.repathCount = 0
  }

  private hasBlockingState(): boolean {
    const s = this.store.getState()
    return Boolean(!s.run || s.run.ending || s.run.pending || s.run.pendingReflection || s.lastOutcome || this.exitToClassic)
  }

  private isOtherModalOpen(): boolean {
    const s = this.store.getState()
    return Boolean(
      this.eventModalOpen || s.run?.pendingReflection || s.lastOutcome ||
      this.dialogueNpcId || this.propDialogue || this.canteenOpen || this.fullMapOpen,
    )
  }

  private isAnyModalOpen(): boolean {
    return this.isOtherModalOpen() || Boolean(this.activitySession)
  }

  private getSkipTargetStance(run: Run): Stance {
    if (run.player.flags.solitaryMonths > 0) return 'LAY_LOW'
    return computeDominantStance(this.stanceSec, this.lastStance)
  }

  getNpcs(): NpcPlacement[] {
    const run = this.store.getState().run
    if (!run) return []
    return getNpcRoster(run, this.elapsedSec, run.pending ? eventById(run.pending) ?? null : null)
  }

  getActiveSpots(): DiscoverySpot[] {
    return this.discoverySpots.filter(s => !this.collectedSpotIds.has(s.id))
  }

  private findNearbyNpc(npcs: NpcPlacement[]): NpcPlacement | null {
    let best: NpcPlacement | null = null, bestDist = INTERACT_DISTANCE
    for (const n of npcs) {
      const d = Math.hypot(n.tx + 0.5 - this.playerX, n.ty + 0.5 - this.playerY)
      if (d <= bestDist) { bestDist = d; best = n }
    }
    return best
  }

  private currentZone(): ZoneId { return zoneAt(this.playerX, this.playerY) ?? this.lastZone }
  private isNearBed(): boolean { return Math.hypot(PLAYER_BED.tx + 0.5 - this.playerX, PLAYER_BED.ty + 0.5 - this.playerY) <= BED_LAY_LOW_RADIUS }

  private placePlayerAtTile(tx: number, ty: number) {
    this.playerX = tx + 0.5
    this.playerY = ty + 0.5
    this.lastTileX = tx
    this.lastTileY = ty
    this.lastZone = zoneAt(tx, ty) ?? this.lastZone
    updateFogVisibility(this.fog, tx, ty)
    this.minimapDirty = true
  }

  private triggerExitToClassic(reason: string) {
    if (this.exitToClassic) return
    this.clearPath()
    this.fastForwarding = false
    this.activitySession = null
    this.flushWorld2D()
    this.store.getState().setClockOwner('classic')
    this.exitToClassic = true
    this.exitToast = reason
    this.emitHud(true)
  }

  /** Only adds deltaSec to elapsedSec and clamps to 59.9 when blocked; never steps the month. */
  advanceClock(deltaSec: number) {
    if (deltaSec <= 0) return
    this.elapsedSec += deltaSec
    if (this.hasBlockingState() && this.elapsedSec > 59.9) {
      this.elapsedSec = 59.9
    }
  }

  /** Idempotent month commit; intentionally ignores isPaused so activities & skip can complete months. */
  tryStepMonth(source: 'tick' | 'activity' | 'skip' = 'tick'): boolean {
    if (this.elapsedSec < MONTH_DURATION_SEC) return false
    if (this.isAdvancing) return false
    const state = this.store.getState()
    const run = state.run
    if (!run || run.ending || run.pending || run.pendingReflection || state.lastOutcome) {
      this.elapsedSec = Math.min(this.elapsedSec, 59.9)
      this.fastForwarding = false
      this.pushToast('Xử lý sự kiện hiện tại trước khi qua tháng.')
      this.emitHud(true)
      return false
    }

    try {
      this.isAdvancing = true
      const wasPaused = this.isPaused
      const dominant = run.player.flags.solitaryMonths > 0
        ? 'LAY_LOW'
        : computeDominantStance(this.stanceSec, this.lastStance)

      this.store.getState().stepMonth(dominant)
      const next = this.store.getState().run

      this.elapsedSec = 0
      this.prevElapsedSec = 0
      this.stanceSec = zeroStances()
      this.lastStance = null
      this.isPaused = false
      this.pausedSec = 0
      this.fastForwarding = false
      this.activitySession = null
      this.autoOpenedPendingKey = null
      this.collectedSpotIds.clear()
      this.minimapDirty = true

      if (!next) return false
      this.recordBadgeProgress({ completedStance: dominant, cleanMonths: next.player.cleanMonths })
      const resumedMsg = wasPaused && source !== 'skip' ? 'Tháng mới — đồng hồ chạy 1x.' : ''
      const reasonMsg = next.pauseReason && next.pauseReason !== 'Bạn đã tạm dừng.' ? next.pauseReason : ''
      if (resumedMsg && reasonMsg) this.pushToast(`${resumedMsg} ${reasonMsg}`)
      else if (resumedMsg || reasonMsg) this.pushToast(resumedMsg || reasonMsg)
      if (next.pending) {
        this.announcement = 'Có sự kiện mới cần xử lý.'
      }
      // Check RELEASED before generating next month's discovery spots.
      if (next.player.status === 'RELEASED') {
        this.triggerExitToClassic('Bạn đã mãn hạn — phần hậu phóng thích tiếp tục ở chế độ Cổ điển.')
        return true
      }
      this.discoverySpots = generateDiscoverySpots(next.seed, next.currentMonth, next.player.flags.solitaryMonths > 0)
      this.flushWorld2D()
      this.emitHud(true)
      return true
    } finally {
      this.isAdvancing = false
    }
  }

  setKeys(keys: Partial<InputKeys>) {
    this.keys = { ...this.keys, ...keys }
    if (keys.up || keys.down || keys.left || keys.right) {
      this.clearPath()
      this.fastForwarding = false
      if (this.activitySession) this.cancelActivity()
    }
  }

  setPaused(paused: boolean) {
    if (this.activitySession) return
    this.isPaused = paused
    if (!paused) this.pausedSec = 0
    this.emitHud(true)
  }

  togglePause() { this.setPaused(!this.isPaused) }

  setSpeedMultiplier(mult: 1 | 2 | 4) {
    if (this.activitySession) return
    this.speedMultiplier = mult
    this.isPaused = false
    this.pausedSec = 0
    this.emitHud(true)
  }

  setTabHidden(hidden: boolean) { this.tabHidden = hidden; this.emitHud(false) }
  dismissToast() { this.toast = ''; this.emitHud(false) }
  closeDialogue() { this.dialogueNpcId = null; this.propDialogue = null; this.emitHud(true) }
  closeEventModal() { this.eventModalOpen = false; this.emitHud(true) }

  setFullMapOpen(open: boolean) {
    if (open) { this.clearPath(); this.fastForwarding = false }
    this.fullMapOpen = open
    this.emitHud(true)
  }
  toggleFullMap() { if (!this.activitySession) this.setFullMapOpen(!this.fullMapOpen) }

  openCanteen(tab: PurchaseCategory = 'canteen', onlyAction: Purchase | null = null) {
    this.dialogueNpcId = null
    this.propDialogue = null
    this.activitySession = null
    this.clearPath()
    this.fastForwarding = false
    this.canteenTab = tab
    this.canteenOnlyAction = onlyAction
    this.canteenOpen = true
    this.emitHud(true)
  }
  closeCanteen() { this.canteenOpen = false; this.canteenOnlyAction = null; this.emitHud(true) }
  openSolitaryLawyer() { this.openCanteen('canteen', 'lawyer') }

  openSolitaryPendingEvent() {
    const run = this.store.getState().run
    if (!run?.pending) return
    this.dialogueNpcId = null
    this.propDialogue = null
    this.canteenOpen = false
    this.activitySession = null
    this.clearPath()
    this.fastForwarding = false
    this.eventModalOpen = true
    this.autoOpenedPendingKey = `${run.currentMonth}:${run.pending}`
    this.emitHud(true)
  }

  /** Opens one of the 4 short interactive activities; permitted even while Pause is active. */
  openActivity(stance: Stance): boolean {
    const run = this.store.getState().run
    if (!run || run.ending || this.exitToClassic || this.isOtherModalOpen() || this.activitySession) return false
    const inSolitary = run.player.flags.solitaryMonths > 0
    if (inSolitary && stance !== 'LAY_LOW') return false
    const zone = this.currentZone()
    if (!ZONE_ACTIVITIES[zone].includes(stance)) return false

    this.clearPath()
    this.fastForwarding = false
    if (stance === 'HARD_LABOR') {
      this.activitySession = createTimingActivity()
    } else if (stance === 'TRAIN_STUDY') {
      this.quizAttempt++
      this.activitySession = createQuizActivity(run.seed, run.currentMonth, this.quizAttempt)
    } else if (stance === 'SOCIALIZE') {
      const npcId: 'cellmate' | 'cellBoss' = zone === 'COURTYARD' ? 'cellBoss' : 'cellmate'
      this.activitySession = createSocializeActivity(npcId)
    } else {
      this.activitySession = createLayLowActivity(inSolitary)
    }
    this.emitHud(true)
    return true
  }

  toggleZonePrimaryActivity(): boolean {
    if (this.activitySession) return false
    const z = this.currentZone()
    if (z === 'WORKSHOP') return this.openActivity('HARD_LABOR')
    if (z === 'LIBRARY') return this.openActivity('TRAIN_STUDY')
    if (z === 'COURTYARD') return this.openActivity('SOCIALIZE')
    if (z === 'SOLITARY') return this.openActivity('LAY_LOW')
    if (z === 'CELL_BLOCK') return this.openActivity(this.isNearBed() ? 'LAY_LOW' : 'SOCIALIZE')
    return false
  }

  cancelActivity() {
    if (!this.activitySession) return
    this.activitySession = null
    this.flushQueuedToast()
    this.emitHud(true)
  }

  private completeActivity(stance: Stance, opts?: { napDim?: boolean; noteToast?: string }) {
    this.activitySession = null
    if (opts?.noteToast) this.toast = opts.noteToast
    else this.flushQueuedToast()

    this.advanceClock(ACTIVITY_BONUS_SEC)
    this.stanceSec[stance] += ACTIVITY_BONUS_SEC
    this.lastStance = stance
    if (opts?.napDim) this.napDimAgeSec = 0
    this.tryStepMonth('activity')
    this.emitHud(true)
  }

  hitWorkshopTiming(reducedMotion = false): { hit: boolean; completed: boolean } {
    if (this.activitySession?.kind !== 'HARD_LABOR') return { hit: false, completed: false }
    const res = hitTimingActivity(this.activitySession, reducedMotion)
    this.activitySession = res.state
    if (res.completed) this.completeActivity('HARD_LABOR')
    else this.emitHud(true)
    return { hit: res.hit, completed: res.completed }
  }

  selectQuizTerm(termId: string) {
    if (this.activitySession?.kind !== 'TRAIN_STUDY') return
    if (this.activitySession.matchedIds.includes(termId)) return
    this.activitySession = { ...this.activitySession, selectedTermId: termId, wrongFlash: false }
    this.emitHud(true)
  }

  selectQuizDef(defId: string): boolean {
    if (this.activitySession?.kind !== 'TRAIN_STUDY' || !this.activitySession.selectedTermId) return false
    const res = tryMatchQuizPair(this.activitySession, this.activitySession.selectedTermId, defId)
    this.activitySession = res.state
    if (res.completed) this.completeActivity('TRAIN_STUDY')
    else this.emitHud(true)
    return res.matched
  }

  chooseSocializeTopic(topicId: SocializeTopicId) {
    if (this.activitySession?.kind !== 'SOCIALIZE') return
    const run = this.store.getState().run
    const rel = run?.player.relationships?.[this.activitySession.npcId] ?? 0
    this.activitySession = {
      ...this.activitySession,
      selectedTopic: topicId,
      replyText: getSocializeReply(this.activitySession.npcId, topicId, rel),
    }
    this.emitHud(true)
  }

  finishSocialize() {
    if (this.activitySession?.kind !== 'SOCIALIZE') return
    this.completeActivity('SOCIALIZE')
  }

  doInstantLayLow() {
    if (this.activitySession?.kind !== 'LAY_LOW') return
    this.completeActivity('LAY_LOW', { napDim: true })
  }

  sleepUntilEndOfMonth(): boolean {
    this.activitySession = null
    this.flushQueuedToast()
    return this.triggerFastForward('LAY_LOW')
  }

  triggerFastForward(forcedStance?: Stance): boolean {
    const run = this.store.getState().run
    if (!run || this.hasBlockingState() || this.isAdvancing || this.elapsedSec >= MONTH_DURATION_SEC || (this.activitySession && !forcedStance)) {
      this.pushToast('Xử lý sự kiện hiện tại trước khi qua tháng.')
      this.emitHud(true)
      return false
    }
    this.dialogueNpcId = null
    this.propDialogue = null
    this.canteenOpen = false
    this.fullMapOpen = false
    this.clearPath()
    this.ffTargetStance = forcedStance ?? this.getSkipTargetStance(run)
    this.lastStance = this.ffTargetStance
    this.ffStartElapsed = this.elapsedSec
    this.ffRemainingSec = FAST_FORWARD_ANIM_SEC
    this.fastForwarding = true
    this.emitHud(true)
    return true
  }

  interactWithProp(prop: InteractivePropDef): boolean {
    const run = this.store.getState().run
    if (!run || run.ending || this.exitToClassic) return false
    this.clearPath()
    this.fastForwarding = false
    this.dialogueNpcId = null
    if (prop.action === 'instructions') this.onOpenInstructions?.()
    else this.propDialogue = { title: prop.flavorTitle ?? prop.label, text: prop.flavorText ?? '' }
    this.emitHud(true)
    return true
  }

  collectDiscoverySpot(spot: DiscoverySpot): boolean {
    const run = this.store.getState().run
    if (!run || run.ending || this.exitToClassic || this.collectedSpotIds.has(spot.id)) return false
    this.clearPath()
    this.fastForwarding = false
    this.dialogueNpcId = null
    this.collectedSpotIds.add(spot.id)
    this.propDialogue = { title: spot.title, text: spot.text }
    this.announcement = `Đã thu thập: ${spot.title}`
    this.flushWorld2D()
    this.emitHud(true)
    return true
  }

  clickWorldTile(tx: number, ty: number, nowMs = this.now()): boolean {
    const run = this.store.getState().run
    if (!run || run.ending || this.exitToClassic || this.isAnyModalOpen()) return false
    const ix = Math.floor(tx), iy = Math.floor(ty)
    if (ix < 0 || ix >= MAP_WIDTH || iy < 0 || iy >= MAP_HEIGHT) return false
    this.clearPath()
    this.fastForwarding = false

    const solitaryLocked = run.player.flags.solitaryMonths > 0
    const npcs = this.getNpcs()
    const clickedNpc = npcs.find(n => Math.floor(n.tx) === ix && Math.floor(n.ty) === iy)
      ?? npcs.find(n => Math.hypot(n.tx + 0.5 - tx, n.ty + 0.5 - ty) <= 0.9)
    const clickedSpot = !clickedNpc ? findDiscoverySpotAt(this.discoverySpots, this.collectedSpotIds, ix, iy) : null
    const clickedProp = !clickedNpc && !clickedSpot ? findInteractivePropAt(ix, iy) : null

    let goal: TilePoint = { tx: ix, ty: iy }
    if (clickedNpc) {
      if (Math.hypot(clickedNpc.tx + 0.5 - this.playerX, clickedNpc.ty + 0.5 - this.playerY) <= INTERACT_DISTANCE) {
        return this.interactWithNpc(clickedNpc.id)
      }
      const near = findNearestWalkableTile(clickedNpc, { tx: this.playerX, ty: this.playerY }, this.grid, solitaryLocked, this.fog)
      if (!near) { this.pushToast('Đường bị chặn.'); this.emitHud(true); return false }
      goal = near
    } else if (clickedSpot) {
      if (Math.hypot(clickedSpot.tx + 0.5 - this.playerX, clickedSpot.ty + 0.5 - this.playerY) <= INTERACT_DISTANCE) {
        return this.collectDiscoverySpot(clickedSpot)
      }
      goal = { tx: clickedSpot.tx, ty: clickedSpot.ty }
    } else if (clickedProp) {
      const cx = (clickedProp.x1 + clickedProp.x2 + 1) / 2, cy = (clickedProp.y1 + clickedProp.y2 + 1) / 2
      if (Math.hypot(cx - this.playerX, cy - this.playerY) <= INTERACT_DISTANCE + 0.4) {
        return this.interactWithProp(clickedProp)
      }
      const near = findNearestWalkableTile({ tx: ix, ty: iy }, { tx: this.playerX, ty: this.playerY }, this.grid, solitaryLocked, this.fog)
      if (!near) { this.pushToast('Đường bị chặn.'); this.emitHud(true); return false }
      goal = near
    }

    const path = findPath({ tx: Math.floor(this.playerX), ty: Math.floor(this.playerY) }, goal, this.grid, { fog: this.fog, solitaryLocked })
    if (!path) { this.pushToast('Đường bị chặn.'); this.emitHud(true); return false }
    this.path = path
    this.goalTile = goal
    this.goalNpcId = clickedNpc?.id ?? null
    this.goalSpotId = clickedSpot?.id ?? null
    this.goalPropId = clickedProp?.id ?? null
    this.repathCount = 0
    this.lastRepathMs = nowMs
    this.clickPing = { tx: clickedNpc?.tx ?? ix, ty: clickedNpc?.ty ?? iy, ageSec: 0 }
    return true
  }

  clickMinimapTile(tx: number, ty: number, nowMs = this.now()) { return this.clickWorldTile(tx, ty, nowMs) }

  interactNearest(): boolean {
    const near = this.findNearbyNpc(this.getNpcs())
    if (near) return this.interactWithNpc(near.id)
    const spot = findNearbyDiscoverySpot(this.discoverySpots, this.collectedSpotIds, this.playerX, this.playerY, INTERACT_DISTANCE)
    if (spot) return this.collectDiscoverySpot(spot)
    const prop = findNearbyInteractiveProp(this.playerX, this.playerY, INTERACT_DISTANCE)
    return prop ? this.interactWithProp(prop) : false
  }

  interactWithNpc(npcId: NpcId): boolean {
    const run = this.store.getState().run
    const npc = this.getNpcs().find(n => n.id === npcId)
    if (!run || run.ending || this.exitToClassic || !npc) return false
    this.clearPath()
    this.fastForwarding = false
    this.propDialogue = null
    this.recordBadgeProgress({ talkedNpc: npcId })
    if (npc.hasPending && run.pending) {
      this.dialogueNpcId = null
      this.canteenOpen = false
      this.eventModalOpen = true
      this.autoOpenedPendingKey = `${run.currentMonth}:${run.pending}`
    } else {
      this.dialogueNpcId = npcId
    }
    this.emitHud(true)
    return true
  }

  fastTravelToZone(zoneId: ZoneId): boolean {
    const run = this.store.getState().run
    if (!run || run.ending || this.exitToClassic || this.activitySession || (this.isOtherModalOpen() && !this.fullMapOpen)) return false
    if (run.player.flags.solitaryMonths > 0) {
      this.pushToast('Đang bị biệt giam — không thể di chuyển nhanh.')
      this.emitHud(true)
      return false
    }
    if (!isZoneUnlocked(this.fog, zoneId)) {
      this.pushToast('Khu vực này chưa được khám phá.')
      this.emitHud(true)
      return false
    }
    const anchor = ZONE_BY_ID[zoneId].anchor
    this.fullMapOpen = false
    this.clearPath()
    this.fastForwarding = false
    this.placePlayerAtTile(anchor.tx, anchor.ty)
    this.markZoneEntered(zoneId)
    this.flushWorld2D()
    this.emitHud(true)
    return true
  }

  private stepAutoWalk(dt: number, solitaryLocked: boolean, nowMs: number): boolean {
    if (this.path.length === 0) return false
    const node = this.path[0]!
    if (isTileBlocked(this.grid, node.tx, node.ty, solitaryLocked)) {
      if (this.goalTile && this.repathCount < MAX_REPATHS_PER_GOAL) {
        if (nowMs - this.lastRepathMs >= REPATH_COOLDOWN_MS) {
          this.repathCount++
          this.lastRepathMs = nowMs
          const newPath = findPath({ tx: Math.floor(this.playerX), ty: Math.floor(this.playerY) }, this.goalTile, this.grid, { fog: this.fog, solitaryLocked })
          if (newPath && newPath.length > 0) { this.path = newPath; return this.stepAutoWalk(dt, solitaryLocked, nowMs) }
          this.clearPath()
          this.pushToast('Đường bị chặn.')
          this.emitHud(true)
        }
        return false
      }
      this.clearPath()
      this.pushToast('Đường bị chặn.')
      this.emitHud(true)
      return false
    }

    const dx = node.tx + 0.5 - this.playerX, dy = node.ty + 0.5 - this.playerY
    const dist = Math.hypot(dx, dy), step = WALK_SPEED * dt
    if (dist <= step) {
      this.playerX = node.tx + 0.5
      this.playerY = node.ty + 0.5
      this.path.shift()
    } else {
      const m = moveWithCollision(this.playerX, this.playerY, (dx / dist) * step, (dy / dist) * step, this.grid, solitaryLocked)
      this.playerX = m.x
      this.playerY = m.y
    }
    if (this.path.length === 0 && this.goalNpcId) {
      const id = this.goalNpcId; this.clearPath(); this.interactWithNpc(id)
    } else if (this.path.length === 0 && this.goalSpotId) {
      const spot = this.discoverySpots.find(s => s.id === this.goalSpotId)
      this.clearPath()
      if (spot) this.collectDiscoverySpot(spot)
    } else if (this.path.length === 0 && this.goalPropId) {
      const propId = this.goalPropId; this.clearPath()
      const prop = findNearbyInteractiveProp(this.playerX, this.playerY, INTERACT_DISTANCE + 1)
      if (prop && prop.id === propId) this.interactWithProp(prop)
    } else if (this.path.length === 0) {
      this.goalTile = null
      this.pendingSaveAtMs = nowMs + SAVE_DEBOUNCE_MS
    }
    return true
  }

  tick(rawDt: number, nowMs = this.now()) {
    const dt = Math.max(0, Math.min(0.05, rawDt))
    const run = this.store.getState().run
    if (!run || this.exitToClassic) return
    if (run.player.status === 'RELEASED') {
      this.triggerExitToClassic('Bạn đã mãn hạn — phần hậu phóng thích tiếp tục ở chế độ Cổ điển.')
      return
    }

    const solitaryMonths = run.player.flags.solitaryMonths
    if (this.prevSolitaryMonths === 0 && solitaryMonths > 0) this.pendingSolitaryTeleport = true
    this.prevSolitaryMonths = solitaryMonths
    if (this.pendingSolitaryTeleport && !this.isAnyModalOpen()) {
      this.pendingSolitaryTeleport = false
      this.clearPath()
      this.fastForwarding = false
      this.dialogueNpcId = null
      this.propDialogue = null
      this.canteenOpen = false
      this.canteenOnlyAction = null
      this.placePlayerAtTile(SOLITARY_SPAWN.tx, SOLITARY_SPAWN.ty)
      this.discoverySpots = generateDiscoverySpots(run.seed, run.currentMonth, true)
      this.announcement = 'Bạn đã bị chuyển vào Khu biệt giam.'
      this.pushToast('Bạn bị phạt biệt giam. Chỉ có thể viết đơn khiếu nại hoặc gọi luật sư.')
      this.flushWorld2D()
      this.emitHud(true)
    }

    if (this.clickPing) { this.clickPing.ageSec += dt; if (this.clickPing.ageSec >= 0.45) this.clickPing = null }
    if (this.mandatoryPulseAgeSec !== null) { this.mandatoryPulseAgeSec += dt; if (this.mandatoryPulseAgeSec >= 0.5) this.mandatoryPulseAgeSec = null }
    if (this.napDimAgeSec !== null) { this.napDimAgeSec += dt; if (this.napDimAgeSec >= 0.5) this.napDimAgeSec = null }
    if (run.ending) { this.emitHud(false); return }
    if (this.eventModalOpen && !run.pending) this.eventModalOpen = false

    const pendingKey = run.pending ? `${run.currentMonth}:${run.pending}` : ''
    const nextPriority = run.pending ? (eventById(run.pending)?.priority ?? null) : null
    if (pendingKey !== this.lastPendingKey) { this.lastPendingKey = pendingKey; this.minimapDirty = true }
    // Trigger pulse on ANY transition into MANDATORY (stepMonth, choose, submitReflection).
    if (this.prevPendingPriority !== 'MANDATORY' && nextPriority === 'MANDATORY') {
      this.mandatoryPulseAgeSec = 0
    }
    this.prevPendingPriority = nextPriority

    if (this.pendingSaveAtMs !== null && nowMs >= this.pendingSaveAtMs) this.flushWorld2D()

    // Timing bar minigame ticks via clamped dt while tab is visible.
    if (this.activitySession?.kind === 'HARD_LABOR' && !this.tabHidden) {
      const res = tickTimingActivity(this.activitySession, dt)
      this.activitySession = res.state
      if (res.completed) {
        this.completeActivity('HARD_LABOR', { noteToast: 'Hoàn thành tự động do hết giờ.' })
      } else {
        this.emitHud(false)
      }
      return
    }

    const modalBlocked = this.isAnyModalOpen() || this.tabHidden
    if (this.fastForwarding) {
      if (this.hasBlockingState() || this.tabHidden) {
        this.fastForwarding = false
        this.elapsedSec = Math.min(this.elapsedSec, 59.9)
        if (run.pending) this.pushToast('Có sự kiện phát sinh — hãy xử lý trước khi qua tháng.')
        this.emitHud(true)
        return
      }
      this.ffRemainingSec -= dt
      const p = Math.min(1, 1 - Math.max(0, this.ffRemainingSec) / FAST_FORWARD_ANIM_SEC)
      const nextElapsed = this.ffStartElapsed + (MONTH_DURATION_SEC - this.ffStartElapsed) * p
      this.stanceSec[this.ffTargetStance] += Math.max(0, nextElapsed - this.elapsedSec)
      this.elapsedSec = nextElapsed
      if (this.ffRemainingSec <= 0 || this.elapsedSec >= MONTH_DURATION_SEC) {
        this.elapsedSec = MONTH_DURATION_SEC
        this.fastForwarding = false
        this.tryStepMonth('skip')
      } else this.emitHud(false)
      return
    }

    const solitaryLocked = solitaryMonths > 0
    let moved = false
    if (!modalBlocked) {
      const ix = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0)
      const iy = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0)
      if (ix !== 0 || iy !== 0) {
        const len = Math.hypot(ix, iy)
        const m = moveWithCollision(this.playerX, this.playerY, (ix / len) * WALK_SPEED * dt, (iy / len) * WALK_SPEED * dt, this.grid, solitaryLocked)
        moved = m.x !== this.playerX || m.y !== this.playerY
        this.playerX = m.x
        this.playerY = m.y
        this.pendingSaveAtMs = nowMs + SAVE_DEBOUNCE_MS
      } else if (this.path.length > 0) {
        moved = this.stepAutoWalk(dt, solitaryLocked, nowMs)
      }
    }

    if (moved) {
      this.walkPhase += dt * 10
      const tx = Math.floor(this.playerX), ty = Math.floor(this.playerY)
      if (tx !== this.lastTileX || ty !== this.lastTileY) {
        this.lastTileX = tx
        this.lastTileY = ty
        const { newlyExplored } = updateFogVisibility(this.fog, tx, ty)
        const newZone = zoneAt(tx, ty)
        if (newZone && newZone !== this.lastZone) {
          const firstVisit = this.markZoneEntered(newZone)
          if (newlyExplored || firstVisit) this.flushWorld2D()
          else this.pendingSaveAtMs = nowMs + SAVE_DEBOUNCE_MS
        } else if (newlyExplored) {
          this.pendingSaveAtMs = nowMs + SAVE_DEBOUNCE_MS
        }
      }
      this.minimapDirty = true
    }

    const pendingNpc = this.getNpcs().find(n => n.hasPending) ?? null
    if (!modalBlocked && run.pending && pendingNpc && this.autoOpenedPendingKey !== pendingKey) {
      if (Math.hypot(pendingNpc.tx + 0.5 - this.playerX, pendingNpc.ty + 0.5 - this.playerY) <= INTERACT_DISTANCE) {
        this.autoOpenedPendingKey = pendingKey
        this.clearPath()
        this.eventModalOpen = true
        this.emitHud(true)
        return
      }
    }

    // Phase 5 auto-flow: advances ONLY elapsedSec (never stanceSec); pauses on modals, tab hidden, or manual Pause.
    if (!modalBlocked && !this.isPaused) {
      this.pausedSec = 0
      this.advanceClock(dt * this.speedMultiplier)
      this.tryStepMonth('tick')
    } else if (!modalBlocked && this.isPaused) {
      this.pausedSec += dt
    }

    const shiftEnd = NPC_SHIFT_START_SEC + NPC_SHIFT_WALK_SEC
    const crossedShift = (this.prevElapsedSec < NPC_SHIFT_START_SEC && this.elapsedSec >= NPC_SHIFT_START_SEC)
      || (this.prevElapsedSec < shiftEnd && this.elapsedSec >= shiftEnd)
      || (this.elapsedSec >= NPC_SHIFT_START_SEC && this.elapsedSec < shiftEnd && this.elapsedSec !== this.prevElapsedSec)
    if (crossedShift) this.minimapDirty = true
    this.prevElapsedSec = this.elapsedSec

    this.emitHud(false)
  }

  getHudSnapshot(): HudSnapshot {
    const run = this.store.getState().run
    const zone = this.currentZone()
    const npcs = this.getNpcs()
    const nearbyNpc = this.findNearbyNpc(npcs)
    const nearbySpot = nearbyNpc ? null : findNearbyDiscoverySpot(this.discoverySpots, this.collectedSpotIds, this.playerX, this.playerY, INTERACT_DISTANCE)
    const nearbyProp = (nearbyNpc || nearbySpot) ? null : findNearbyInteractiveProp(this.playerX, this.playerY, INTERACT_DISTANCE)
    const dominantStance = computeDominantStance(this.stanceSec, this.lastStance)
    const skipTargetStance = run ? this.getSkipTargetStance(run) : 'LAY_LOW'
    return {
      elapsedSecInt: Math.floor(Math.min(MONTH_DURATION_SEC, this.elapsedSec)),
      elapsedSec: Math.min(MONTH_DURATION_SEC, this.elapsedSec),
      stanceSec: { ...this.stanceSec },
      dominantStance,
      skipTargetStance,
      isPaused: this.isPaused,
      speedMultiplier: this.speedMultiplier,
      fastForwarding: this.fastForwarding,
      isAdvancing: this.isAdvancing,
      activitySession: this.activitySession,
      zone,
      zoneLabel: ZONE_BY_ID[zone].label,
      inSolitary: Boolean(run && run.player.flags.solitaryMonths > 0),
      nearBed: this.isNearBed(),
      nearbyNpc, nearbyProp, nearbySpot,
      pendingNpc: npcs.find(n => n.hasPending) ?? null,
      dialogueNpcId: this.dialogueNpcId,
      propDialogue: this.propDialogue,
      canteenOpen: this.canteenOpen,
      canteenTab: this.canteenTab,
      canteenCategories: this.canteenTab === 'canteen' ? ['canteen'] : ['inmate', 'black_market'],
      canteenOnlyAction: this.canteenOnlyAction,
      eventModalOpen: this.eventModalOpen,
      fullMapOpen: this.fullMapOpen,
      toast: this.toast,
      idleReminder: Boolean((this.elapsedSec >= 59.9 && run?.pending) || (this.isPaused && this.pausedSec >= PAUSED_REMINDER_SEC)),
      unlockedZones: ZONES.filter(z => isZoneUnlocked(this.fog, z.id)).map(z => z.id),
      unlockedBadges: [...this.badges.unlocked],
      weather: run ? getMonthlyWeather(run.seed, run.currentMonth) : 'CLEAR',
      canFastForward: !this.hasBlockingState() && !this.isAdvancing && this.elapsedSec < MONTH_DURATION_SEC && !this.activitySession,
      exitToClassic: this.exitToClassic,
      exitToast: this.exitToast,
      announcement: this.announcement,
      isBlockedByModal: this.isAnyModalOpen() || this.tabHidden,
    }
  }

  getRenderState(): RenderState {
    const run = this.store.getState().run
    return {
      playerX: this.playerX, playerY: this.playerY,
      isMoving: this.keys.up || this.keys.down || this.keys.left || this.keys.right || this.path.length > 0,
      walkPhase: this.walkPhase,
      elapsedSec: this.elapsedSec,
      weather: run ? getMonthlyWeather(run.seed, run.currentMonth) : 'CLEAR',
      mandatoryPulseAgeSec: this.mandatoryPulseAgeSec,
      napDimAgeSec: this.napDimAgeSec,
      grid: this.grid, fog: this.fog, npcs: this.getNpcs(), discoverySpots: this.getActiveSpots(),
      solitaryLocked: Boolean(run && run.player.flags.solitaryMonths > 0),
      path: this.path, clickPing: this.clickPing, minimapDirty: this.minimapDirty,
    }
  }

  private emitHud(force: boolean) {
    if (!this.onHudChange) return
    const h = this.getHudSnapshot()
    const actKey = h.activitySession
      ? (h.activitySession.kind === 'HARD_LABOR'
        ? `HL:${h.activitySession.hits}:${Math.floor(h.activitySession.elapsedSec)}`
        : h.activitySession.kind === 'TRAIN_STUDY'
          ? `TS:${h.activitySession.matchedIds.length}:${h.activitySession.selectedTermId ?? ''}:${h.activitySession.wrongFlash ? 1 : 0}`
          : h.activitySession.kind === 'SOCIALIZE'
            ? `SO:${h.activitySession.selectedTopic ?? ''}`
            : `LL:${h.activitySession.inSolitary ? 1 : 0}`)
      : ''
    const key = [
      h.elapsedSecInt, h.dominantStance, h.skipTargetStance, h.isPaused ? 1 : 0, h.speedMultiplier,
      h.fastForwarding ? 1 : 0, h.isAdvancing ? 1 : 0, actKey,
      h.zone, h.inSolitary ? 1 : 0, h.nearBed ? 1 : 0,
      h.nearbyNpc?.id ?? '', h.nearbyProp?.id ?? '', h.nearbySpot?.id ?? '',
      h.pendingNpc?.id ?? '', h.pendingNpc?.zone ?? '', h.dialogueNpcId ?? '', h.propDialogue?.title ?? '',
      h.canteenOpen ? 1 : 0, h.canteenTab, h.canteenOnlyAction ?? '', h.eventModalOpen ? 1 : 0, h.fullMapOpen ? 1 : 0,
      h.toast, h.idleReminder ? 1 : 0, h.unlockedZones.length, h.unlockedBadges.length,
      h.canFastForward ? 1 : 0, h.exitToClassic ? 1 : 0, h.isBlockedByModal ? 1 : 0,
    ].join('|')
    if (force || key !== this.lastHudKey) { this.lastHudKey = key; this.onHudChange(h) }
  }
}
