import type { Stance } from '../../../entities/game-session/model/types.ts'
import type { ZoneId } from './mapVn.ts'
import type { NpcId } from './npcMapping.ts'

export type WeatherKind = 'CLEAR' | 'RAIN' | 'MIST'

/** Pure 32-bit FNV-1a hash (no Math.random / crypto dependency). */
export function fnv1a32(input: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function getDayNightTint(elapsedSec: number): string | null {
  if (elapsedSec < 20) return 'rgba(255, 226, 175, 0.06)'
  if (elapsedSec < 40) return null
  return 'rgba(20, 40, 80, 0.14)'
}

export function getMonthlyWeather(seed: string, month: number): WeatherKind {
  const bucket = fnv1a32(`${seed}:weather:${month}`) % 4
  if (bucket === 2) return 'RAIN'
  if (bucket === 3) return 'MIST'
  return 'CLEAR'
}

export const BADGE_STORAGE_KEY = 'prison_sim_2d_badges_v1'
export type BadgeId = 'EXPLORE_ALL_9' | 'LABOR_STREAK_3' | 'TALK_ALL_10' | 'CLEAN_STREAK_6'

export interface BadgeDef {
  id: BadgeId
  title: string
  description: string
}

export const BADGE_DEFINITIONS: readonly BadgeDef[] = [
  { id: 'EXPLORE_ALL_9', title: 'Thuộc đường', description: 'Đặt chân tới đủ 9 khu vực.' },
  { id: 'LABOR_STREAK_3', title: 'Tay thợ bền bỉ', description: '3 tháng liên tiếp chọn Lao động.' },
  { id: 'TALK_ALL_10', title: 'Thân quen cả trại', description: 'Nói chuyện với đủ 10 NPC.' },
  { id: 'CLEAN_STREAK_6', title: 'Hồ sơ sạch', description: '6 tháng liên tiếp không vi phạm.' },
]

export interface BadgeProgressState {
  unlocked: BadgeId[]
  visitedZones: ZoneId[]
  talkedNpcs: NpcId[]
  laborStreak: number
  studiedFactsCount: number
  runSeed?: string
}

export function emptyBadgeState(): BadgeProgressState {
  return { unlocked: [], visitedZones: [], talkedNpcs: [], laborStreak: 0, studiedFactsCount: 0 }
}

export function loadBadgeState(storage?: Storage): BadgeProgressState {
  if (!storage) return emptyBadgeState()
  try {
    const raw = storage.getItem(BADGE_STORAGE_KEY)
    if (!raw) return emptyBadgeState()
    const parsed = JSON.parse(raw) as Partial<BadgeProgressState>
    return {
      unlocked: Array.isArray(parsed.unlocked) ? parsed.unlocked : [],
      visitedZones: Array.isArray(parsed.visitedZones) ? parsed.visitedZones : [],
      talkedNpcs: Array.isArray(parsed.talkedNpcs) ? parsed.talkedNpcs : [],
      laborStreak: typeof parsed.laborStreak === 'number' && Number.isFinite(parsed.laborStreak) ? parsed.laborStreak : 0,
      studiedFactsCount: typeof parsed.studiedFactsCount === 'number' && Number.isFinite(parsed.studiedFactsCount) ? parsed.studiedFactsCount : 0,
      runSeed: typeof parsed.runSeed === 'string' ? parsed.runSeed : undefined,
    }
  } catch {
    return emptyBadgeState()
  }
}

export function incrementStudiedFacts(prev: BadgeProgressState, delta = 1): BadgeProgressState {
  return { ...prev, studiedFactsCount: prev.studiedFactsCount + delta }
}

export function saveBadgeState(storage: Storage | undefined, state: BadgeProgressState): void {
  if (!storage) return
  try {
    storage.setItem(BADGE_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // ignore storage quota errors
  }
}

export function syncBadgeRunSeed(prev: BadgeProgressState, seed: string): BadgeProgressState {
  if (prev.runSeed === seed) return prev
  return { ...prev, runSeed: seed, laborStreak: 0 }
}

export function evaluateBadges(
  prev: BadgeProgressState,
  ctx: { zone?: ZoneId; talkedNpc?: NpcId; completedStance?: Stance; cleanMonths?: number },
): { state: BadgeProgressState; newlyUnlocked: BadgeId[] } {
  const visitedZones = ctx.zone && !prev.visitedZones.includes(ctx.zone)
    ? [...prev.visitedZones, ctx.zone]
    : prev.visitedZones
  const talkedNpcs = ctx.talkedNpc && !prev.talkedNpcs.includes(ctx.talkedNpc)
    ? [...prev.talkedNpcs, ctx.talkedNpc]
    : prev.talkedNpcs
  const laborStreak = ctx.completedStance === undefined
    ? prev.laborStreak
    : ctx.completedStance === 'HARD_LABOR' ? prev.laborStreak + 1 : 0

  const unlocked = [...prev.unlocked]
  const newlyUnlocked: BadgeId[] = []
  const grant = (id: BadgeId) => {
    if (!unlocked.includes(id)) { unlocked.push(id); newlyUnlocked.push(id) }
  }
  if (visitedZones.length >= 9) grant('EXPLORE_ALL_9')
  if (laborStreak >= 3) grant('LABOR_STREAK_3')
  if (talkedNpcs.length >= 10) grant('TALK_ALL_10')
  if ((ctx.cleanMonths ?? 0) >= 6) grant('CLEAN_STREAK_6')

  return { state: { ...prev, unlocked, visitedZones, talkedNpcs, laborStreak }, newlyUnlocked }
}
