import type { LastChoiceOutcome } from '../../../entities/game-session/model/session.ts'
import type { Purchase, PurchaseCategory, Run, Stance, World2DState } from '../../../entities/game-session/model/types.ts'
import type { ActivitySession } from './activities.ts'
import type { FloatingFeedback, MapSpeechBubble } from './activityCoordinator.ts'
import type { BadgeId, WeatherKind } from './atmosphere.ts'
import type { DiscoverySpot } from './discoverySpots.ts'
import type { InteractivePropDef, TilePoint, ZoneId } from './mapVn.ts'
import type { NpcId, NpcPlacement } from './npcMapping.ts'

export const STANCES: readonly Stance[] = ['HARD_LABOR', 'TRAIN_STUDY', 'SOCIALIZE', 'LAY_LOW']

export const zeroStances = (): Record<Stance, number> => ({ HARD_LABOR: 0, TRAIN_STUDY: 0, SOCIALIZE: 0, LAY_LOW: 0 })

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
  studiedFactsCount: number; activityShakeSeq: number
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
  floatingFeedbacks: FloatingFeedback[]; speechBubble: MapSpeechBubble | null
}

export function hudSnapshotKey(h: HudSnapshot, actKey: string): string {
  return [
    h.elapsedSecInt, h.dominantStance, h.skipTargetStance, h.isPaused ? 1 : 0, h.speedMultiplier,
    h.fastForwarding ? 1 : 0, h.isAdvancing ? 1 : 0, actKey, h.studiedFactsCount, h.activityShakeSeq,
    h.zone, h.inSolitary ? 1 : 0, h.nearBed ? 1 : 0,
    h.nearbyNpc?.id ?? '', h.nearbyProp?.id ?? '', h.nearbySpot?.id ?? '',
    h.pendingNpc?.id ?? '', h.pendingNpc?.zone ?? '', h.dialogueNpcId ?? '', h.propDialogue?.title ?? '',
    h.canteenOpen ? 1 : 0, h.canteenTab, h.canteenOnlyAction ?? '', h.eventModalOpen ? 1 : 0, h.fullMapOpen ? 1 : 0,
    h.toast, h.idleReminder ? 1 : 0, h.unlockedZones.length, h.unlockedBadges.length,
    h.canFastForward ? 1 : 0, h.exitToClassic ? 1 : 0, h.isBlockedByModal ? 1 : 0,
  ].join('|')
}
