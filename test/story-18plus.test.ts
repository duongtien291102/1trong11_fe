import assert from 'node:assert/strict'
import test from 'node:test'
import { eventById } from '../src/entities/game-session/model/catalog.ts'
import { choiceUnlocked, eligible, matchesConditions, resolveChoice, selectEvent } from '../src/entities/game-session/model/events.ts'
import { migrateRngState, seedValue } from '../src/entities/game-session/model/random.ts'
import { defaultContent, resolveMonth } from '../src/entities/game-session/model/simulation.ts'
import { defaultMeta, formatCastText, generateCast, spawn } from '../src/entities/game-session/model/spawn.ts'
import { hasActiveTag } from '../src/entities/game-session/model/tag-engine.ts'
import type { Choice, CountryId, GameEvent } from '../src/entities/game-session/model/types.ts'

test('spawn() generates deterministic cast without shifting actor.rng or rngState', () => {
  const seed = 'cast-determinism-2026'
  const run1 = spawn(seed, defaultMeta(), undefined, 'Người Chơi')
  const run2 = spawn(seed, defaultMeta(), undefined, 'Người Chơi')

  assert.deepEqual(run1.player.cast, run2.player.cast)
  assert.deepEqual(
    run1.npcs.map(n => n.cast),
    run2.npcs.map(n => n.cast),
  )

  // Verify cast exists and is non-empty for player + all 3 NPCs
  for (const actor of [run1.player, ...run1.npcs]) {
    assert.ok(actor.cast, `Missing cast for ${actor.countryId}`)
    assert.ok(actor.cast.cellBoss.length > 0)
    assert.ok(actor.cast.cellmate.length > 0)
    assert.ok(actor.cast.guard.length > 0)
    // actor.rng must still equal seedValue(seed + ':' + actor.countryId)
    assert.equal(actor.rng, seedValue(`${seed}:${actor.countryId}`))
    assert.deepEqual(actor.rngState, migrateRngState(actor.rng))
  }
  assert.deepEqual(run1.rngState, run1.player.rngState)

  // Verify generateCast determinism across all 4 countries and distinctness across seeds
  const countries: CountryId[] = ['US', 'VN', 'SV', 'NO']
  for (const countryId of countries) {
    const c1 = generateCast(countryId, { rng: seedValue(`s1:cast:${countryId}`) })
    const c2 = generateCast(countryId, { rng: seedValue(`s1:cast:${countryId}`) })
    assert.deepEqual(c1, c2)
  }
  const varied = new Set<string>()
  for (let i = 0; i < 12; i++) {
    varied.add(generateCast('VN', { rng: seedValue(`seed-${i}:cast:VN`) }).cellBoss)
  }
  assert.ok(varied.size >= 2)
})

test('formatCastText() interpolates {{cellBoss}}, {{cellmate}}, {{guard}} and falls back on legacy saves without cast', () => {
  const template = 'Đại bàng {{cellBoss}} cùng {{cellmate}} đối mặt {{guard}}, và {{cellBoss}} gật đầu.'
  const run = spawn('cast-interp-1', defaultMeta())
  run.player.cast = {
    cellBoss: 'Hùng Test',
    cellmate: 'Tuấn Test',
    guard: 'Đại úy Test',
  }

  assert.equal(
    formatCastText(template, run.player),
    'Đại bàng Hùng Test cùng Tuấn Test đối mặt Đại úy Test, và Hùng Test gật đầu.',
  )
  assert.equal(formatCastText('Không có placeholder', run.player), 'Không có placeholder')

  // Legacy save compatibility: cast === undefined falls back per countryId
  const legacyCountries: CountryId[] = ['US', 'VN', 'SV', 'NO']
  for (const countryId of legacyCountries) {
    const formatted = formatCastText(template, { countryId, cast: undefined })
    assert.equal(formatted.includes('{{cellBoss}}'), false)
    assert.equal(formatted.includes('{{cellmate}}'), false)
    assert.equal(formatted.includes('{{guard}}'), false)
  }

  // resolveChoice + resolveMonth also interpolate cast tokens in majorEvents, eventLog, and pauseReason
  const ev = eventById('EVT_SNITCH_01')!
  const snitchRun = spawn('cast-log-interp', { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['VN'] }, 'VN')
  snitchRun.player.cast = { cellBoss: 'Boss X', cellmate: 'Mate Y', guard: 'Guard Z' }
  snitchRun.player.served = 20
  snitchRun.currentMonth = 20
  const outcome = resolveChoice(snitchRun.player, ev, ev.choices[1]!, 20)
  assert.equal(outcome.includes('Guard Z'), true)
  assert.equal(outcome.includes('{{guard}}'), false)
  assert.equal(snitchRun.player.majorEvents.at(-1)?.title.includes('Guard Z'), true)
})

test('events.ts filters crimeCategories, excludedCrimeCategories, crimes, and excludedCrimes', () => {
  // 1. EVT_CRIME_WC_01: only WHITE_COLLAR / CYBER and minServedMonths: 25, phase: MID
  const wcEv = eventById('EVT_CRIME_WC_01')!
  assert.ok(wcEv)
  const midActor = spawn('filter-wc', defaultMeta()).player
  midActor.status = 'IN_PRISON'
  midActor.served = 25 // MID (13..48)

  midActor.crimeId = 'FRAUD' // WHITE_COLLAR
  assert.equal(eligible(wcEv, midActor, 'LAY_LOW', 25), true)
  midActor.crimeId = 'CYBERCRIME' // CYBER
  assert.equal(eligible(wcEv, midActor, 'LAY_LOW', 25), true)

  // Boundary: served = 24 (< 25) -> false
  midActor.served = 24
  assert.equal(eligible(wcEv, midActor, 'LAY_LOW', 24), false)
  midActor.served = 25

  // Disallowed crime categories
  for (const nonWcCrime of ['ASSAULT', 'ARMED_ROBBERY', 'DRUG_TRAFFICKING', 'ORGANIZED_CRIME']) {
    midActor.crimeId = nonWcCrime
    assert.equal(eligible(wcEv, midActor, 'LAY_LOW', 25), false, `${nonWcCrime} must not match EVT_CRIME_WC_01`)
  }
  // Missing/unknown crimeId -> false
  midActor.crimeId = 'UNKNOWN_CRIME_ID'
  assert.equal(eligible(wcEv, midActor, 'LAY_LOW', 25), false)

  // 2. EVT_US_LATE_01: US only, excludes federal crimes MONEY_LAUNDERING, DARKWEB_MARKET, ESPIONAGE_LEAK, CRYPTO_HEIST
  const usLateEv = eventById('EVT_US_LATE_01')!
  assert.ok(usLateEv)
  const lateActor = spawn('filter-us-late', defaultMeta()).player
  lateActor.countryId = 'US'
  lateActor.status = 'IN_PRISON'
  lateActor.served = 50 // LATE (> 48)
  lateActor.sentenceRemaining = 20 // <= 24
  lateActor.stats.rehab = 65 // >= 60

  lateActor.crimeId = 'FRAUD'
  assert.equal(eligible(usLateEv, lateActor, 'LAY_LOW', 50), true)
  lateActor.crimeId = 'ASSAULT'
  assert.equal(eligible(usLateEv, lateActor, 'LAY_LOW', 50), true)

  for (const excluded of ['MONEY_LAUNDERING', 'DARKWEB_MARKET', 'ESPIONAGE_LEAK', 'CRYPTO_HEIST']) {
    lateActor.crimeId = excluded
    assert.equal(eligible(usLateEv, lateActor, 'LAY_LOW', 50), false, `${excluded} must be excluded from EVT_US_LATE_01`)
  }
  lateActor.crimeId = 'FRAUD'
  for (const otherCountry of ['VN', 'SV', 'NO'] as CountryId[]) {
    lateActor.countryId = otherCountry
    assert.equal(eligible(usLateEv, lateActor, 'LAY_LOW', 50), false)
  }

  // 3. EVT_POST_02: POST_RELEASE, excludes WHITE_COLLAR and CYBER
  const post02 = eventById('EVT_POST_02')!
  assert.ok(post02)
  const postActor = spawn('filter-post02', defaultMeta()).player
  postActor.status = 'RELEASED'
  postActor.postMonth = 18
  postActor.stats.funds = 80

  postActor.crimeId = 'ASSAULT'
  assert.equal(eligible(post02, postActor, 'LAY_LOW', 80), true)
  postActor.crimeId = 'ARMED_ROBBERY'
  assert.equal(eligible(post02, postActor, 'LAY_LOW', 80), true)
  postActor.crimeId = 'FRAUD'
  assert.equal(eligible(post02, postActor, 'LAY_LOW', 80), false)
  postActor.crimeId = 'RANSOMWARE'
  assert.equal(eligible(post02, postActor, 'LAY_LOW', 80), false)

  // 4. Direct clause check for `crimes` whitelist
  assert.equal(matchesConditions({ allOf: [{ crimes: ['FRAUD', 'ASSAULT'] }] }, { ...postActor, crimeId: 'FRAUD' }), true)
  assert.equal(matchesConditions({ allOf: [{ crimes: ['FRAUD', 'ASSAULT'] }] }, { ...postActor, crimeId: 'ARSON' }), false)
})

test('requireArchetype gates choiceUnlocked() and resolveMonth(CHOOSE_EVENT_CHOICE)', () => {
  const wcEv = eventById('EVT_CRIME_WC_01')!
  const lockedChoice = wcEv.choices[2]! // requireArchetype: { archetype: 'CALCULATING', minScore: 4 }
  assert.deepEqual(lockedChoice.requireArchetype, { archetype: 'CALCULATING', minScore: 4 })

  const openChoice: Choice = wcEv.choices[0]!
  assert.equal(choiceUnlocked(openChoice, { archetypeScores: { DISCIPLINED: 0, PRAGMATIC_SURVIVOR: 0, DEFIANT: 0, CALCULATING: 0 } }), true)
  assert.equal(choiceUnlocked(lockedChoice, { archetypeScores: { DISCIPLINED: 5, PRAGMATIC_SURVIVOR: 5, DEFIANT: 5, CALCULATING: 3 } }), false)
  assert.equal(choiceUnlocked(lockedChoice, { archetypeScores: { DISCIPLINED: 0, PRAGMATIC_SURVIVOR: 0, DEFIANT: 0, CALCULATING: 4 } }), true)
  assert.equal(choiceUnlocked(lockedChoice, { archetypeScores: { DISCIPLINED: 0, PRAGMATIC_SURVIVOR: 0, DEFIANT: 0, CALCULATING: 7 } }), true)

  // Test resolveMonth CHOOSE_EVENT_CHOICE rejection when below threshold
  const run = spawn('archetype-gate-1', defaultMeta(), 'VN')
  run.currentMonth = 26
  run.lastResolvedMonth = 26
  run.currentPhase = 'WAITING_FOR_EVENT_CHOICE'
  run.pending = 'EVT_CRIME_WC_01'
  run.pendingEventId = 'EVT_CRIME_WC_01'
  run.player.crimeId = 'FRAUD'
  run.player.served = 26
  run.player.archetypeScores.CALCULATING = 3
  const fundsBefore = run.player.stats.funds

  const rejected = resolveMonth(
    run,
    { type: 'CHOOSE_EVENT_CHOICE', eventId: 'EVT_CRIME_WC_01', choiceIndex: 2, month: 26 },
    defaultContent(),
  )
  assert.equal(rejected.success, false)
  assert.equal(rejected.phase, 'WAITING_FOR_EVENT_CHOICE')
  assert.match(rejected.error ?? '', /Archetype/i)
  assert.equal(rejected.state.pending, 'EVT_CRIME_WC_01')
  assert.equal(rejected.state.player.stats.funds, fundsBefore)

  // Boundary: CALCULATING = 4 succeeds
  run.player.archetypeScores.CALCULATING = 4
  const accepted = resolveMonth(
    run,
    { type: 'CHOOSE_EVENT_CHOICE', eventId: 'EVT_CRIME_WC_01', choiceIndex: 2, month: 26 },
    defaultContent(),
  )
  assert.equal(accepted.success, true)
  assert.equal(accepted.state.pending, null)
  assert.equal(accepted.state.player.stats.funds, fundsBefore + 320)

  // Edge case: event whose ONLY choice is archetype-locked is skipped cleanly by resolveMonth
  const lockedOnlyEvent: GameEvent = {
    id: 'EVT_MOCK_LOCKED_ONLY',
    phase: 'EARLY',
    priority: 'MANDATORY',
    weight: 999,
    oneTime: true,
    conditions: { allOf: [{ countries: ['VN'] }] },
    title: 'Locked only',
    description: 'Only choice requires CALCULATING >= 10',
    choices: [
      {
        text: 'Locked',
        log: 'Locked',
        requireArchetype: { archetype: 'CALCULATING', minScore: 10 },
        effects: { stats: { sanity: 1 } },
      },
    ],
  }
  const freshRun = spawn('archetype-skip', defaultMeta(), 'VN')
  const skipped = resolveMonth(freshRun, { type: 'ADVANCE_MONTH', stance: 'LAY_LOW' }, { events: [lockedOnlyEvent] })
  assert.equal(skipped.success, true)
  assert.equal(skipped.state.pending, null)
})

test('Snitch logic fix: EVT_SNITCH_01 sets isSnitch without SNITCH_KNOWN, and exposure splits US/SV vs VN/NO', () => {
  const snitch01 = eventById('EVT_SNITCH_01')!
  const exposedGang = eventById('EVT_SNITCH_EXPOSED')!
  const exposedNonGang = eventById('EVT_SNITCH_EXPOSED_NON_GANG')!

  const actor = spawn('snitch-fix-1', defaultMeta(), 'VN').player
  actor.served = 20
  actor.flags.gangTier = 1
  actor.stats.rehab = 50
  const fundsBefore = actor.stats.funds

  // Accept snitch deal (choice 0)
  resolveChoice(actor, snitch01, snitch01.choices[0]!, 20)
  assert.equal(actor.flags.isSnitch, true)
  assert.equal(hasActiveTag(actor, 'SNITCH_KNOWN', 20), false)
  assert.equal(hasActiveTag(actor, 'BETRAYER', 20), false)
  assert.equal(actor.stats.funds, fundsBefore + 150)

  // Check eligible() country gating for EVT_SNITCH_EXPOSED vs EVT_SNITCH_EXPOSED_NON_GANG
  for (const cid of ['US', 'SV'] as CountryId[]) {
    const a = { ...structuredClone(actor), countryId: cid }
    assert.equal(eligible(exposedGang, a, 'LAY_LOW', 21), true, `EVT_SNITCH_EXPOSED should be eligible in ${cid}`)
    assert.equal(eligible(exposedNonGang, a, 'LAY_LOW', 21), false, `EVT_SNITCH_EXPOSED_NON_GANG must NOT be eligible in ${cid}`)
  }
  for (const cid of ['VN', 'NO'] as CountryId[]) {
    const a = { ...structuredClone(actor), countryId: cid }
    assert.equal(eligible(exposedGang, a, 'LAY_LOW', 21), false, `EVT_SNITCH_EXPOSED must NOT be eligible in ${cid}`)
    assert.equal(eligible(exposedNonGang, a, 'LAY_LOW', 21), true, `EVT_SNITCH_EXPOSED_NON_GANG should be eligible in ${cid}`)
  }

  // Non-snitch never triggers either exposed event
  const cleanActor = { ...structuredClone(actor), countryId: 'US' as CountryId }
  cleanActor.flags.isSnitch = false
  assert.equal(eligible(exposedGang, cleanActor, 'LAY_LOW', 21), false)
  cleanActor.countryId = 'VN'
  assert.equal(eligible(exposedNonGang, cleanActor, 'LAY_LOW', 21), false)

  // In VN/NO, selectEvent only triggers EVT_SNITCH_EXPOSED_NON_GANG when respect < 45 (plus roll)
  const vnHighRespect = structuredClone(actor)
  vnHighRespect.countryId = 'VN'
  vnHighRespect.stats.respect = 60
  for (let i = 0; i < 40; i++) {
    const picked = selectEvent(vnHighRespect, 'LAY_LOW', 21 + i, false, [exposedGang, exposedNonGang])
    assert.equal(picked, undefined)
  }

  // With respect < 45 in VN, EVT_SNITCH_EXPOSED_NON_GANG can trigger (never EVT_SNITCH_EXPOSED)
  const vnLowRespect = structuredClone(actor)
  vnLowRespect.countryId = 'VN'
  vnLowRespect.stats.respect = 10
  let triggeredId: string | undefined
  for (let i = 0; i < 100; i++) {
    const picked = selectEvent(vnLowRespect, 'LAY_LOW', 21 + i, false, [exposedGang, exposedNonGang])
    if (picked) {
      triggeredId = picked.id
      break
    }
  }
  assert.equal(triggeredId, 'EVT_SNITCH_EXPOSED_NON_GANG')

  // In US, EVT_SNITCH_EXPOSED triggers regardless of high respect (never EVT_SNITCH_EXPOSED_NON_GANG)
  const usHighRespect = structuredClone(actor)
  usHighRespect.countryId = 'US'
  usHighRespect.stats.respect = 80
  let usTriggeredId: string | undefined
  for (let i = 0; i < 100; i++) {
    const picked = selectEvent(usHighRespect, 'LAY_LOW', 21 + i, false, [exposedGang, exposedNonGang])
    if (picked) {
      usTriggeredId = picked.id
      break
    }
  }
  assert.equal(usTriggeredId, 'EVT_SNITCH_EXPOSED')

  // Resolving EVT_SNITCH_EXPOSED_NON_GANG choice 0 adds SNITCH_KNOWN & BETRAYER; choice 2 (CALCULATING>=5) clears isSnitch
  const vnVictim = structuredClone(actor)
  resolveChoice(vnVictim, exposedNonGang, exposedNonGang.choices[0]!, 25)
  assert.equal(hasActiveTag(vnVictim, 'SNITCH_KNOWN', 25), true)
  assert.equal(hasActiveTag(vnVictim, 'BETRAYER', 25), true)

  const vnMastermind = structuredClone(actor)
  vnMastermind.archetypeScores.CALCULATING = 5
  resolveChoice(vnMastermind, exposedNonGang, exposedNonGang.choices[2]!, 25)
  assert.equal(vnMastermind.flags.isSnitch, false)
})
