import { monthlyCatalog } from './catalog.ts'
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
  const logs: Entry[] = []
  if (actor.status !== 'IN_PRISON') return logs
  const { ambient, passive, seasonal, monthlyConfig: config } = monthlyCatalog
  const used = new Set<string>()
  const eligible = (event: JournalEvent) => !used.has(event.id) && matchesConditions(event.conditions ?? {},actor,stance)
  function apply(event: JournalEvent, title: string) {
    changeStats(actor,event.effects)
    assess(actor)
    used.add(event.id)
    logs.push({ month, title, text:event.text, eventId:event.id })
  }
  if (random(actor) < config.ambientEventChance) {
    const [min,max] = config.ambientEventsPerMonth
    const count = min + Math.floor(random(actor) * (max - min + 1))
    for (let i = 0; i < count && actor.status === 'IN_PRISON'; i++) {
      const pool = ambient.filter(eligible)
      if (!pool.length) break
      apply(weighted(pool,e => e.weight,actor),'Sinh hoạt trong trại')
    }
  }
  if (actor.status === 'IN_PRISON' && stance && random(actor) < config.passiveEventChance) {
    const triggered = passive.filter(e => e.stance === stance && eligible(e) && random(actor) < e.chance)
    if (triggered.length) apply(triggered[Math.floor(random(actor) * triggered.length)]!,'Tác động của chế độ sinh hoạt')
  }
  if (actor.status === 'IN_PRISON' && random(actor) < config.seasonalEventChance) {
    const calendarMonth = (month - 1) % 12 + 1
    const pool = seasonal.filter(e => e.monthRange[0] <= calendarMonth && calendarMonth <= e.monthRange[1] && eligible(e))
    if (pool.length) apply(pool[Math.floor(random(actor) * pool.length)]!,'Chuyện theo mùa')
  }
  return logs
}
