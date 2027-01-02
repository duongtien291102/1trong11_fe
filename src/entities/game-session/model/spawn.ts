import { defaultPressures, defaultRelationships } from './causality.ts'
import { countries, country, crimes, ids } from './catalog.ts'
import { migrateRngState, random, seedValue, weighted } from './random.ts'
import { defaultArchetypeScores } from './rules.ts'
import type { Actor, CountryId, Meta, PrisonCast, Run } from './types.ts'

const CAST_POOLS: Record<CountryId, { cellBoss: readonly string[]; cellmate: readonly string[]; guard: readonly string[] }> = {
  US: {
    cellBoss: ['Dante "Razor" Cruz', 'Ray "Big Dog" Vance', 'Hector "Diablo" Reyes', 'Tyrone "King" Knox'],
    cellmate: ['Tommy "Twitch" Reed', 'Leo Brooks', 'Sammy Morales', 'Cole Jenkins'],
    guard: ['Sĩ quan Sgt. Miller', 'Quản giáo Vance', 'Quản giáo Callahan', 'Sĩ quan Briggs'],
  },
  VN: {
    cellBoss: ['Hùng "Sẹo" (Trưởng buồng)', 'Khánh "Trọc" (Trưởng buồng)', 'Bình "Đen" (Trưởng buồng)', 'Tùng "Cổ Lễ" (Trưởng buồng)'],
    cellmate: ['Tuấn "Còm"', 'Hải "Bụi"', 'Phúc "Mọt Sách"', 'Lâm "Chợ Lớn"'],
    guard: ['Đại úy Sơn', 'Thượng úy Kiên', 'Thiếu tá Hòa', 'Đại úy Thắng'],
  },
  SV: {
    cellBoss: ['El Sombra', 'El Flaco', 'Chucho "El Mudo"', 'Ramiro "Toro"'],
    cellmate: ['Mateo Ríos', 'Diego Vásquez', 'Tomás Flores', 'Ernesto Cruz'],
    guard: ['Trung sĩ Salazar', 'Sĩ quan Mendoza', 'Đại đội trưởng Ortiz', 'Sĩ quan Delgado'],
  },
  NO: {
    cellBoss: ['Anders Bakken (Đại diện dãy)', 'Henrik Solberg (Cựu binh khu)', 'Kristian Eide (Trưởng nhóm bếp)', 'Oskar Berg'],
    cellmate: ['Mikkel Larsen', 'Emil Haugen', 'Sander Olsen', 'Lukas Nygård'],
    guard: ['Cán bộ liên lạc Jonas', 'Cán bộ liên lạc Tobias', 'Quản giáo Ingrid', 'Cán bộ liên lạc Magnus'],
  },
}

const DEFAULT_CAST: Record<CountryId, PrisonCast> = {
  US: { cellBoss: 'Dante "Razor" Cruz', cellmate: 'Tommy "Twitch" Reed', guard: 'Sĩ quan Sgt. Miller' },
  VN: { cellBoss: 'Hùng "Sẹo" (Trưởng buồng)', cellmate: 'Tuấn "Còm"', guard: 'Đại úy Sơn' },
  SV: { cellBoss: 'El Sombra', cellmate: 'Mateo Ríos', guard: 'Trung sĩ Salazar' },
  NO: { cellBoss: 'Anders Bakken (Đại diện dãy)', cellmate: 'Mikkel Larsen', guard: 'Cán bộ liên lạc Jonas' },
}

export function generateCast(countryId: CountryId, state: { rng: number }): PrisonCast {
  const pool = CAST_POOLS[countryId]
  return {
    cellBoss: pool.cellBoss[Math.floor(random(state) * pool.cellBoss.length)]!,
    cellmate: pool.cellmate[Math.floor(random(state) * pool.cellmate.length)]!,
    guard: pool.guard[Math.floor(random(state) * pool.guard.length)]!,
  }
}

export function formatCastText(text: string, actor: Pick<Actor, 'countryId' | 'cast'>): string {
  if (!text.includes('{{')) return text
  const cast = actor.cast ?? DEFAULT_CAST[actor.countryId]
  return text
    .replaceAll('{{cellBoss}}', cast.cellBoss)
    .replaceAll('{{cellmate}}', cast.cellmate)
    .replaceAll('{{guard}}', cast.guard)
}

const NAME_POOLS: Record<CountryId, { first: readonly string[]; last: readonly string[] }> = {
  US: {
    first: ['Marcus', 'Devon', 'Caleb', 'Tyler', 'Anthony', 'Jordan', 'Isaiah', 'Lucas', 'Brandon', 'Nathan'],
    last: ['Walker', 'Brooks', 'Hayes', 'Coleman', 'Morales', 'Bennett', 'Carter', 'Jenkins', 'Foster', 'Reed'],
  },
  VN: {
    first: ['Minh', 'Hùng', 'Tuấn', 'Đức', 'Quân', 'Long', 'Hoàng', 'Dũng', 'Hải', 'Nam'],
    last: ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô'],
  },
  SV: {
    first: ['Carlos', 'Mateo', 'Diego', 'Javier', 'Luis', 'Rafael', 'Andrés', 'Eduardo', 'Héctor', 'Óscar'],
    last: ['Hernández', 'Martínez', 'López', 'García', 'Flores', 'Ramírez', 'Castillo', 'Mendoza', 'Vásquez', 'Cruz'],
  },
  NO: {
    first: ['Henrik', 'Sander', 'Kristian', 'Mikkel', 'Jonas', 'Tobias', 'Anders', 'Emil', 'Lukas', 'Oskar'],
    last: ['Hansen', 'Johansen', 'Olsen', 'Larsen', 'Solberg', 'Bakken', 'Nygård', 'Haugen', 'Eide', 'Berg'],
  },
}

export function generateName(countryId: CountryId, state: { rng: number }): string {
  const pool = NAME_POOLS[countryId]
  const first = pool.first[Math.floor(random(state) * pool.first.length)]!
  const last = pool.last[Math.floor(random(state) * pool.last.length)]!
  return countryId === 'VN' ? `${last} ${first}` : `${first} ${last}`
}

export function defaultMeta(): Meta { return { isFirstRun: true, hasCompletedRun: false, unlockedCountries: [] } }
export function spawn(seed: string, meta: Meta, requested?: CountryId, name?: string, options?: { forceCountry?: boolean }): Run {
  const source = { rng: seedValue(seed) }
  const home = requested && (options?.forceCountry || meta.unlockedCountries.includes(requested)) ? requested : weighted(countries, c => c.gameplayTuning.spawnWeight, source).id as CountryId
  const profile = weighted(crimes, c => c.spawnWeight, source)
  const { min, max } = profile.sentenceMonths
  const sentence = min + Math.floor(random(source) * (max - min + 1))
  function person(id: CountryId, isPlayer: boolean): Actor {
    const rules = country(id).gameplayTuning
    const nameRng = { rng: seedValue(seed + ':name:' + id) }
    const resolvedName = isPlayer && name?.trim()
      ? name.trim().slice(0, 50)
      : generateName(id, nameRng)
    return {
      id: isPlayer ? 'player' : id, name: resolvedName,
      countryId: id, crimeId: profile.id, stats: { ...profile.initialStats }, status: 'IN_PRISON',
      flags: { familySupport: rules.features.allowFamilyVisit ? profile.familySupport : 0, isWrongful: profile.isWrongful,
        gangTier: rules.features.hasGangs ? profile.defaultGangTierIfHasGangs ?? 0 : 0, isSnitch: false, strikes: 0, solitaryMonths: 0 },
      sentenceTotal: sentence, sentenceRemaining: sentence, served: 0, postMonth: 0, totalReductionsCount: 0, totalReductionRatio: 0, reducedMonths: 0,
      cleanMonths: 0, debtMonths: 0, lawyerBonus: 0, spentMonth: -1, majorEvents: [], recentEventCooldowns: {}, rng: seedValue(seed + ':' + id),
      archetypeScores: defaultArchetypeScores(),
      rngState: migrateRngState(seedValue(seed + ':' + id)),
      tags: [],
      cast: generateCast(id, { rng: seedValue(seed + ':cast:' + id) }),
      relationships: defaultRelationships(),
      pressures: defaultPressures(),
      choiceHistory: [],
    }
  }
  const player = person(home,true)
  const npcs = ids.filter(id => id !== home).map(id => person(id,false))
  return { version: '2.4', seed, meta: structuredClone(meta), settings: { showRealWorldFacts: true }, player, npcs,
    currentPhase: 'WAITING_FOR_STANCE', pendingEventId: null, pendingChoiceId: null, pendingCause: null, pendingEffects: [],
    rngState: { ...player.rngState! }, lastResolvedMonth: -1,
    comparison: structuredClone([player,...npcs]), comparisonMonth: 0, currentMonth: 0, phase: 'EARLY', currentStance: 'LAY_LOW',
    pending: null, ending: null, eventLog: [{ month: 0,title: 'Nhập trại',text: `${player.name} · ${country(home).name} · ${profile.name}` }], microEventLog: [], pauseReason: 'Nhập trại · chọn chế độ sinh hoạt để bắt đầu.' }
}
