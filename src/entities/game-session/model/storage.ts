import { z } from 'zod'
import { crime, eventById, ids } from './catalog.ts'
import { seedValue } from './random.ts'
import { defaultMeta } from './spawn.ts'
import { defaultArchetypeScores, phaseOf } from './rules.ts'
import type { Actor, Meta, Run } from './types.ts'

export const saveKey = 'prison_sim_save_v2_4'
export const metaKey = 'prison_sim_meta_v2_3'
const integer = z.number().int().nonnegative()
const id = z.enum(['US','VN','SV','NO'])
const bounded = z.number().min(0).max(100)
const stats = z.object({ health:bounded,sanity:bounded,rehab:bounded,respect:bounded,funds:z.number() })
const flags = z.object({gangTier:integer.max(3),familySupport:integer.max(3),strikes:integer,solitaryMonths:integer,isSnitch:z.boolean(),isWrongful:z.boolean()})
const ending = z.enum(['REHABILITATED','EXONERATED','KINGPIN','ESCAPED','RECIDIVIST','DECEASED'])
const entry = z.object({month:integer,title:z.string(),text:z.string(),kind:z.enum(['fact','note','month']).optional(),eventId:z.string().optional()})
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
const runSchema = z.object({
  version:z.literal('2.4-draft'),seed:z.string(),meta:metaSchema,settings:z.object({showRealWorldFacts:z.boolean()}),
  player:actor,npcs:z.array(actor).length(3),currentMonth:integer,currentStance:z.enum(['HARD_LABOR','TRAIN_STUDY','SOCIALIZE','LAY_LOW']),
  phase:z.enum(['EARLY','MID','LATE','POST_RELEASE']),comparison:z.array(actor).length(4),comparisonMonth:integer,
  pending:z.string().refine(k => Boolean(eventById(k))).nullable(),ending:ending.nullable(),
  pendingReflection:reflectionMilestone.nullable().optional(),
  completedReflections:z.array(reflectionMilestone).optional(),
  finalReflection:z.string().max(200).optional(),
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
    }
  }
  const player = restore(old.player)
  const npcs = old.npcs.map(restore)
  const meta = {isFirstRun:old.meta?.isFirstRun ?? old.isFirstRun ?? false,hasCompletedRun:old.meta?.hasCompletedRun ?? false,unlockedCountries:old.meta?.unlockedCountries ?? []}
  return { seed:old.seed,version:'2.4-draft',meta,player,npcs,settings:{showRealWorldFacts:old.settings?.showRealWorldFacts ?? true},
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

function attachArchetypeScores(rawActor: unknown): unknown {
  if (!rawActor || typeof rawActor !== 'object') return rawActor
  const record = rawActor as Record<string, unknown>
  return record.archetypeScores ? record : { ...record, archetypeScores: defaultArchetypeScores() }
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

    if (rawVersion === '2.4-draft') {
      const run = runSchema.parse(payload)
      if (new Set([run.player, ...run.npcs].map(a => a.countryId)).size !== 4) {
        return { success: false, error: 'Các quốc gia đối chứng bị trùng.' }
      }
      return { success: true, data: run, speed }
    }

    if (rawVersion === '2.3' && ('pending' in payload || 'comparison' in payload)) {
      const candidate = {
        ...payload,
        version: '2.4-draft',
        player: attachArchetypeScores(payload.player),
        npcs: Array.isArray(payload.npcs) ? payload.npcs.map(attachArchetypeScores) : payload.npcs,
        comparison: Array.isArray(payload.comparison) ? payload.comparison.map(attachArchetypeScores) : payload.comparison,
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
