import type {
  Actor,
  ActorPressures,
  ActorRelationships,
  CastRole,
  ConsequenceTagDefinition,
  PlayerTagState,
  Stats,
} from './types.ts'

const clampLocal = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

export const castRoleLabels: Record<CastRole, string> = {
  cellBoss: 'Cầm đầu khu',
  cellmate: 'Cùng buồng',
  guard: 'Quản giáo',
}

export function defaultRelationships(): ActorRelationships {
  return { cellBoss: 0, cellmate: 0, guard: 0 }
}

export function defaultPressures(): ActorPressures {
  return { illness: 0, tension: 0 }
}

export function ensureRelationships(a: Actor): ActorRelationships {
  if (!a.relationships) a.relationships = defaultRelationships()
  return a.relationships
}

export function ensurePressures(a: Actor): ActorPressures {
  if (!a.pressures) a.pressures = defaultPressures()
  return a.pressures
}

export function changeRelationships(a: Actor, delta?: Partial<ActorRelationships>): void {
  if (!delta) return
  const rel = ensureRelationships(a)
  for (const role of ['cellBoss', 'cellmate', 'guard'] as const) {
    const amount = delta[role]
    if (amount !== undefined && amount !== 0) {
      rel[role] = clampLocal(rel[role] + amount, -10, 10)
    }
  }
}

export function changePressures(a: Actor, delta?: Partial<ActorPressures>): void {
  if (!delta) return
  const p = ensurePressures(a)
  if (delta.illness !== undefined && delta.illness !== 0) {
    p.illness = clampLocal(Math.round(p.illness + delta.illness), 0, 100)
  }
  if (delta.tension !== undefined && delta.tension !== 0) {
    p.tension = clampLocal(Math.round(p.tension + delta.tension), 0, 100)
  }
}

export interface QualitativeBadge {
  label: string
  tone: 'danger' | 'warn' | 'neutral' | 'positive'
}

export function relationshipStatus(score: number): QualitativeBadge {
  if (score <= -5) return { label: 'Thù hằn', tone: 'danger' }
  if (score <= -2) return { label: 'Dè chừng', tone: 'warn' }
  if (score >= 5) return { label: 'Tin cậy', tone: 'positive' }
  if (score >= 2) return { label: 'Nợ ân tình', tone: 'positive' }
  return { label: 'Xã giao', tone: 'neutral' }
}

export interface PressureWarning {
  key: 'illness' | 'tension'
  label: string
  tone: 'warn' | 'danger'
}

export function pressureWarnings(pressures?: ActorPressures): PressureWarning[] {
  if (!pressures) return []
  const warnings: PressureWarning[] = []
  if (pressures.illness >= 75) {
    warnings.push({ key: 'illness', label: 'Nguy cơ đổ bệnh nặng', tone: 'danger' })
  } else if (pressures.illness >= 45) {
    warnings.push({ key: 'illness', label: 'Dấu hiệu suy kiệt / mầm bệnh', tone: 'warn' })
  }
  if (pressures.tension >= 75) {
    warnings.push({ key: 'tension', label: 'Buồng giam sắp nổ biến', tone: 'danger' })
  } else if (pressures.tension >= 45) {
    warnings.push({ key: 'tension', label: 'Buồng giam ngầm căng thẳng', tone: 'warn' })
  }
  return warnings
}

export function activeTagMonthlyDelta(
  active: readonly PlayerTagState[],
  definitions: readonly ConsequenceTagDefinition[],
): Partial<Stats> | null {
  if (active.length === 0) return null
  const defById = new Map(definitions.map(d => [d.id, d]))
  let health = 0
  let sanity = 0
  let rehab = 0
  let respect = 0
  for (const tag of active) {
    const mod = defById.get(tag.id)?.affects.statModifiers
    if (!mod) continue
    if (mod.healthPerMonth) health += mod.healthPerMonth
    if (mod.sanityPerMonth) sanity += mod.sanityPerMonth
    if (mod.rehabPerMonth) rehab += mod.rehabPerMonth
    if (mod.respectPerMonth) respect += mod.respectPerMonth
  }
  if (!health && !sanity && !rehab && !respect) return null
  return { health, sanity, rehab, respect }
}
