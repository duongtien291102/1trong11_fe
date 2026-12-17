import rawCountries from '../data/countries.json' with { type: 'json' }
import crimes from '../data/crimes.json' with { type: 'json' }
import rawEndings from '../data/endings.json' with { type: 'json' }
import rawEvents from '../data/events.json' with { type: 'json' }
import rawFacts from '../data/facts.json' with { type: 'json' }
import microData from '../data/micro_events.json' with { type: 'json' }
import ambientData from '../data/ambient_events.json' with { type: 'json' }
import passiveData from '../data/passive_events.json' with { type: 'json' }
import seasonalData from '../data/seasonal_events.json' with { type: 'json' }
import configData from '../data/config/event-engine.json' with { type: 'json' }
import { monthlyCatalogSchema } from './monthlyCatalog.ts'
import sources from '../data/sources.json' with { type: 'json' }
import policy from '../data/config/npc-policy.json' with { type: 'json' }
import type { Archetype, CountryId, Ending, EndingItem, FactItem, GameEvent, Purchase, Stance, Stats } from './types.ts'

export const monthlyCatalog = monthlyCatalogSchema.parse({
  micros:microData, ambient:ambientData.events, passive:[...passiveData.riskEvents,...passiveData.benefitEvents],
  seasonal:seasonalData.events, monthlyConfig:configData,
})
export const micros = monthlyCatalog.micros
export { crimes, sources, policy }
export const countries = rawCountries
export const ids = countries.map(c => c.id as CountryId)
export const events = rawEvents as GameEvent[]
export const facts: FactItem[] = (rawFacts as FactItem[]).filter(f => f.collectionStatus === 'DONE')
export const endingsList: EndingItem[] = rawEndings as EndingItem[]

export function country(id: string) { return countries.find(c => c.id === id)! }
export function crime(id: string) { return crimes.find(c => c.id === id)! }
export function eventById(id: string) { return events.find(e => e.id === id)! }
export function endingById(id: Ending) { return endingsList.find(e => e.id === id) }

export const statNames: Record<keyof Stats,string> = { health: 'Sức khỏe', sanity: 'Tinh thần', rehab: 'Cải tạo', respect: 'Uy tín', funds: 'Tiền lưu ký' }
export const stanceNames: Record<Stance,string> = { HARD_LABOR: 'Lao động chăm chỉ', TRAIN_STUDY: 'Tập luyện và đọc sách', SOCIALIZE: 'Giao du khu giam', LAY_LOW: 'Nằm im giữ mình' }
export const purchases: Record<Purchase,{ name: string; cost: number }> = {
  medicine: { name: 'Thuốc bổ (+5 sức khỏe)', cost: 30 }, letter: { name: 'Gửi thư (+1 hậu phương)', cost: 50 },
  lawyer: { name: 'Tư vấn luật (+5 điểm % kỳ xét)', cost: 100 }, discipline: { name: 'Chạy điểm (−1 vi phạm)', cost: 150 },
}
export const endings: Record<Ending,string> = {
  REHABILITATED: 'Hoàn lương', EXONERATED: 'Được minh oan', KINGPIN: 'Ông trùm trong song sắt',
  ESCAPED: 'Kẻ đào tẩu', RECIDIVIST: 'Tái phạm', DECEASED: 'Qua đời',
}
export const archetypeLabels: Record<Archetype, string> = {
  DISCIPLINED: 'Kỷ luật & Nề nếp',
  PRAGMATIC_SURVIVOR: 'Thực dụng & Thận trọng',
  DEFIANT: 'Cứng rắn & Phản kháng',
  CALCULATING: 'Tính toán & Mưu lược',
}

export function hydrateCatalog(data: {
  countries: unknown[]
  crimes: unknown[]
  events: unknown[]
  micros: typeof micros
  ambient: typeof monthlyCatalog.ambient
  passive: typeof monthlyCatalog.passive
  seasonal: typeof monthlyCatalog.seasonal
  monthlyConfig: typeof monthlyCatalog.monthlyConfig
  sources: unknown[]
  facts?: FactItem[]
  endings?: EndingItem[]
  policy: Record<string, unknown>
}) {
  countries.splice(0, countries.length, ...(data.countries as typeof countries))
  crimes.splice(0, crimes.length, ...(data.crimes as typeof crimes))
  events.splice(0, events.length, ...(data.events as GameEvent[]))
  micros.splice(0, micros.length, ...data.micros)
  monthlyCatalog.ambient = data.ambient
  monthlyCatalog.passive = data.passive
  monthlyCatalog.seasonal = data.seasonal
  monthlyCatalog.monthlyConfig = data.monthlyConfig
  sources.splice(0, sources.length, ...(data.sources as typeof sources))
  if (data.facts) {
    facts.splice(0, facts.length, ...data.facts.filter(f => f.collectionStatus === 'DONE'))
  }
  if (data.endings) {
    endingsList.splice(0, endingsList.length, ...data.endings)
  }
  Object.assign(policy, data.policy)
  ids.splice(0, ids.length, ...countries.map(c => c.id as CountryId))
}

export const comparisonNotice = 'Parallel Simulation — Thought Experiment: Đây là kịch bản giả định đặt bốn nhân vật có cùng hồ sơ xuất phát, nhóm tội danh và mức án tham chiếu vào bốn hệ thống tư pháp khác nhau để đối chiếu cơ hội tiếp cận học tập, thăm gặp thân nhân, chăm sóc y tế, quy chế pháp lý và tái hòa nhập. Mức án tham chiếu trong trò chơi không phản ánh mức án thực tế giống nhau giữa các quốc gia ngoài đời thực.'
