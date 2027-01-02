export type CountryId = 'US' | 'VN' | 'SV' | 'NO'
export type Stance = 'HARD_LABOR' | 'TRAIN_STUDY' | 'SOCIALIZE' | 'LAY_LOW'
export type PurchaseCategory = 'canteen' | 'inmate' | 'black_market'
export type Purchase =
  | 'medicine'
  | 'letter'
  | 'lawyer'
  | 'discipline'
  | 'vn_care_pack'
  | 'vn_vocational_books'
  | 'us_commissary_snack'
  | 'us_phone_card'
  | 'sv_ration_trade'
  | 'sv_cell_protection'
  | 'no_grocery_cook'
  | 'no_course_material'
  | 'inmate_laundry'
  | 'inmate_intel'
  | 'inmate_smokes'
  | 'bm_burner_phone'
  | 'bm_hooch'
  | 'bm_contraband_deal'
export type Phase = 'EARLY' | 'MID' | 'LATE' | 'POST_RELEASE'
export type Ending = 'REHABILITATED' | 'EXONERATED' | 'KINGPIN' | 'ESCAPED' | 'RECIDIVIST' | 'DECEASED'
export const ENDING_PRIORITY: readonly Ending[] = [
  'EXONERATED',
  'DECEASED',
  'ESCAPED',
  'KINGPIN',
  'RECIDIVIST',
  'REHABILITATED',
]
export type FactGroup = 'POPULATION' | 'PRISON_LIFE' | 'REINTEGRATION' | 'LEGAL'
export type Archetype = 'DISCIPLINED' | 'PRAGMATIC_SURVIVOR' | 'DEFIANT' | 'CALCULATING'
export type ArchetypeScores = Record<Archetype, number>
export type SimulationPhase =
  | 'WAITING_FOR_STANCE'
  | 'MONTH_STARTED'
  | 'SIMULATION_PROCESSING'
  | 'WAITING_FOR_EVENT_CHOICE'
  | 'APPLYING_CONSEQUENCES'
  | 'MONTH_SUMMARY'
  | 'CHECKING_END_CONDITION'
  | 'ENDING'

export interface RNGState {
  seed: number
  counter: number
}

export type ConsequenceTagId =
  | 'VIOLENT_REPUTATION'
  | 'SNITCH_KNOWN'
  | 'GANG_MEMBER'
  | 'BETRAYER'
  | 'RIOT_LEADER'
  | 'REFORM_EDUCATED'
  | 'TRUSTED_INMATE'
  | 'GOOD_CONDUCT'
  | 'FAMILY_ALIENATED'
  | 'FORMER_GANG_MEMBER'

export type CrimeCategory =
  | 'WHITE_COLLAR'
  | 'CYBER'
  | 'PROPERTY'
  | 'VIOLENT'
  | 'NARCOTICS'
  | 'ORGANIZED_SPECIAL'

export type CastRole = 'cellBoss' | 'cellmate' | 'guard'

export interface PrisonCast {
  cellBoss: string
  cellmate: string
  guard: string
}

export interface ActorRelationships {
  cellBoss: number
  cellmate: number
  guard: number
}

export interface ActorPressures {
  illness: number
  tension: number
}

export interface PendingCause {
  originMonth: number
  causeText: string
  sourceEventId: string
}

export interface ConsequenceTagDefinition {
  id: ConsequenceTagId
  name: string
  description: string
  defaultDurationMonths: number | null
  defaultIntensity: 1 | 2 | 3
  affects: {
    events: {
      lock: string[]
      unlock: string[]
      accelerate: string[]
    }
    npcReactions: string[]
    statModifiers?: {
      rehabPerMonth?: number
      respectPerMonth?: number
      sanityPerMonth?: number
      healthPerMonth?: number
    }
  }
}

export interface PlayerTagState {
  id: ConsequenceTagId
  sourceEvent: string
  sourceChoice: string
  createdAt: number
  expiresAt: number | null
  intensity: 1 | 2 | 3
}

export interface PendingEffect {
  id: string
  triggerMonth: number
  effects: Effects
  sourceEventId: string
  triggerEventId?: string
  causeText?: string
  originMonth?: number
}
export interface Stats { health: number; sanity: number; rehab: number; respect: number; funds: number }
export interface Flags { gangTier: number; familySupport: number; strikes: number; solitaryMonths: number; isSnitch: boolean; isWrongful: boolean; hasInmateContact?: boolean }
export interface Entry { month: number; title: string; text: string; kind?: 'fact' | 'note' | 'month' | 'quarter'; eventId?: string; choice?: string; cause?: string }
export interface Actor {
  id: string; name: string; countryId: CountryId; crimeId: string; stats: Stats; flags: Flags
  status: 'IN_PRISON' | 'RELEASED' | Ending
  sentenceTotal: number; sentenceRemaining: number; served: number; postMonth: number
  totalReductionsCount: number; totalReductionRatio: number; reducedMonths: number
  cleanMonths: number; debtMonths: number; lawyerBonus: number; spentMonth: number
  recentEventCooldowns: Record<string, number>; majorEvents: Entry[]; rng: number
  archetypeScores: ArchetypeScores
  rngState?: RNGState
  tags?: PlayerTagState[]
  cast?: PrisonCast
  relationships?: ActorRelationships
  pressures?: ActorPressures
  choiceHistory?: string[]
}
export type ReflectionMilestone = 'INTAKE' | 'MONTH_3' | 'RELEASE'
export interface AutoCanteenSettings {
  enabled: boolean
  medicine: boolean
  medicineBelow: number
  letter: boolean
  lawyer: boolean
  discipline: boolean
  countrySpecialty1?: boolean
  countrySpecialty2?: boolean
}
export interface World2DState {
  mapId: 'VN_PRISON_V1' | 'VN_PRISON_V2'
  tx: number
  ty: number
  elapsedSec: number
  stanceSec: Record<Stance, number>
  exploredMaskB64: string
  seenZoneToasts?: ('WARD_NORTH' | 'VISITATION' | 'LIBRARY' | 'CELL_BLOCK' | 'COURTYARD' | 'WORKSHOP' | 'SOLITARY' | 'CANTEEN' | 'INFIRMARY_ALLEY')[]
  collectedSpotIds?: string[]
}
export interface Meta { isFirstRun: boolean; hasCompletedRun: boolean; unlockedCountries: CountryId[] }
export interface Run {
  version: '2.4'; seed: string; meta: Meta; settings: { showRealWorldFacts: boolean; autoCanteen?: AutoCanteenSettings }
  currentMonth: number; currentStance: Stance; phase: Phase; player: Actor; npcs: Actor[]
  comparison: Actor[]; comparisonMonth: number; pending: string | null; ending: Ending | null
  currentPhase?: SimulationPhase
  pendingEventId?: string | null
  pendingChoiceId?: string | null
  pendingCause?: PendingCause | null
  pendingEffects?: PendingEffect[]
  rngState?: RNGState
  lastResolvedMonth?: number
  openingChoice?: { month: number; choice: string; outcome: string; delta: Stats; unread: boolean }
  pendingReflection?: ReflectionMilestone | null
  completedReflections?: ReflectionMilestone[]
  finalReflection?: string
  /** Player stats at the start of the current quarter; used for the 3-month recap entry. */
  quarterStart?: Stats
  world2d?: World2DState
  eventLog: Entry[]; microEventLog: Entry[]; pauseReason: string
}
export interface Special {
  sentenceReductionPercent?: number; addSentenceMonths?: number; wrongfulExonerateChance?: number
  triggerEndingIfExonerated?: string; useEscapeFormula?: boolean; triggerEndingIfSuccess?: string
  failEffects?: { health: number; strikes: number; solitaryMonths: number; addSentenceMonths: number }
  triggerRecidivism?: boolean
}
export interface Effects {
  stats?: Partial<Stats>
  flags?: Partial<Flags>
  special?: Special
  relationships?: Partial<ActorRelationships>
  pressures?: Partial<ActorPressures>
}
export interface DelayedEffectSpec {
  delayMonths: number
  effects?: Effects
  triggerEventId?: string
  causeText: string
}
export interface ChoiceRelationshipRequirement {
  role: CastRole
  min?: number
  max?: number
}
export interface ChoiceTagDelta {
  add?: ConsequenceTagId[]
  remove?: ConsequenceTagId[]
  intensity?: 1 | 2 | 3
}
export interface ChoiceArchetypeRequirement {
  archetype: Archetype
  minScore: number
}

export interface Choice {
  text: string
  log: string
  dynamicCost?: boolean
  requireArchetype?: ChoiceArchetypeRequirement
  requireRelationship?: ChoiceRelationshipRequirement
  archetypeDelta?: Partial<ArchetypeScores>
  logByArchetype?: Partial<Record<Archetype, string>>
  tags?: ChoiceTagDelta
  delayed?: DelayedEffectSpec[]
  effects: Effects
}
export type PlayerAction =
  | { type: 'ADVANCE_MONTH'; stance?: Stance; month?: number }
  | { type: 'CHOOSE_EVENT_CHOICE'; eventId: string; choiceIndex: number; month: number }

export interface ContentDefinitions {
  events: readonly GameEvent[]
  tagDefinitions?: readonly ConsequenceTagDefinition[]
}

export interface SimulationResult {
  success: boolean
  state: Run
  phase: SimulationPhase
  error?: string
}
export type Clause = Record<string, number | string | boolean | string[] | Record<string, number> | undefined>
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
