import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applyMpInmateTransfer,
  applyMpOutsideAction,
  buildInitialMpGameState,
  resolveMpPlayerMonth,
} from '../src/domain/mpTurnEngine.ts'

test('MP inmate transfer schedules delayed causality effect with co-defendant name in eventLog', () => {
  const a = buildInitialMpGameState({
    roomSeed: 'mp-causality-1',
    playerId: 'p1',
    displayName: 'Minh',
    countryId: 'VN',
    crimeId: 'DRUG_TRAFFICKING',
    sentenceTotal: 36,
    initialStats: { health: 80, sanity: 80, rehab: 50, respect: 40, funds: 120 },
    familySupport: 2,
    gangTier: 0,
    isWrongful: false,
  })
  const b = buildInitialMpGameState({
    roomSeed: 'mp-causality-1',
    playerId: 'p2',
    displayName: 'Hải',
    countryId: 'VN',
    crimeId: 'DRUG_TRAFFICKING',
    sentenceTotal: 36,
    initialStats: { health: 65, sanity: 70, rehab: 50, respect: 40, funds: 40 },
    familySupport: 1,
    gangTier: 0,
    isWrongful: false,
  })

  const { actor } = applyMpInmateTransfer(a, b, 'SMUGGLE_MEDS', 1)
  assert.equal(actor.pendingEffects.length, 1)
  assert.equal(actor.pendingEffects[0]?.triggerMonth, 3)
  assert.ok(actor.pendingEffects[0]?.note?.includes('Hải'))

  const tuning = { monthlyDecay: { health: -1, sanity: -1 } }
  const m1 = resolveMpPlayerMonth(actor, 'LAY_LOW', tuning)
  const m2 = resolveMpPlayerMonth(m1, 'LAY_LOW', tuning)
  const m3 = resolveMpPlayerMonth(m2, 'LAY_LOW', tuning)
  assert.equal(m3.pendingEffects.length, 0)
  assert.ok(
    m3.eventLog.some(e => e.title === 'Hệ quả nhân quả' && e.text.includes('Hải')),
    'Expected delayed causality log entry naming co-defendant Hải at month 3',
  )
})

test('MP outside action RAID_STASH schedules delayed causality for actor and remaining inmates', () => {
  const actor = buildInitialMpGameState({
    roomSeed: 'mp-outside-1', playerId: 'p1', displayName: 'Long', countryId: 'US',
    crimeId: 'FRAUD', sentenceTotal: 36,
    initialStats: { health: 80, sanity: 80, rehab: 60, respect: 50, funds: 100 },
    familySupport: 2, gangTier: 0, isWrongful: false,
  })
  actor.player.status = 'released'
  const inmate = buildInitialMpGameState({
    roomSeed: 'mp-outside-1', playerId: 'p2', displayName: 'Nam', countryId: 'US',
    crimeId: 'FRAUD', sentenceTotal: 36,
    initialStats: { health: 80, sanity: 80, rehab: 60, respect: 50, funds: 100 },
    familySupport: 2, gangTier: 0, isWrongful: false,
  })
  const { actor: afterActor, updatedActives } = applyMpOutsideAction(actor, [inmate], null, 'RAID_STASH', 4)
  assert.equal(afterActor.pendingEffects.length, 1)
  assert.equal(afterActor.pendingEffects[0]?.triggerMonth, 6)
  assert.ok(afterActor.pendingEffects[0]?.note?.includes('Hệ quả từ Tháng 4'))
  const afterInmate = updatedActives.get('p2')!
  assert.equal(afterInmate.pendingEffects.length, 1)
  assert.ok(afterInmate.pendingEffects[0]?.note?.includes('Long'))
})
