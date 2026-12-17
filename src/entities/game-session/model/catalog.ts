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
export interface PurchaseSpec {
  name: string
  cost: number
  countries?: CountryId[]
  stats?: Partial<Stats>
}

export const purchases: Record<Purchase, PurchaseSpec> = {
  medicine: { name: 'Thuốc bổ (+5 sức khỏe)', cost: 30, stats: { health: 5 } },
  letter: { name: 'Gửi thư (+1 hậu phương)', cost: 50 },
  lawyer: { name: 'Tư vấn luật (+5 điểm % kỳ xét)', cost: 100 },
  discipline: { name: 'Chạy điểm (−1 vi phạm)', cost: 150 },
  vn_care_pack: { name: 'Cà phê & mì gói căng-tin (+5 tinh thần, +3 uy tín)', cost: 35, countries: ['VN'], stats: { sanity: 5, respect: 3 } },
  vn_vocational_books: { name: 'Sách học nghề & dầu gió (+4 cải tạo, +3 sức khỏe)', cost: 55, countries: ['VN'], stats: { rehab: 4, health: 3 } },
  us_commissary_snack: { name: 'Đồ Commissary & Radio (+6 tinh thần, +2 sức khỏe)', cost: 45, countries: ['US'], stats: { sanity: 6, health: 2 } },
  us_phone_card: { name: 'Thẻ gọi điện & JPay (+5 tinh thần, +2 cải tạo, +1 hậu phương)', cost: 70, countries: ['US'], stats: { sanity: 5, rehab: 2 } },
  sv_ration_trade: { name: 'Đổi khẩu phần & nước sạch (+6 sức khỏe, +3 tinh thần)', cost: 55, countries: ['SV'], stats: { health: 6, sanity: 3 } },
  sv_cell_protection: { name: 'Lệ phí bảo kê buồng (+7 uy tín, −2 cải tạo)', cost: 85, countries: ['SV'], stats: { respect: 7, rehab: -2 } },
  no_grocery_cook: { name: 'Siêu thị trại & tự nấu ăn (+6 sức khỏe, +6 tinh thần)', cost: 40, countries: ['NO'], stats: { health: 6, sanity: 6 } },
  no_course_material: { name: 'Giáo trình & đồ thể thao (+5 cải tạo, +4 sức khỏe)', cost: 65, countries: ['NO'], stats: { rehab: 5, health: 4 } },
}

const allPurchaseIds = Object.keys(purchases) as Purchase[]
export function purchasesForCountry(countryId: CountryId): Purchase[] {
  return allPurchaseIds.filter(id => {
    const allowedCountries = purchases[id].countries
    return !allowedCountries || allowedCountries.includes(countryId)
  })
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
