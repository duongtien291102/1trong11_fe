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

export function applyMonthlyEvents(actor: Actor, month: number, stance?: Stance): Entry[] {
  if (actor.status !== 'IN_PRISON') return []
  const { ambient, passive, seasonal, monthlyConfig: config } = monthlyCatalog
  const eligible = (event: JournalEvent) => matchesConditions(event.conditions ?? {}, actor, stance)
  function apply(event: JournalEvent, title: string): Entry[] {
    changeStats(actor, event.effects)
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
  if (micros.length > 0 && random(actor) < 0.35) {
    const micro = micros[Math.floor(random(actor) * micros.length)]!
    changeStats(actor, micro.effects)
    assess(actor)
    return [{ month, title: 'Chuyện trong tháng', text: micro.text, eventId: micro.id }]
  }
  const ambientPool = ambient.filter(eligible)
  if (ambientPool.length && random(actor) < config.ambientEventChance) {
    return apply(weighted(ambientPool, e => e.weight, actor), 'Sinh hoạt trong trại')
  }
  return []
}
