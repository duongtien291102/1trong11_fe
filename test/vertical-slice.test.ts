import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultContent, resolveMonth } from '../src/entities/game-session/model/simulation.ts'
import { spawn } from '../src/entities/game-session/model/spawn.ts'
import { migrateSaveGame_v2_3_to_v2_4 } from '../src/entities/game-session/model/storage.ts'
import { evaluateEventTags, hasActiveTag } from '../src/entities/game-session/model/tag-engine.ts'

test('Vertical Slice: VN 24-month milestone -> full run ending, real tag chain, deterministic & save/load invariant', () => {
  const content = defaultContent()
  const meta = { isFirstRun: false, hasCompletedRun: true, unlockedCountries: ['US', 'VN', 'SV', 'NO'] as const }

  function runToMonth(seed: string, maxMonths: number) {
    let run = spawn(seed, { ...meta, unlockedCountries: [...meta.unlockedCountries] }, 'VN')
    let atMonth24: typeof run | null = null

    for (let m = 1; m <= maxMonths && !run.ending; m++) {
      const adv = resolveMonth(run, { type: 'ADVANCE_MONTH', stance: 'TRAIN_STUDY' }, content)
      assert.equal(adv.success, true)
      run = adv.state
      while (run.pending && !run.ending) {
        const ch = resolveMonth(
          run,
          { type: 'CHOOSE_EVENT_CHOICE', eventId: run.pending, choiceIndex: 0, month: run.currentMonth },
          content,
        )
        assert.equal(ch.success, true)
        run = ch.state
      }
      if (run.currentMonth === 24 && !atMonth24) {
        atMonth24 = structuredClone(run)
      }
    }
    return { final: run, atMonth24 }
  }

  // 1. Deterministic replay
  const r1 = runToMonth('vs-vn-1', 240)
  const r2 = runToMonth('vs-vn-1', 240)
  assert.deepEqual(r1.final, r2.final)

  // 2. Verify 24-month checkpoint & real tag chain
  assert.ok(r1.atMonth24, 'Expected run to pass month 24')
  assert.equal(hasActiveTag(r1.atMonth24.player, 'GOOD_CONDUCT', 24), true) // Month 6: EVT_VN_EARLY_01 [0]
  assert.equal(hasActiveTag(r1.atMonth24.player, 'SNITCH_KNOWN', 24), true) // Month 16: EVT_SNITCH_01 [0]
  assert.equal(hasActiveTag(r1.atMonth24.player, 'BETRAYER', 24), true) // Month 23: EVT_SNITCH_EXPOSED [0]
  assert.equal(evaluateEventTags(r1.atMonth24.player, 'EVT_GANG_02', 24).locked, true)
  assert.equal(evaluateEventTags(r1.atMonth24.player, 'EVT_VN_AMNESTY', 24).weightMultiplier, 1.5)

  // 3. Reached ending cleanly without stalling
  assert.equal(r1.final.ending, 'REHABILITATED')
  assert.equal(r1.final.currentMonth, 85)

  // 4. Mid-game save/load at month 24 yields identical ending and final state
  const loaded = migrateSaveGame_v2_3_to_v2_4(JSON.stringify(r1.atMonth24))
  assert.equal(loaded.success, true)
  let resumed = loaded.data!
  for (let m = 25; m <= 240 && !resumed.ending; m++) {
    resumed = resolveMonth(resumed, { type: 'ADVANCE_MONTH', stance: 'TRAIN_STUDY' }, content).state
    while (resumed.pending && !resumed.ending) {
      resumed = resolveMonth(
        resumed,
        { type: 'CHOOSE_EVENT_CHOICE', eventId: resumed.pending, choiceIndex: 0, month: resumed.currentMonth },
        content,
      ).state
    }
  }
  assert.deepEqual(resumed, r1.final)
})
