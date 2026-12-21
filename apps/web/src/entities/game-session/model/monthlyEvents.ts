import { changePressures } from './causality.ts'
import { micros, monthlyCatalog } from './catalog.ts'
import { matchesConditions } from './events.ts'
import { random, weighted } from './random.ts'
import { assess, changeStats } from './rules.ts'
import type { Actor, Entry, GameEvent, Stance, Stats } from './types.ts'

interface JournalEvent {
  id: string
  text: string
  effects: Partial<Stats>
  conditions?: GameEvent['conditions']
}

export function applyMonthlyEvents(actor: Actor, month: number, stance?: Stance, recent?: ReadonlySet<string>): Entry[] {
  if (actor.status !== 'IN_PRISON') return []
  const { ambient, passive, seasonal, monthlyConfig: config } = monthlyCatalog
  // `recent` holds journal lines the player saw lately; skipping them keeps the month-to-month feed from looping.
  const fresh = (event: { id: string }) => !recent?.has(event.id)
  const eligible = (event: JournalEvent) => fresh(event) && matchesConditions(event.conditions ?? {}, actor, stance)
  function applyPressureFromEffects(effects: Partial<Stats>) {
    const illnessDelta = (effects.health ?? 0) < 0 ? 12 : (effects.health ?? 0) > 0 ? -8 : 0
    const tensionDelta = (effects.sanity ?? 0) < 0 || (effects.respect ?? 0) < 0 ? 12 : (effects.sanity ?? 0) > 0 ? -6 : 0
    if (illnessDelta || tensionDelta) changePressures(actor, { illness: illnessDelta, tension: tensionDelta })
  }
  function apply(event: JournalEvent, title: string): Entry[] {
    changeStats(actor, event.effects)
    applyPressureFromEffects(event.effects)
    assess(actor)
    return [{ month, title, text: event.text, eventId: event.id }]
  }
  if (stance && random(actor) < config.passiveEventChance) {
    const triggered = passive.filter(e => e.stance === stance && eligible(e) && random(actor) < e.chance)
    if (triggered.length) {
      return apply(triggered[Math.floor(random(actor) * triggered.length)]!, 'Tác động của chế độ sinh hoạt')
    }
  }
  const calendarMonth = (month - 1) % 12 + 1
  const seasonalPool = seasonal.filter(e => e.monthRange[0] <= calendarMonth && calendarMonth <= e.monthRange[1] && eligible(e))
  if (seasonalPool.length && random(actor) < 0.25) {
    return apply(seasonalPool[Math.floor(random(actor) * seasonalPool.length)]!, 'Chuyện theo mùa')
  }
  const microPool = recent ? micros.filter(fresh) : micros
  if (microPool.length > 0 && random(actor) < 0.35) {
    const micro = microPool[Math.floor(random(actor) * microPool.length)]!
    changeStats(actor, micro.effects)
    applyPressureFromEffects(micro.effects)
    assess(actor)
    return [{ month, title: 'Chuyện trong tháng', text: micro.text, eventId: micro.id }]
  }
  const ambientPool = ambient.filter(eligible)
  if (ambientPool.length && random(actor) < config.ambientEventChance) {
    return apply(weighted(ambientPool, e => e.weight, actor), 'Sinh hoạt trong trại')
  }
  return []
}
