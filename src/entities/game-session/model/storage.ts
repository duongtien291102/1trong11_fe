import { z } from 'zod'
import { crime, eventById, ids } from './catalog.ts'
import { migrateRngState, seedValue } from './random.ts'
import { defaultMeta } from './spawn.ts'
import { defaultArchetypeScores, phaseOf } from './rules.ts'
import type { Actor, AutoCanteenSettings, Meta, Run } from './types.ts'

export const saveKey = 'prison_sim_save_v2_4'
export const metaKey = 'prison_sim_meta_v2_3'
export const historyKey = 'prison_sim_history_v1'
const integer = z.number().int().nonnegative()
const id = z.enum(['US','VN','SV','NO'])
const bounded = z.number().min(0).max(100)
const stats = z.object({ health:bounded,sanity:bounded,rehab:bounded,respect:bounded,funds:z.number() })
const flags = z.object({gangTier:integer.max(3),familySupport:integer.max(3),strikes:integer,solitaryMonths:integer,isSnitch:z.boolean(),isWrongful:z.boolean(),hasInmateContact:z.boolean().optional()})
const ending = z.enum(['REHABILITATED','EXONERATED','KINGPIN','ESCAPED','RECIDIVIST','DECEASED'])
const entry = z.object({month:integer,title:z.string(),text:z.string(),kind:z.enum(['fact','note','month','quarter']).optional(),eventId:z.string().optional(),choice:z.string().optional(),cause:z.string().optional()})
const status = z.union([ending,z.enum(['RELEASED','IN_PRISON'])])
const metaSchema = z.object({isFirstRun:z.boolean(),hasCompletedRun:z.boolean(),unlockedCountries:z.array(id)})
const schedule = z.record(z.string(),integer)
const archetypeScoresSchema = z.object({
  DISCIPLINED: integer,
  PRAGMATIC_SURVIVOR: integer,
  DEFIANT: integer,
  CALCULATING: integer,
})
const actor = z.object({
  countryId:id,id:z.string(),name:z.string(),crimeId:z.string().refine(k => Boolean(crime(k))),stats,flags,status,
  served:integer,postMonth:integer,sentenceTotal:integer.positive(),sentenceRemaining:integer,totalReductionsCount:integer,
  totalReductionRatio:z.number(),reducedMonths:integer,cleanMonths:integer,debtMonths:integer,lawyerBonus:z.number(),
  spentMonth:z.number().int(),majorEvents:z.array(entry),recentEventCooldowns:schedule,rng:integer.max(0xffffffff),
  archetypeScores:archetypeScoresSchema,
})
const reflectionMilestone = z.enum(['INTAKE', 'MONTH_3', 'RELEASE'])
const rngStateSchema = z.object({ seed: integer.max(0xffffffff), counter: integer })
const tagStateSchema = z.object({
  id: z.enum([
    'VIOLENT_REPUTATION','SNITCH_KNOWN','GANG_MEMBER','BETRAYER','RIOT_LEADER',
    'REFORM_EDUCATED','TRUSTED_INMATE','GOOD_CONDUCT','FAMILY_ALIENATED','FORMER_GANG_MEMBER',
  ]),
  sourceEvent: z.string(),
  sourceChoice: z.string(),
  createdAt: integer,
  expiresAt: integer.nullable(),
  intensity: z.union([z.literal(1), z.literal(2), z.literal(3)]),
})
const simulationPhaseSchema = z.enum([
  'WAITING_FOR_STANCE','MONTH_STARTED','SIMULATION_PROCESSING','WAITING_FOR_EVENT_CHOICE',
  'APPLYING_CONSEQUENCES','MONTH_SUMMARY','CHECKING_END_CONDITION','ENDING',
])
const prisonCastSchema = z.object({
  cellBoss: z.string(),
  cellmate: z.string(),
  guard: z.string(),
})
const relationshipsSchema = z.object({
  cellBoss: z.number().min(-10).max(10),
  cellmate: z.number().min(-10).max(10),
  guard: z.number().min(-10).max(10),
})
const pressuresSchema = z.object({
  illness: z.number().min(0).max(100),
  tension: z.number().min(0).max(100),
})
const pendingCauseSchema = z.object({
  originMonth: integer,
  causeText: z.string(),
  sourceEventId: z.string(),
})
const actorWithRng = actor.extend({
  rngState: rngStateSchema.optional(),
  tags: z.array(tagStateSchema).optional(),
  cast: prisonCastSchema.optional(),
  relationships: relationshipsSchema.optional(),
  pressures: pressuresSchema.optional(),
  choiceHistory: z.array(z.string()).optional(),
})
const pendingEffectSchema = z.object({
  id: z.string(),
  triggerMonth: integer,
  effects: z.object({
    stats: z.object({ health: z.number(), sanity: z.number(), rehab: z.number(), respect: z.number(), funds: z.number() }).partial().optional(),
    flags: z.object({
      gangTier: z.number().int(),
      familySupport: z.number().int(),
      strikes: z.number().int(),
      solitaryMonths: z.number().int(),
      isSnitch: z.boolean(),
      isWrongful: z.boolean(),
    }).partial().optional(),
    relationships: z.object({ cellBoss: z.number(), cellmate: z.number(), guard: z.number() }).partial().optional(),
    pressures: z.object({ illness: z.number(), tension: z.number() }).partial().optional(),
    special: z.record(z.string(), z.unknown()).optional(),
  }),
  sourceEventId: z.string(),
  triggerEventId: z.string().optional(),
  causeText: z.string().optional(),
  originMonth: integer.optional(),
})
const autoCanteenSchema = z.object({
  enabled: z.boolean(),
  medicine: z.boolean(),
  medicineBelow: z.number().int().min(10).max(95),
  letter: z.boolean(),
  lawyer: z.boolean(),
  discipline: z.boolean(),
  countrySpecialty1: z.boolean().optional(),
  countrySpecialty2: z.boolean().optional(),
})
const world2dSchema = z.object({
  mapId: z.enum(['VN_PRISON_V1', 'VN_PRISON_V2']),
  tx: z.number().finite(),
  ty: z.number().finite(),
  elapsedSec: z.number().min(0).max(60),
  stanceSec: z.object({
    HARD_LABOR: z.number().min(0),
    TRAIN_STUDY: z.number().min(0),
    SOCIALIZE: z.number().min(0),
    LAY_LOW: z.number().min(0),
  }),
  exploredMaskB64: z.string(),
  seenZoneToasts: z.array(z.enum(['WARD_NORTH', 'VISITATION', 'LIBRARY', 'CELL_BLOCK', 'COURTYARD', 'WORKSHOP', 'SOLITARY', 'CANTEEN', 'INFIRMARY_ALLEY'])).optional(),
  collectedSpotIds: z.array(z.string()).optional(),
})
const runSchema = z.object({
  version:z.literal('2.4'),seed:z.string(),meta:metaSchema,settings:z.object({showRealWorldFacts:z.boolean(),autoCanteen:autoCanteenSchema.optional()}),
  player:actorWithRng,npcs:z.array(actorWithRng).length(3),currentMonth:integer,currentStance:z.enum(['HARD_LABOR','TRAIN_STUDY','SOCIALIZE','LAY_LOW']),
  phase:z.enum(['EARLY','MID','LATE','POST_RELEASE']),comparison:z.array(actorWithRng).length(4),comparisonMonth:integer,
  pending:z.string().refine(k => Boolean(eventById(k))).nullable(),ending:ending.nullable(),
  currentPhase:simulationPhaseSchema.optional(),
  pendingEventId:z.string().nullable().optional(),
  pendingChoiceId:z.string().nullable().optional(),
  pendingCause:pendingCauseSchema.nullable().optional(),
  pendingEffects:z.array(pendingEffectSchema).optional(),
  rngState:rngStateSchema.optional(),
  lastResolvedMonth:z.number().int().optional(),
  openingChoice:z.object({ month:integer, choice:z.string(), outcome:z.string(), unread:z.boolean(),
    delta:z.object({ health:z.number(), sanity:z.number(), rehab:z.number(), respect:z.number(), funds:z.number() }) }).optional(),
  pendingReflection:reflectionMilestone.nullable().optional(),
  completedReflections:z.array(reflectionMilestone).optional(),
  finalReflection:z.string().max(200).optional(),
  quarterStart:stats.optional(),
  world2d:world2dSchema.optional(),
  eventLog:z.array(entry),microEventLog:z.array(entry),pauseReason:z.string(),
})
const legacyActor = z.object({
  id:z.string(), name:z.string().optional(),countryId:id,crimeId:z.string().refine(k => Boolean(crime(k))),stats,
  flags:flags.optional(),sentenceTotal:integer.positive().optional(),sentenceRemaining:integer.optional(),
  totalReductionRatio:z.number().optional(), totalReductionsCount:integer.optional(),status,majorEvents:z.array(z.object({month:integer,title:z.string(),outcome:z.string().optional(),text:z.string().optional()})).optional(),
  archetypeScores:archetypeScoresSchema.optional(),
})
const legacy = z.object({
  seed:z.string(),currentMonth:integer,player:legacyActor,npcs:z.array(legacyActor).length(3),
  meta:metaSchema.partial().optional(),isFirstRun:z.boolean().optional(),currentStance:runSchema.shape.currentStance,
  phase:runSchema.shape.phase, settings:z.object({showRealWorldFacts:z.boolean().optional()}).optional(),
  eventLog:z.array(entry).default([]),microEventLog:z.array(z.object({month:integer,text:z.string()})).default([]),recentEventCooldowns:schedule.default({}),
})

function upgrade(payload: unknown): Run {
  const old = legacy.parse(payload)
  function restore(value: z.infer<typeof legacyActor>): Actor {
    const profile = crime(value.crimeId)
    const sentenceTotal = value.sentenceTotal ?? old.player.sentenceTotal
    if (!sentenceTotal) throw Error('Thiếu thời hạn án trong save.')
    const reducedMonths = Math.round((value.totalReductionRatio ?? 0) * sentenceTotal)
    const sentenceRemaining = value.sentenceRemaining ?? Math.max(0,sentenceTotal - old.currentMonth)
    const served = Math.max(0,sentenceTotal - sentenceRemaining - reducedMonths)
    return { ...value, name:value.name ?? value.id, sentenceTotal,sentenceRemaining,served,reducedMonths,
      flags:value.flags ?? { gangTier:0,familySupport:value.countryId === 'SV' ? 0 : profile.familySupport,strikes:0,solitaryMonths:0,isSnitch:false,isWrongful:profile.isWrongful },
      postMonth:value.status === 'RELEASED' ? Math.max(0,old.currentMonth-served) : 0,
      totalReductionRatio:value.totalReductionRatio ?? 0,totalReductionsCount:value.totalReductionsCount ?? 0,
      cleanMonths:0,debtMonths:0,lawyerBonus:0,spentMonth:-1,recentEventCooldowns:value === old.player ? old.recentEventCooldowns : {},
      majorEvents:(value.majorEvents ?? []).map(e => ({ month:e.month,title:e.title,text:e.text ?? e.outcome ?? '' })),
      rng:seedValue(old.seed + ':' + value.countryId + ':' + old.currentMonth),
      archetypeScores:value.archetypeScores ?? defaultArchetypeScores(),
      rngState:migrateRngState(seedValue(old.seed + ':' + value.countryId + ':' + old.currentMonth)),
      tags:[],
    }
  }
  const player = restore(old.player)
  const npcs = old.npcs.map(restore)
  const meta = {isFirstRun:old.meta?.isFirstRun ?? old.isFirstRun ?? false,hasCompletedRun:old.meta?.hasCompletedRun ?? false,unlockedCountries:old.meta?.unlockedCountries ?? []}
  return { seed:old.seed,version:'2.4',meta,player,npcs,settings:{showRealWorldFacts:old.settings?.showRealWorldFacts ?? true},
    currentPhase: player.status === 'IN_PRISON' || player.status === 'RELEASED' ? 'WAITING_FOR_STANCE' : 'ENDING',
    pendingEventId: null, pendingChoiceId: null, pendingEffects: [], rngState: { ...player.rngState! }, lastResolvedMonth: old.currentMonth - 1,
    currentMonth:old.currentMonth,currentStance:old.currentStance,phase:old.phase ?? phaseOf(player),pending:null,
    ending:player.status === 'IN_PRISON' || player.status === 'RELEASED' ? null : player.status,
    comparison:structuredClone([player,...npcs]),comparisonMonth:old.currentMonth,eventLog:old.eventLog,
    microEventLog:old.microEventLog.map(e=>({...e,title:'Chuyện trong tháng'})),pauseReason:'Đã khôi phục tiến trình từ save cũ.' }
}

function writeMigrationBackup(storage: Storage | undefined, rawVersion: string, rawSerializedSave: string, wrapped: boolean, outer: Record<string, unknown>, run: Run) {
  if (!storage) return
  const keysToRemove: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i)
    if (k && k.startsWith('prison_sim_save_backup_')) keysToRemove.push(k)
  }
  keysToRemove.forEach(k => storage.removeItem(k))
  storage.setItem(`prison_sim_save_backup_${rawVersion}_${Date.now()}`, rawSerializedSave)
  storage.setItem(saveKey, JSON.stringify(wrapped ? { ...outer, state: run } : run))
}

function attachV24ActorFields(rawActor: unknown): unknown {
  if (!rawActor || typeof rawActor !== 'object') return rawActor
  const record = rawActor as Record<string, unknown>
  const legacyRng = typeof record.rng === 'number' ? record.rng : 0
  return {
    ...record,
    archetypeScores: record.archetypeScores ?? defaultArchetypeScores(),
    rngState: record.rngState ?? migrateRngState(legacyRng),
    tags: Array.isArray(record.tags) ? record.tags : [],
  }
}

export function migrateSaveGame_v2_3_to_v2_4(
  rawSerializedSave: string,
  storage: Storage | undefined = typeof window !== 'undefined' ? window.localStorage : undefined
): { success: boolean; data?: Run; speed?: 1 | 2 | 4 | 16; error?: string } {
  try {
    if (!rawSerializedSave) return { success: false, error: 'Empty save payload' }
    const outer = JSON.parse(rawSerializedSave)
    const wrapped = outer && typeof outer === 'object' && 'state' in outer && typeof outer.state === 'object'
    const payload = wrapped ? outer.state : outer
    if (!payload || typeof payload !== 'object' || !payload.player) {
      return { success: false, error: 'Invalid GameState structure' }
    }

    const rawVersion = payload.version
    const speed = payload.speed === 2 || payload.speed === 4 || payload.speed === 16 ? (payload.speed as 2 | 4 | 16) : (1 as const)

    if (rawVersion === '2.4') {
      const run = runSchema.parse(payload)
      if (new Set([run.player, ...run.npcs].map(a => a.countryId)).size !== 4) {
        return { success: false, error: 'Các quốc gia đối chứng bị trùng.' }
      }
      return { success: true, data: run, speed }
    }

    if (rawVersion === '2.4-draft' || (rawVersion === '2.3' && ('pending' in payload || 'comparison' in payload))) {
      const upgradedPlayer = attachV24ActorFields(payload.player) as Record<string, unknown>
      const candidate = {
        ...payload,
        version: '2.4',
        player: upgradedPlayer,
        npcs: Array.isArray(payload.npcs) ? payload.npcs.map(attachV24ActorFields) : payload.npcs,
        comparison: Array.isArray(payload.comparison) ? payload.comparison.map(attachV24ActorFields) : payload.comparison,
        currentPhase: payload.currentPhase ?? (payload.ending ? 'ENDING' : payload.pending ? 'WAITING_FOR_EVENT_CHOICE' : 'WAITING_FOR_STANCE'),
        pendingEventId: payload.pendingEventId ?? payload.pending ?? null,
        pendingChoiceId: payload.pendingChoiceId ?? null,
        pendingEffects: payload.pendingEffects ?? [],
        rngState: payload.rngState ?? upgradedPlayer.rngState,
        lastResolvedMonth: payload.lastResolvedMonth ?? ((payload.currentMonth ?? 0) - 1),
      }
      const run = runSchema.parse(candidate)
      if (new Set([run.player, ...run.npcs].map(a => a.countryId)).size !== 4) {
        return { success: false, error: 'Các quốc gia đối chứng bị trùng.' }
      }
      writeMigrationBackup(storage, rawVersion, rawSerializedSave, wrapped, outer as Record<string, unknown>, run)
      return { success: true, data: run, speed }
    }

    if (rawVersion === '2.1' || rawVersion === '2.2' || rawVersion === '2.3') {
      const run = runSchema.parse(upgrade(payload))
      if (new Set([run.player, ...run.npcs].map(a => a.countryId)).size !== 4) {
        return { success: false, error: 'Các quốc gia đối chứng bị trùng.' }
      }
      writeMigrationBackup(storage, rawVersion, rawSerializedSave, wrapped, outer as Record<string, unknown>, run)
      return { success: true, data: run, speed }
    }

    return { success: false, error: `Unsupported save version: ${rawVersion}` }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Corrupted save data' }
  }
}

export function migrateSaveGame(
  rawSerializedSave: string,
  storage: Storage | undefined = typeof window !== 'undefined' ? window.localStorage : undefined
): { success: boolean; data?: Run; speed?: 1 | 2 | 4 | 16; error?: string } {
  return migrateSaveGame_v2_3_to_v2_4(rawSerializedSave, storage)
}

export function loadSession(storage?: Storage) {
  let meta: Meta = defaultMeta()
  try {
    const metaRaw = storage?.getItem(metaKey)
    if (metaRaw) meta = metaSchema.parse(JSON.parse(metaRaw))
    for (const key of [saveKey,'prison_sim_save_v2_3','prison_sim_save_v2_2','prison_sim_save_v2_1']) {
      const raw = storage?.getItem(key)
      if (!raw) continue
      const restored = migrateSaveGame(raw,storage)
      if (!restored.success || !restored.data) {
        return { run:null, speed:1 as const, meta, error:'Không thể đọc save. Bản gốc được giữ lại; ván mới sẽ chỉ chạy trong bộ nhớ.' }
      }
      const run = restored.data
      if (run.meta.hasCompletedRun || meta.hasCompletedRun) {
        meta = {isFirstRun:false,hasCompletedRun:true,unlockedCountries:[...ids]}
        run.meta = meta
      } else meta = run.meta
      return { run, speed: restored.speed ?? (1 as const), meta, error:'' }
    }
    return {run:null,speed:1 as const,meta,error:''}
  } catch {
    return {run:null,speed:1 as const,meta,error:'Không thể đọc save. Bản gốc được giữ lại; ván mới sẽ chỉ chạy trong bộ nhớ.'}
  }
}

export function loadHistory(storage?: Storage): Run[] {
  try {
    const raw = storage?.getItem(historyKey)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const valid: Run[] = []
    for (const item of parsed) {
      const res = runSchema.safeParse(item)
      if (res.success && res.data.ending) valid.push(res.data)
    }
    return valid
  } catch {
    return []
  }
}

export function saveHistory(storage: Storage | undefined, history: Run[]) {
  if (!storage) return
  const compact = history.slice(0, 20).map(r => ({ ...r, microEventLog: [] }))
  storage.setItem(historyKey, JSON.stringify(compact))
}

export const autoCanteenPrefKey = '1in11m.autoCanteen.v1'

export function loadAutoCanteenPref(storage?: Storage): AutoCanteenSettings | null {
  try {
    const raw = storage?.getItem(autoCanteenPrefKey)
    if (!raw) return null
    const parsed = autoCanteenSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export function saveAutoCanteenPref(storage: Storage | undefined, cfg: AutoCanteenSettings) {
  try {
    storage?.setItem(autoCanteenPrefKey, JSON.stringify(cfg))
  } catch {
    // ignore storage quota errors
  }
}
