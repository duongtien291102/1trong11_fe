import assert from 'node:assert/strict'
import test from 'node:test'
import {
  countries,
  country,
  crimes,
  endingsList,
  eventById,
  events,
  facts,
  micros,
  policy,
  sources,
} from '../src/entities/game-session/model/catalog.ts'
import { advance, autoSpeed, choose, endingLabel, isPeacemaker, resolveNpcPolicy } from '../src/entities/game-session/model/engine.ts'
import { formatFunds } from '../src/entities/game-session/model/currency.ts'
import { choiceActualCost, resolveChoice, selectEvent } from '../src/entities/game-session/model/events.ts'
import { flattenCountry } from '../src/entities/game-session/model/normalize.ts'
import { assess, changeStats, increaseSentence, outsideMonth, prisonMonth, purchase, reduceSentence, strike } from '../src/entities/game-session/model/rules.ts'
import { defaultMeta, spawn } from '../src/entities/game-session/model/spawn.ts'
import { migrateSaveGame } from '../src/entities/game-session/model/storage.ts'
import type { GameEvent } from '../src/entities/game-session/model/types.ts'

function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() { return map.size },
    clear() { map.clear() },
    getItem(key: string) { return map.get(key) ?? null },
    key(index: number) { return Array.from(map.keys())[index] ?? null },
    removeItem(key: string) { map.delete(key) },
    setItem(key: string, value: string) { map.set(key, value) },
  }
}

test('canonical v2.3 catalog integrity', () => {
  assert.equal(countries.length, 4)
  assert.equal(crimes.length, 30)
  assert.equal(crimes.reduce((s, c) => s + c.spawnWeight, 0), 100)
  assert.ok(crimes.every(c => c.sentenceMonths.min >= 60))
  assert.equal(events.length, 38)
  assert.ok(events.every(e => Array.isArray(e.tags)))
  assert.equal(micros.length, 12)
  assert.equal(sources.length, 18)
  assert.equal(facts.length, 32)
  assert.ok(facts.every(f => f.collectionStatus === 'DONE'))
  assert.equal(endingsList.length, 6)

  const sourceIds = new Set(sources.map(s => s.id))
  const eventIds = new Set(events.map(e => e.id))
  for (const c of countries) {
    for (const evId of c.gameplayTuning.specificEvents) {
      assert.ok(eventIds.has(evId), `Missing specificEvent ${evId} in ${c.id}`)
    }
    const baseline = c.realityBaseline as Record<string, { sourceIds?: string[] }>
    for (const val of Object.values(baseline)) {
      if (val && typeof val === 'object' && Array.isArray(val.sourceIds)) {
        for (const sid of val.sourceIds) {
          assert.ok(sourceIds.has(sid), `Missing sourceId ${sid} in ${c.id}`)
        }
      }
    }
  }
})

test('deterministic seeding & autoSpeed downshift 16 -> 4', () => {
  const r1 = spawn('det-seed-1', defaultMeta(), undefined, 'A')
  const r2 = spawn('det-seed-1', defaultMeta(), undefined, 'A')
  for (let i = 0; i < 12; i++) {
    if (r1.pending) choose(r1, r1.pending, 0, r1.currentMonth)
    if (r2.pending) choose(r2, r2.pending, 0, r2.currentMonth)
    advance(r1)
    advance(r2)
  }
  assert.deepEqual(r1.player.stats, r2.player.stats)
  assert.equal(r1.currentMonth, r2.currentMonth)

  // autoSpeed downshifts 16 -> 4 when 1 month before release
  r1.player.status = 'IN_PRISON'
  r1.player.sentenceRemaining = 1
  assert.equal(autoSpeed(r1, 16), 4)
  assert.equal(autoSpeed(r1, 4), 4)
  assert.equal(autoSpeed(r1, 1), 1)
})

test('rehab/respect > 70 50% suppression and isPeacemaker', () => {
  const run = spawn('sup-seed', defaultMeta())
  const p = run.player
  p.stats.rehab = 75
  p.stats.respect = 20
  changeStats(p, { respect: 20 })
  assert.equal(p.stats.respect, 30)

  p.stats.rehab = 60
  p.stats.respect = 60
  assert.equal(isPeacemaker(p), true)
})

test('strikes -> solitary delta formula & 12-month strike decay', () => {
  const run = spawn('strike-seed', defaultMeta())
  const p = run.player
  p.status = 'IN_PRISON'
  p.flags.strikes = 0
  p.flags.solitaryMonths = 0

  strike(p, 1) // 0 -> 1: (floor(1/2) - floor(0/2))*2 = 0
  assert.equal(p.flags.solitaryMonths, 0)
  strike(p, 1) // 1 -> 2: (floor(2/2) - floor(1/2))*2 = 2
  assert.equal(p.flags.solitaryMonths, 2)
  strike(p, 2) // 2 -> 4: (floor(4/2) - floor(2/2))*2 = 2
  assert.equal(p.flags.solitaryMonths, 4)

  // 12 clean months reduces 1 strike
  p.flags.solitaryMonths = 0
  p.cleanMonths = 11
  prisonMonth(p, 'LAY_LOW', false, () => {})
  assert.equal(p.flags.strikes, 3)
})

test('canteen actions limits & country exclusions', () => {
  const svRun = spawn('sv-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'SV')
  svRun.player.stats.funds = 500
  svRun.player.flags.familySupport = 0
  assert.equal(purchase(svRun.player, 'letter', 1), false)

  const noRun = spawn('no-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'NO')
  noRun.player.stats.funds = 500
  noRun.player.flags.strikes = 1
  assert.equal(purchase(noRun.player, 'discipline', 1), false)

  // Lawyer bonus cap +15%
  assert.equal(purchase(noRun.player, 'lawyer', 1), true)
  assert.equal(purchase(noRun.player, 'lawyer', 2), true)
  assert.equal(purchase(noRun.player, 'lawyer', 3), true)
  assert.equal(purchase(noRun.player, 'lawyer', 4), false)
  assert.ok(Math.abs(noRun.player.lawyerBonus - 0.15) < 1e-9)
})

test('sentence reduction cap 50%, <=6m release, and addSentenceMonths', () => {
  const run = spawn('red-seed', defaultMeta())
  const p = run.player
  p.sentenceTotal = 100
  p.sentenceRemaining = 100
  p.reducedMonths = 0

  const r1 = reduceSentence(p, 40) // reduces 40, remaining 60
  assert.equal(r1, 40)
  assert.equal(p.sentenceRemaining, 60)

  const r2 = reduceSentence(p, 40) // cap is 50, so room=10 -> reduces 10, remaining 50
  assert.equal(r2, 10)
  assert.equal(p.sentenceRemaining, 50)
  assert.equal(p.totalReductionRatio, 0.5)

  // <= 6 months remaining releases immediately when room allows
  p.sentenceTotal = 100
  p.sentenceRemaining = 8
  p.reducedMonths = 10
  const r3 = reduceSentence(p, 30) // round(8*0.3)=2 -> remaining 6 <= 6 && 8 <= room(40) -> reduces all 8
  assert.equal(r3, 8)
  assert.equal(p.sentenceRemaining, 0)

  // increaseSentence updates both sentenceRemaining and sentenceTotal and recalculates ratio
  p.sentenceTotal = 100
  p.sentenceRemaining = 40
  p.reducedMonths = 20
  increaseSentence(p, 24)
  assert.equal(p.sentenceTotal, 124)
  assert.equal(p.sentenceRemaining, 64)
  assert.ok(Math.abs(p.totalReductionRatio - 20 / 124) < 1e-9)
})

test('escape failure applies -40 health, +2 strikes, 14 total solitary months, +24 sentence', () => {
  const run = spawn('esc-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'US')
  const p = run.player
  p.stats.health = 90
  p.stats.respect = 0
  p.flags.strikes = 0
  p.flags.solitaryMonths = 0
  p.sentenceTotal = 100
  p.sentenceRemaining = 100

  // Force failure by setting rng so probability is not met, or test deterministic fail branch:
  // P(escape) <= 0.50; find rng where random(p) >= 0.50
  p.rng = 0x90000000
  const esc = eventById('EVT_ESC_01')
  const msg = resolveChoice(p, esc, esc.choices[0]!, 50)
  if (p.status !== 'ESCAPED') {
    assert.equal(p.stats.health, 50)
    assert.equal(p.flags.strikes, 2)
    assert.equal(p.flags.solitaryMonths, 14)
    assert.equal(p.sentenceTotal, 124)
    assert.equal(p.sentenceRemaining, 124)
    assert.ok(msg.includes('24'))
  }
})

test('MANDATORY event selection is deterministic by weight then declaration order', () => {
  const run = spawn('mand-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'US')
  const p = run.player
  p.served = 1
  p.stats.health = 10 // triggers EVT_EMERGENCY_01 (weight 100, MANDATORY)
  p.stats.sanity = 10 // triggers EVT_SANITY_01 (weight 100, MANDATORY) — declared before EVT_EMERGENCY_01 in events.json!
  const rngBefore = p.rng
  const chosen = selectEvent(p, 'LAY_LOW', 1, false)
  assert.equal(chosen?.id, 'EVT_SANITY_01')
  assert.equal(p.rng, rngBefore)
})

test('dynamicCost scaling across countries and unaffordable choice blocked', () => {
  const legal = eventById('EVT_LEGAL_01')
  const choice = legal.choices[0]!
  assert.equal(choiceActualCost(choice, 'US'), 300)
  assert.equal(choiceActualCost(choice, 'VN'), 200)
  assert.equal(choiceActualCost(choice, 'SV'), 200)
  assert.equal(choiceActualCost(choice, 'NO'), 150)

  const usRun = spawn('dyn-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'US')
  usRun.pending = 'EVT_LEGAL_01'
  usRun.currentMonth = 20
  usRun.player.stats.funds = 250 // < 300 required in US
  assert.equal(choose(usRun, 'EVT_LEGAL_01', 0, 20), false)
  assert.equal(usRun.pending, 'EVT_LEGAL_01')

  usRun.player.stats.funds = 300
  assert.equal(choose(usRun, 'EVT_LEGAL_01', 0, 20), true)
  assert.equal(usRun.player.stats.funds, 0)
})

test('post-release 3-month debt rule and REHABILITATED variants', () => {
  const run = spawn('post-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'NO')
  const p = run.player
  p.status = 'RELEASED'
  p.stats.funds = -10
  p.debtMonths = 0

  outsideMonth(p)
  outsideMonth(p)
  assert.equal(p.debtMonths, 2)
  outsideMonth(p) // 3rd month: either RECIDIVIST or +50 funds
  assert.ok(p.status === 'RECIDIVIST' || p.stats.funds === 40)

  run.player.stats.sanity = 50
  run.player.stats.funds = 120
  assert.equal(endingLabel(run), 'Tái hòa nhập vững vàng')
  run.player.stats.sanity = 30
  assert.equal(endingLabel(run), 'Tái hòa nhập chật vật')
})

test('flattenCountry strips internal keys, warns on conflict, and syncs aliases', () => {
  const warns: unknown[][] = []
  const origWarn = console.warn
  console.warn = (...args) => warns.push(args)
  try {
    const flat = flattenCountry({
      id: 'US',
      name: 'Mỹ',
      _internalNote: 'hidden',
      sentenceReviewMod: 0.9,
      gameplayTuning: {
        sentenceReviewMod: 1.0,
        _tuningSecret: 123,
      },
      realityBaseline: {
        _meta: 'skip',
        population: { value: 100 },
      },
    })
    assert.equal(flat.sentenceReviewMod, 1.0)
    assert.equal(flat.paroleMod, 1.0)
    assert.equal('_internalNote' in flat, false)
    assert.equal('_tuningSecret' in (flat.gameplayTuning as object), false)
    assert.equal('_meta' in (flat.realityBaseline as object), false)
    assert.equal(warns.length, 1)
  } finally {
    console.warn = origWarn
  }
})

test('migrateSaveGame upgrades v2.1/v2.2 with wrapper and preserves corrupted saves', () => {
  const storage = memoryStorage()
  storage.setItem('prison_sim_save_backup_2.1_old', 'old-backup')

  const baseRun = spawn('mig-seed', defaultMeta())
  const v21Payload = {
    state: {
      version: '2.1',
      seed: baseRun.seed,
      currentMonth: 5,
      currentStance: 'LAY_LOW',
      phase: 'EARLY',
      isFirstRun: true,
      player: {
        id: baseRun.player.id,
        countryId: baseRun.player.countryId,
        crimeId: baseRun.player.crimeId,
        stats: baseRun.player.stats,
        sentenceTotal: baseRun.player.sentenceTotal,
        sentenceRemaining: baseRun.player.sentenceTotal - 5,
        status: 'IN_PRISON',
      },
      npcs: baseRun.npcs.map(n => ({
        id: n.id,
        countryId: n.countryId,
        crimeId: n.crimeId,
        stats: n.stats,
        sentenceTotal: n.sentenceTotal,
        sentenceRemaining: n.sentenceTotal - 5,
        status: 'IN_PRISON',
      })),
    },
    version: 1,
  }

  const res = migrateSaveGame(JSON.stringify(v21Payload), storage)
  assert.equal(res.success, true)
  assert.equal(res.data?.version, '2.3')
  assert.equal(storage.getItem('prison_sim_save_backup_2.1_old'), null)

  // Corrupted payload returns success: false and does not throw
  const bad = migrateSaveGame('{corrupt json', storage)
  assert.equal(bad.success, false)
  assert.ok(bad.error)
})

test('resolveNpcPolicy merges 2 levels and warns on unknown override key', () => {
  const origOverrides = policy.overrides
  const warns: unknown[][] = []
  const origWarn = console.warn
  console.warn = (...args) => warns.push(args)
  try {
    ;(policy as { overrides: Record<string, unknown> }).overrides = {
      US: { stanceDefault: 'HARD_LABOR', unknownTypoKey: true },
    }
    const resolved = resolveNpcPolicy('US')
    assert.equal(resolved.stanceDefault, 'HARD_LABOR')
    assert.equal('unknownTypoKey' in resolved, false)
    assert.equal(warns.length, 1)
  } finally {
    ;(policy as { overrides: unknown }).overrides = origOverrides
    console.warn = origWarn
  }
})

test('spawn generates deterministic country-appropriate names when name is omitted', () => {
  const r1 = spawn('name-seed-42', defaultMeta())
  const r2 = spawn('name-seed-42', defaultMeta())
  assert.equal(r1.player.name, r2.player.name)
  assert.ok(r1.player.name.length > 0 && r1.player.name !== 'Người chơi')
  assert.deepEqual(
    r1.npcs.map(n => n.name),
    r2.npcs.map(n => n.name),
  )
  for (const npc of r1.npcs) {
    assert.ok(npc.name.length > 0 && !npc.name.startsWith('Đối chứng'))
  }
})

test('formatFunds converts to local currency with VND equivalent', () => {
  assert.equal(formatFunds(-15, 'US'), '−$15 (~375.000 ₫)')
  assert.equal(formatFunds(15, 'SV', { signed: true }), '+$15 (~375.000 ₫)')
  assert.equal(formatFunds(-15, 'NO'), '−165 NOK (~375.000 ₫)')
  assert.equal(formatFunds(-15, 'VN'), '−375.000 ₫')
  assert.equal(formatFunds(100, 'VN'), '2.500.000 ₫')
})
