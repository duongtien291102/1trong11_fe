import { countries, country, crimes, ids } from './catalog.ts'
import { migrateRngState, random, seedValue, weighted } from './random.ts'
import { defaultArchetypeScores } from './rules.ts'
import type { Actor, CountryId, Meta, Run } from './types.ts'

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
export function spawn(seed: string, meta: Meta, requested?: CountryId, name?: string): Run {
  const source = { rng: seedValue(seed) }
  const home = requested && meta.unlockedCountries.includes(requested) ? requested : weighted(countries, c => c.gameplayTuning.spawnWeight, source).id as CountryId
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
    }
  }
  const player = person(home,true)
  const npcs = ids.filter(id => id !== home).map(id => person(id,false))
  return { version: '2.4', seed, meta: structuredClone(meta), settings: { showRealWorldFacts: true }, player, npcs,
    currentPhase: 'WAITING_FOR_STANCE', pendingEventId: null, pendingChoiceId: null, pendingEffects: [],
    rngState: { ...player.rngState! }, lastResolvedMonth: -1,
    comparison: structuredClone([player,...npcs]), comparisonMonth: 0, currentMonth: 0, phase: 'EARLY', currentStance: 'LAY_LOW',
    pending: null, ending: null, eventLog: [{ month: 0,title: 'Nhập trại',text: `${player.name} · ${country(home).name} · ${profile.name}` }], microEventLog: [], pauseReason: 'Nhập trại · chọn chế độ sinh hoạt để bắt đầu.' }
}
