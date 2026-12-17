export type CountryId = 'US' | 'VN' | 'SV' | 'NO'
export type Stance = 'HARD_LABOR' | 'TRAIN_STUDY' | 'SOCIALIZE' | 'LAY_LOW'
export type Purchase = 'medicine' | 'letter' | 'lawyer' | 'discipline'
export type Phase = 'EARLY' | 'MID' | 'LATE' | 'POST_RELEASE'
export type Ending = 'REHABILITATED' | 'EXONERATED' | 'KINGPIN' | 'ESCAPED' | 'RECIDIVIST' | 'DECEASED'
export type FactGroup = 'POPULATION' | 'PRISON_LIFE' | 'REINTEGRATION' | 'LEGAL'
export type Archetype = 'DISCIPLINED' | 'PRAGMATIC_SURVIVOR' | 'DEFIANT' | 'CALCULATING'
export type ArchetypeScores = Record<Archetype, number>
export interface Stats { health: number; sanity: number; rehab: number; respect: number; funds: number }
export interface Flags { gangTier: number; familySupport: number; strikes: number; solitaryMonths: number; isSnitch: boolean; isWrongful: boolean }
export interface Entry { month: number; title: string; text: string; kind?: 'fact' | 'note' | 'month'; eventId?: string }
export interface Actor {
  id: string; name: string; countryId: CountryId; crimeId: string; stats: Stats; flags: Flags
  status: 'IN_PRISON' | 'RELEASED' | Ending
  sentenceTotal: number; sentenceRemaining: number; served: number; postMonth: number
  totalReductionsCount: number; totalReductionRatio: number; reducedMonths: number
  cleanMonths: number; debtMonths: number; lawyerBonus: number; spentMonth: number
  recentEventCooldowns: Record<string, number>; majorEvents: Entry[]; rng: number
  archetypeScores: ArchetypeScores
}
export type ReflectionMilestone = 'INTAKE' | 'MONTH_3' | 'RELEASE'
export interface Meta { isFirstRun: boolean; hasCompletedRun: boolean; unlockedCountries: CountryId[] }
export interface Run {
  version: '2.4-draft'; seed: string; meta: Meta; settings: { showRealWorldFacts: boolean }
  currentMonth: number; currentStance: Stance; phase: Phase; player: Actor; npcs: Actor[]
  comparison: Actor[]; comparisonMonth: number; pending: string | null; ending: Ending | null
  pendingReflection?: ReflectionMilestone | null
  completedReflections?: ReflectionMilestone[]
  finalReflection?: string
  eventLog: Entry[]; microEventLog: Entry[]; pauseReason: string
}
export interface Special {
  sentenceReductionPercent?: number; addSentenceMonths?: number; wrongfulExonerateChance?: number
  triggerEndingIfExonerated?: string; useEscapeFormula?: boolean; triggerEndingIfSuccess?: string
  failEffects?: { health: number; strikes: number; solitaryMonths: number; addSentenceMonths: number }
  triggerRecidivism?: boolean
}
export interface Effects { stats?: Partial<Stats>; flags?: Partial<Flags>; special?: Special }
export interface Choice {
  text: string
  log: string
  dynamicCost?: boolean
  archetypeDelta?: Partial<ArchetypeScores>
  logByArchetype?: Partial<Record<Archetype, string>>
  effects: Effects
}
export type Clause = Record<string, number | string | boolean | string[] | undefined>
export interface FactItem {
  id: string; countryId: CountryId; category: FactGroup; text: string
  referenceDate: string; status: string; sourceIds: string[]; displaySlot: string; collectionStatus: 'DONE' | 'TO_VERIFY'
}
export interface EndingItem { id: Ending; title: string; variants: string[]; summary: string }
export interface GameEvent {
  id: string; phase: Phase | 'ANY'; priority: 'MANDATORY' | 'HIGH' | 'NORMAL'; weight: number
  oneTime: boolean; cooldownMonths?: number; tags?: string[]; conditions: {allOf?: Clause[]; anyOf?: Clause[]}
  title: string; description: string; choices: Choice[]
}
