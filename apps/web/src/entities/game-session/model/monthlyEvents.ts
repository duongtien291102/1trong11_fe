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

const ILLNESS_RE = /ho\b|sốt|lạnh|ốm|cúm|cảm|mệt|kiệt|đau|bụng|phổi|da\b|dị ứng|muỗi|ẩm|mốc|mất ngủ|thiếu ngủ|ngất|bệnh|trạm xá|y tế|thuốc|nước bẩn|ôi|thiu|đói|rét|nắng|viêm|nhiễm|nôn|tiêu chảy/i
const TENSION_RE = /đánh|cãi|xích mích|đe dọa|lục soát|khám|cúp nước|mất đồ|trộm|băng|dao|còi|chèn ép|bắt nạt|phạt|biên bản|hăm dọa|thù|phản bội|hàng cấm|lậu|nợ|căng thẳng|gầm ghè|ẩu đả|xô xát|máu|quản giáo|kiểm tra|cách ly|biệt giam/i

function applyPressureFromEvent(actor: Actor, text: string, effects: Partial<Stats>) {
  const isIllness = ILLNESS_RE.test(text)
  const isTension = TENSION_RE.test(text)
  let illnessDelta = 0
  let tensionDelta = 0
  if ((effects.health ?? 0) < 0) illnessDelta = isIllness ? 14 : isTension ? 4 : 9
  else if ((effects.health ?? 0) > 0) illnessDelta = -8
  if ((effects.sanity ?? 0) < 0 || (effects.respect ?? 0) < 0) tensionDelta = isTension ? 14 : isIllness ? 4 : 9
  else if ((effects.sanity ?? 0) > 0) tensionDelta = -6
  if (illnessDelta || tensionDelta) changePressures(actor, { illness: illnessDelta, tension: tensionDelta })
}

export function applyMonthlyEvents(actor: Actor, month: number, stance?: Stance, recent?: ReadonlySet<string>): Entry[] {
  if (actor.status !== 'IN_PRISON') return []
  const { ambient, passive, seasonal, monthlyConfig: config } = monthlyCatalog
  // `recent` holds journal lines the player saw lately; skipping them keeps the month-to-month feed from looping.
  const fresh = (event: { id: string }) => !recent?.has(event.id)
  const eligible = (event: JournalEvent) => fresh(event) && matchesConditions(event.conditions ?? {}, actor, stance)
  function apply(event: JournalEvent, title: string): Entry[] {
    changeStats(actor, event.effects)
    applyPressureFromEvent(actor, event.text, event.effects)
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
    applyPressureFromEvent(actor, micro.text, micro.effects)
    assess(actor)
    return [{ month, title: 'Chuyện trong tháng', text: micro.text, eventId: micro.id }]
  }
  const ambientPool = ambient.filter(eligible)
  if (ambientPool.length && random(actor) < config.ambientEventChance) {
    return apply(weighted(ambientPool, e => e.weight, actor), 'Sinh hoạt trong trại')
  }
  return []
}
