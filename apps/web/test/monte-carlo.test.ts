import assert from 'node:assert/strict'
import test from 'node:test'
import { choiceActualCost, choiceUnlocked } from '../src/entities/game-session/model/events.ts'
import { defaultContent, resolveMonth } from '../src/entities/game-session/model/simulation.ts'
import { spawn } from '../src/entities/game-session/model/spawn.ts'
import type { CountryId, Ending, Stance } from '../src/entities/game-session/model/types.ts'

type Strategy = 'HARD_LABOR' | 'TRAIN_STUDY' | 'SOCIALIZE' | 'LAY_LOW' | 'ADAPTIVE'

const COUNTRIES: readonly CountryId[] = ['US', 'VN', 'SV', 'NO']
const STRATEGIES: readonly Strategy[] = ['HARD_LABOR', 'TRAIN_STUDY', 'SOCIALIZE', 'LAY_LOW', 'ADAPTIVE']
const RUNS_PER_COMBO = 50 // 4 * 5 * 50 = 1,000 runs

export interface ComboStats {
  country: CountryId
  strategy: Strategy
  runs: number
  endings: Record<Ending, number>
  survivalRate: number
  avgHealth: number
  avgFunds: number
}

export function runMonteCarlo1000(): ComboStats[] {
  const content = defaultContent()
  const meta = { isFirstRun: false, hasCompletedRun: true, unlockedCountries: [...COUNTRIES] as CountryId[] }
  const results: ComboStats[] = []

  for (const countryId of COUNTRIES) {
    for (const strategy of STRATEGIES) {
      const endings: Record<Ending, number> = {
        REHABILITATED: 0,
        EXONERATED: 0,
        KINGPIN: 0,
        ESCAPED: 0,
        RECIDIVIST: 0,
        DECEASED: 0,
      }
      let survived = 0
      let sumHealth = 0
      let sumFunds = 0

      for (let i = 0; i < RUNS_PER_COMBO; i++) {
        let run = spawn(`mc-${countryId}-${strategy}-${i}`, meta, countryId)
        for (let step = 0; step < 300 && !run.ending; step++) {
          const p = run.player
          const stance: Stance =
            strategy === 'ADAPTIVE'
              ? p.stats.health < 50
                ? 'TRAIN_STUDY'
                : p.stats.funds < 40
                  ? 'HARD_LABOR'
                  : 'LAY_LOW'
              : strategy
          const adv = resolveMonth(run, { type: 'ADVANCE_MONTH', stance }, content)
          assert.equal(adv.success, true, `Advance failed on ${countryId}/${strategy}/${i}`)
          run = adv.state

          while (run.pending && !run.ending) {
            const ev = content.events.find(e => e.id === run.pending)!
            let choiceIdx = ev.choices.findIndex(
              c => choiceUnlocked(c, run.player) && (!c.dynamicCost || run.player.stats.funds >= choiceActualCost(c, run.player.countryId)),
            )
            if (choiceIdx < 0) choiceIdx = 0
            const ch = resolveMonth(
              run,
              { type: 'CHOOSE_EVENT_CHOICE', eventId: run.pending, choiceIndex: choiceIdx, month: run.currentMonth },
              content,
            )
            assert.equal(ch.success, true, `Choice failed on ${countryId}/${strategy}/${i}`)
            run = ch.state
          }
        }
        assert.ok(run.ending, `Run did not reach ending within 300 months: ${countryId}/${strategy}/${i}`)
        endings[run.ending]++
        if (run.ending !== 'DECEASED') survived++
        sumHealth += run.player.stats.health
        sumFunds += run.player.stats.funds
      }

      results.push({
        country: countryId,
        strategy,
        runs: RUNS_PER_COMBO,
        endings,
        survivalRate: (survived / RUNS_PER_COMBO) * 100,
        avgHealth: Math.round((sumHealth / RUNS_PER_COMBO) * 10) / 10,
        avgFunds: Math.round(sumFunds / RUNS_PER_COMBO),
      })
    }
  }
  return results
}

test('BUG-11: Monte Carlo 1,000 runs (4 countries x 5 strategies x 50 runs) complete cleanly without crashes or stuck states', () => {
  const stats = runMonteCarlo1000()
  assert.equal(stats.length, 20)
  const totalRuns = stats.reduce((s, r) => s + r.runs, 0)
  assert.equal(totalRuns, 1000)
})
