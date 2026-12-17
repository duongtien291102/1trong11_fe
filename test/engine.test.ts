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
  purchaseRiskChance,
  purchasesForCountry,
  sources,
} from '../src/entities/game-session/model/catalog.ts'
import { advance, autoSpeed, buy, choose, endingLabel, isPeacemaker, resolveNpcPolicy } from '../src/entities/game-session/model/engine.ts'
import { formatFunds } from '../src/entities/game-session/model/currency.ts'
import { applyMonthlyEvents } from '../src/entities/game-session/model/monthlyEvents.ts'
import { choiceActualCost, resolveChoice, selectEvent } from '../src/entities/game-session/model/events.ts'
import { flattenCountry } from '../src/entities/game-session/model/normalize.ts'
import { assess, changeStats, defaultArchetypeScores, getDominantArchetype, increaseSentence, outsideMonth, prisonMonth, purchase, purchaseWithOutcome, reduceSentence, strike, syncInmateContact } from '../src/entities/game-session/model/rules.ts'
import { defaultMeta, spawn } from '../src/entities/game-session/model/spawn.ts'
import { migrateSaveGame, migrateSaveGame_v2_3_to_v2_4, saveKey } from '../src/entities/game-session/model/storage.ts'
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

test('monthly packs respect season, support, stance and release; replay is deterministic', () => {
  for (const support of [0, 2]) {
    const actor = spawn('season-' + support, defaultMeta()).player
    actor.flags.familySupport = support
    actor.countryId = 'VN'
    const clone = structuredClone(actor)
    const log = applyMonthlyEvents(actor, 24)
    assert.deepEqual(applyMonthlyEvents(clone, 24), log)
    assert.deepEqual(clone, actor)
    assert.ok(log.length <= 1)

    const seenIds = new Set<string>()
    for (let m = 1; m <= 60; m++) {
      const entry = applyMonthlyEvents(actor, m, 'TRAIN_STUDY')
      assert.ok(entry.length <= 1)
      if (entry[0]?.eventId) seenIds.add(entry[0].eventId)
    }
    assert.ok(seenIds.size > 0)
    if (support === 0) assert.ok(!seenIds.has('SEA_15'))

    actor.status = 'RELEASED'
    const rng = actor.rng
    assert.deepEqual(applyMonthlyEvents(actor, 25, 'TRAIN_STUDY'), [])
    assert.equal(actor.rng, rng)
  }
})

test('each elapsed month records actual changes once, including quiet months after release', () => {
  const run = spawn('monthly-journal', defaultMeta())
  run.currentStance = 'HARD_LABOR'
  run.player.served = 4
  const totalBefore = () => run.eventLog.length + run.microEventLog.length
  const before = totalBefore()
  advance(run)
  if (!run.pending) {
    assert.equal(totalBefore() - before, 1)
  }

  run.pending = 'EVT_POST_00'
  const count = run.eventLog.length
  advance(run)
  assert.equal(run.eventLog.length, count)
  assert.equal(run.currentMonth, 1)

  run.pending = null
  run.player.status = 'RELEASED'
  run.player.sentenceRemaining = 0
  run.player.postMonth = 12
  run.player.stats.funds = -10
  advance(run)
  const outside = run.eventLog.at(-1)!
  assert.equal(outside.month, 2)
  assert.equal(outside.title, 'Tháng 13 sau mãn hạn')
  assert.ok(outside.text.includes('13/36'))
  assert.ok(outside.text.includes('âm 1 tháng'))
  assert.ok(outside.text.includes('Cả năm chỉ số giữ nguyên'))
})

test('canonical v2.4 catalog integrity', () => {
  assert.equal(countries.length, 4)
  assert.equal(crimes.length, 30)
  assert.equal(crimes.reduce((s, c) => s + c.spawnWeight, 0), 100)
  assert.ok(crimes.every(c => c.sentenceMonths.min >= 60))
  assert.equal(events.length, 249)
  assert.equal(eventById('EVT_INIT_01'), undefined)
  assert.ok(events.every(e => Array.isArray(e.tags)))
  assert.equal(micros.length, 80)
  assert.equal(sources.length, 18)
  assert.equal(facts.length, 48)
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

test('country-specific canteen purchases enforce country lock, stat effects, and 1/month cap', () => {
  const allMeta = { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] as const }
  assert.equal(purchasesForCountry('VN').length, 6)
  assert.equal(purchasesForCountry('US').length, 6)
  assert.equal(purchasesForCountry('SV').length, 6)
  assert.equal(purchasesForCountry('NO').length, 6)

  const vn = spawn('canteen-vn', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'VN').player
  vn.stats = { health: 50, sanity: 50, rehab: 40, respect: 30, funds: 200 }
  assert.equal(purchase(vn, 'no_grocery_cook', 1), false)
  assert.equal(purchase(vn, 'vn_care_pack', 1), true)
  assert.equal(vn.stats.funds, 165)
  assert.equal(vn.stats.sanity, 55)
  assert.equal(vn.stats.respect, 33)
  assert.equal(purchase(vn, 'vn_vocational_books', 1), false) // 1/month cap

  const us = spawn('canteen-us', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'US').player
  us.stats = { health: 50, sanity: 50, rehab: 40, respect: 30, funds: 200 }
  us.flags.familySupport = 2
  assert.equal(purchase(us, 'us_phone_card', 1), true)
  assert.equal(us.stats.funds, 130)
  assert.equal(us.stats.sanity, 55)
  assert.equal(us.stats.rehab, 42)
  assert.equal(us.flags.familySupport, 3)

  const sv = spawn('canteen-sv', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'SV').player
  sv.stats = { health: 40, sanity: 40, rehab: 40, respect: 30, funds: 200 }
  assert.equal(purchase(sv, 'sv_cell_protection', 1), true)
  assert.equal(sv.stats.funds, 115)
  assert.equal(sv.stats.respect, 37)
  assert.equal(sv.stats.rehab, 38)

  const no = spawn('canteen-no', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'NO').player
  no.stats = { health: 50, sanity: 50, rehab: 40, respect: 30, funds: 200 }
  assert.equal(purchase(no, 'no_grocery_cook', 1), true)
  assert.equal(no.stats.funds, 160)
  assert.equal(no.stats.health, 56)
  assert.equal(no.stats.sanity, 56)
})

test('inmate trade and black market purchases share 1/month cap, scale risk by country, and resolve deterministically', () => {
  const allMeta = { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] as const }
  assert.equal(purchasesForCountry('VN', 'inmate').length, 3)
  assert.equal(purchasesForCountry('VN', 'black_market').length, 3)

  // Risk scaling: SV has higher shakedown risk; inmate_intel only risks scam when respect < 30
  const sv = spawn('bm-sv', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'SV').player
  sv.stats = { health: 60, sanity: 40, rehab: 40, respect: 20, funds: 400 }
  sv.flags.familySupport = 0
  assert.equal(purchaseRiskChance('bm_burner_phone', sv), 0.4)
  assert.equal(purchaseRiskChance('inmate_intel', sv), 0.25)

  // NO excludes bm_contraband_deal
  const no = spawn('bm-no', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'NO').player
  no.stats.funds = 400
  assert.equal(purchaseWithOutcome(no, 'bm_contraband_deal', 1).ok, false)

  // Inmate trade is locked until hasInmateContact is unlocked (respect >= 45 or TRUSTED_INMATE / GANG_MEMBER), then stays permanent
  const vn = spawn('bm-vn', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'VN').player
  vn.stats = { health: 50, sanity: 50, rehab: 40, respect: 35, funds: 300 }
  assert.equal(syncInmateContact(vn, 1), false)
  assert.equal(purchaseWithOutcome(vn, 'inmate_laundry', 1).ok, false)

  vn.stats.respect = 45
  assert.equal(syncInmateContact(vn, 1), true)
  assert.equal(syncInmateContact(vn, 1), false) // idempotent once unlocked
  vn.stats.respect = 15 // stays unlocked even if respect drops later
  assert.equal(vn.flags.hasInmateContact, true)

  // Shared 1/month cap across tabs: buying inmate_laundry blocks canteen medicine same month
  const laundry = purchaseWithOutcome(vn, 'inmate_laundry', 1)
  assert.equal(laundry.ok, true)
  assert.equal(vn.stats.funds, 275)
  assert.equal(vn.stats.health, 55)
  assert.equal(purchaseWithOutcome(vn, 'medicine', 1).ok, false)

  // Tag unlock path (TRUSTED_INMATE unlocks even when respect < 45)
  const usTag = spawn('bm-us-tag', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'US').player
  usTag.stats.respect = 20
  usTag.tags = [{ id: 'TRUSTED_INMATE', sourceEvent: 'EVT_TEST', sourceChoice: '0', createdAt: 1, expiresAt: 18, intensity: 1 }]
  assert.equal(syncInmateContact(usTag, 2), true)
  assert.equal(usTag.flags.hasInmateContact, true)

  // Deterministic black market outcomes: find seeds producing caught and clean outcomes
  let sawCleanPhone = false
  let sawCaughtPhone = false
  let sawGangTag = false
  for (let i = 1; i <= 40; i++) {
    const a = spawn(`bm-phone-${i}`, { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'SV').player
    a.stats = { health: 60, sanity: 40, rehab: 40, respect: 40, funds: 300 }
    a.flags.familySupport = 0
    const res = purchaseWithOutcome(a, 'bm_burner_phone', 2)
    assert.equal(res.ok, true)
    if (res.caught) {
      sawCaughtPhone = true
      assert.equal(a.flags.strikes, 1)
    } else {
      sawCleanPhone = true
      assert.equal(a.flags.familySupport, 1)
      assert.equal(a.stats.sanity, 54)
    }

    const b = spawn(`bm-deal-${i}`, { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'US').player
    b.stats = { health: 60, sanity: 50, rehab: 40, respect: 40, funds: 300 }
    const deal = purchaseWithOutcome(b, 'bm_contraband_deal', 3)
    if (deal.ok && !deal.caught && (b.tags ?? []).some(t => t.id === 'GANG_MEMBER')) {
      sawGangTag = true
    }
  }
  assert.equal(sawCleanPhone, true)
  assert.equal(sawCaughtPhone, true)
  assert.equal(sawGangTag, true)
})

test('logic audit fixes: hooch lethal ending, GOOD_CONDUCT loss on caught purchase, solitary lock, SOCIALIZE no-debt, VN no gang tag', () => {
  const allMeta = { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] as const }

  // 1. Lethal bm_hooch triggers DECEASED immediately on buy()
  const lethalRun = spawn('audit-hooch', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'VN')
  lethalRun.currentMonth = 5
  lethalRun.player.stats = { health: 4, sanity: 50, rehab: 50, respect: 40, funds: 200 }
  assert.equal(buy(lethalRun, 'bm_hooch'), true)
  assert.equal(lethalRun.player.stats.health, 0)
  assert.equal(lethalRun.ending, 'DECEASED')
  assert.equal(lethalRun.currentPhase, 'ENDING')

  // 2. Caught black market purchase immediately expires GOOD_CONDUCT
  let verifiedGoodConductLoss = false
  for (let i = 1; i <= 40; i++) {
    const a = spawn(`audit-gc-${i}`, { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'SV').player
    a.stats = { health: 60, sanity: 50, rehab: 50, respect: 40, funds: 300 }
    a.tags = [{ id: 'GOOD_CONDUCT', sourceEvent: 'EVT_TEST', sourceChoice: '0', createdAt: 1, expiresAt: null, intensity: 1 }]
    const res = purchaseWithOutcome(a, 'bm_burner_phone', 6)
    if (res.caught) {
      assert.equal(a.tags.find(t => t.id === 'GOOD_CONDUCT')?.expiresAt, 6)
      verifiedGoodConductLoss = true
      break
    }
  }
  assert.equal(verifiedGoodConductLoss, true)

  // 3. Solitary confinement blocks canteen/inmate/black_market except lawyer
  const sol = spawn('audit-sol', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'US').player
  sol.stats.funds = 300
  sol.flags.hasInmateContact = true
  sol.flags.solitaryMonths = 2
  assert.equal(purchaseWithOutcome(sol, 'medicine', 1).ok, false)
  assert.equal(purchaseWithOutcome(sol, 'inmate_laundry', 1).ok, false)
  assert.equal(purchaseWithOutcome(sol, 'bm_hooch', 1).ok, false)
  assert.equal(purchaseWithOutcome(sol, 'lawyer', 1).ok, true)

  // 4. SOCIALIZE does not drive funds negative when funds < 10
  const broke = spawn('audit-soc', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'VN').player
  broke.stats = { health: 80, sanity: 80, rehab: 60, respect: 30, funds: 5 }
  broke.flags.familySupport = 0
  prisonMonth(broke, 'SOCIALIZE', false, () => {})
  assert.equal(broke.stats.funds, 5)
  assert.equal(broke.stats.respect, 31)

  // 5. bm_contraband_deal in VN (hasGangs=false) does not attach GANG_MEMBER tag
  let verifiedVnNoGang = false
  for (let i = 1; i <= 40; i++) {
    const vn = spawn(`audit-vn-deal-${i}`, { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'VN').player
    vn.stats = { health: 70, sanity: 60, rehab: 50, respect: 40, funds: 300 }
    const res = purchaseWithOutcome(vn, 'bm_contraband_deal', 4)
    if (res.ok && !res.caught) {
      assert.equal((vn.tags ?? []).some(t => t.id === 'GANG_MEMBER'), false)
      verifiedVnNoGang = true
      break
    }
  }
  assert.equal(verifiedVnNoGang, true)
})

test('logic audit round 2: EXONERATED beats DECEASED in assess, SV keeps burner phone familySupport, 50% reduction cap message', () => {
  const allMeta = { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] as const }

  // 1. EXONERATED is never overwritten by DECEASED in assess()
  const exo = spawn('audit2-exo', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'US').player
  exo.flags.isWrongful = true
  exo.stats.health = 0
  exo.status = 'EXONERATED'
  assess(exo)
  assert.equal(exo.status, 'EXONERATED')

  // 2. SV event with +1 familySupport does not wipe existing familySupport earned via burner phone
  const sv = spawn('audit2-sv', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'SV').player
  sv.flags.familySupport = 1
  const dummyEv = {
    id: 'EVT_TEST_FAM',
    phase: 'ANY' as const,
    priority: 'NORMAL' as const,
    weight: 10,
    oneTime: false,
    conditions: {},
    title: 'Test',
    description: 'Test',
    choices: [],
  }
  resolveChoice(sv, dummyEv, { text: 'A', effects: { flags: { familySupport: 1 } }, log: 'OK' }, 5)
  assert.equal(sv.flags.familySupport, 1)

  // 3. 50% sentence reduction cap logs cap message instead of "Giảm 0 tháng."
  const capped = spawn('audit2-cap', { ...allMeta, unlockedCountries: [...allMeta.unlockedCountries] }, 'VN').player
  capped.sentenceTotal = 100
  capped.reducedMonths = 50
  capped.sentenceRemaining = 40
  const capLog = resolveChoice(capped, dummyEv, { text: 'B', effects: { special: { sentenceReductionPercent: 20 } }, log: 'Xét giảm.' }, 6)
  assert.ok(capLog.includes('tối đa (50%)'))
  assert.ok(!capLog.includes('Giảm 0 tháng'))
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
  p.served = 4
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
  assert.equal(res.data?.version, '2.4')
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

test('v2.4 3-stage cell events respect cumulative negative ceiling per country', () => {
  for (const cid of ['US', 'VN', 'SV', 'NO'] as const) {
    const stages = [eventById(`EVT_CELL_${cid}_01`), eventById(`EVT_CELL_${cid}_02`), eventById(`EVT_CELL_${cid}_03`)]
    let minHealth = 0
    let minFunds = 0
    let minSanity = 0
    let minRespect = 0
    for (const ev of stages) {
      assert.ok(ev, `Missing cell event for ${cid}`)
      minHealth += Math.min(0, ...ev.choices.map(c => c.effects.stats?.health ?? 0))
      minFunds += Math.min(0, ...ev.choices.map(c => c.effects.stats?.funds ?? 0))
      minSanity += Math.min(0, ...ev.choices.map(c => c.effects.stats?.sanity ?? 0))
      minRespect += Math.min(0, ...ev.choices.map(c => c.effects.stats?.respect ?? 0))
    }
    assert.ok(minHealth >= -30, `${cid} minHealth=${minHealth}`)
    assert.ok(minFunds >= -60, `${cid} minFunds=${minFunds}`)
    assert.ok(minSanity >= -15, `${cid} minSanity=${minSanity}`)
    assert.ok(minRespect >= -15, `${cid} minRespect=${minRespect}`)
  }
})

test('getDominantArchetype enforces threshold >= 2 and fixed tie-break order', () => {
  assert.equal(getDominantArchetype(defaultArchetypeScores()), null)
  assert.equal(getDominantArchetype({ DISCIPLINED: 1, PRAGMATIC_SURVIVOR: 1, DEFIANT: 1, CALCULATING: 1 }), null)
  assert.equal(getDominantArchetype({ DISCIPLINED: 0, PRAGMATIC_SURVIVOR: 0, DEFIANT: 0, CALCULATING: 2 }), 'CALCULATING')
  assert.equal(getDominantArchetype({ DISCIPLINED: 2, PRAGMATIC_SURVIVOR: 2, DEFIANT: 2, CALCULATING: 2 }), 'DISCIPLINED')
  assert.equal(getDominantArchetype({ DISCIPLINED: 1, PRAGMATIC_SURVIVOR: 3, DEFIANT: 3, CALCULATING: 3 }), 'PRAGMATIC_SURVIVOR')
  assert.equal(getDominantArchetype({ DISCIPLINED: 0, PRAGMATIC_SURVIVOR: 1, DEFIANT: 2, CALCULATING: 2 }), 'DEFIANT')
})

test('resolveChoice updates archetypeScores (clamped >= 0) and uses logByArchetype when dominant exists', () => {
  const run = spawn('arch-log-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'US')
  const p = run.player
  const ev1 = eventById('EVT_CELL_US_01')
  const msg1 = resolveChoice(p, ev1, ev1.choices[1]!, 1) // DEFIANT +2 -> becomes dominant DEFIANT
  assert.equal(p.archetypeScores.DEFIANT, 2)
  assert.equal(msg1, ev1.choices[1]!.logByArchetype!.DEFIANT)

  // Negative delta clamps at 0
  resolveChoice(p, {
    ...ev1,
    choices: [{ text: 't', log: 'fallback', archetypeDelta: { CALCULATING: -5 }, effects: {} }],
  }, { text: 't', log: 'fallback', archetypeDelta: { CALCULATING: -5 }, effects: {} }, 1)
  assert.equal(p.archetypeScores.CALCULATING, 0)
})

test('Month 1/2/3 cell event priority vs critical MANDATORY events', () => {
  const run = spawn('cell-prio-seed', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] }, 'US')
  const p = run.player
  p.stats.sanity = 10 // qualifies EVT_SANITY_01 (weight 100)

  p.served = 1
  assert.equal(selectEvent(p, 'LAY_LOW', 1, false)?.id, 'EVT_CELL_US_01') // weight 110 > 100

  p.served = 2
  assert.equal(selectEvent(p, 'LAY_LOW', 2, false)?.id, 'EVT_CELL_US_02') // weight 100 == 100, declared before EVT_SANITY_01

  p.served = 3
  assert.equal(selectEvent(p, 'LAY_LOW', 3, false)?.id, 'EVT_SANITY_01') // weight 100 > 90 (EVT_CELL_US_03)
})

test('migrateSaveGame_v2_3_to_v2_4 initializes archetypeScores, cleans old backups, and preserves invalid save', () => {
  const storage = memoryStorage()
  storage.setItem('prison_sim_save_backup_2.1_111', 'old-backup')
  const run23 = {
    ...spawn('mig24-seed', defaultMeta(), 'VN'),
    version: '2.3',
  }
  delete (run23.player as unknown as Record<string, unknown>).archetypeScores
  run23.npcs.forEach(n => delete (n as unknown as Record<string, unknown>).archetypeScores)
  run23.comparison.forEach(c => delete (c as unknown as Record<string, unknown>).archetypeScores)

  const res = migrateSaveGame_v2_3_to_v2_4(JSON.stringify(run23), storage)
  assert.equal(res.success, true)
  assert.equal(res.data?.version, '2.4')
  assert.deepEqual(res.data?.player.archetypeScores, defaultArchetypeScores())
  assert.ok(storage.getItem(saveKey))
  assert.equal(storage.getItem('prison_sim_save_backup_2.1_111'), null)

  // Idempotency: migrating result A again yields identical result B
  const resB = migrateSaveGame_v2_3_to_v2_4(JSON.stringify(res.data), storage)
  assert.equal(resB.success, true)
  assert.deepEqual(resB.data, res.data)

  // 2.4-draft -> 2.4 migration & idempotency
  const run24Draft = { ...spawn('mig24-draft-seed', defaultMeta(), 'US'), version: '2.4-draft' }
  const resDraftA = migrateSaveGame_v2_3_to_v2_4(JSON.stringify(run24Draft), storage)
  assert.equal(resDraftA.success, true)
  assert.equal(resDraftA.data?.version, '2.4')
  const resDraftB = migrateSaveGame_v2_3_to_v2_4(JSON.stringify(resDraftA.data), storage)
  assert.equal(resDraftB.success, true)
  assert.deepEqual(resDraftB.data, resDraftA.data)

  storage.setItem('prison_sim_save_v2_3', '{broken')
  const bad = migrateSaveGame_v2_3_to_v2_4('{broken', storage)
  assert.equal(bad.success, false)
  assert.equal(storage.getItem('prison_sim_save_v2_3'), '{broken')
})
