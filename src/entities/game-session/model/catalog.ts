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
import type { Actor, Archetype, CountryId, Ending, EndingItem, FactItem, GameEvent, Purchase, PurchaseCategory, Stance, Stats } from './types.ts'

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
  category: PurchaseCategory
  countries?: CountryId[]
  excludedCountries?: CountryId[]
  stats?: Partial<Stats>
  riskBase?: number
  riskSv?: number
  riskNote?: string
}

export const purchaseCategoryLabels: Record<PurchaseCategory, string> = {
  canteen: 'Căng-tin',
  inmate: 'Bạn tù',
  black_market: 'Chợ đen',
}

export const purchases: Record<Purchase, PurchaseSpec> = {
  medicine: { name: 'Thuốc bổ (+5 sức khỏe)', cost: 30, category: 'canteen', stats: { health: 5 } },
  letter: { name: 'Gửi thư (+1 hậu phương)', cost: 50, category: 'canteen' },
  lawyer: { name: 'Tư vấn luật (+5 điểm % kỳ xét)', cost: 100, category: 'canteen' },
  discipline: { name: 'Chạy điểm (−1 vi phạm)', cost: 150, category: 'canteen' },
  vn_care_pack: { name: 'Cà phê & mì gói căng-tin (+5 tinh thần, +3 uy tín)', cost: 35, category: 'canteen', countries: ['VN'], stats: { sanity: 5, respect: 3 } },
  vn_vocational_books: { name: 'Sách học nghề & dầu gió (+4 cải tạo, +3 sức khỏe)', cost: 55, category: 'canteen', countries: ['VN'], stats: { rehab: 4, health: 3 } },
  us_commissary_snack: { name: 'Đồ Commissary & Radio (+6 tinh thần, +2 sức khỏe)', cost: 45, category: 'canteen', countries: ['US'], stats: { sanity: 6, health: 2 } },
  us_phone_card: { name: 'Thẻ gọi điện & JPay (+5 tinh thần, +2 cải tạo, +1 hậu phương)', cost: 70, category: 'canteen', countries: ['US'], stats: { sanity: 5, rehab: 2 } },
  sv_ration_trade: { name: 'Đổi khẩu phần & nước sạch (+6 sức khỏe, +3 tinh thần)', cost: 55, category: 'canteen', countries: ['SV'], stats: { health: 6, sanity: 3 } },
  sv_cell_protection: { name: 'Lệ phí bảo kê buồng (+7 uy tín, −2 cải tạo)', cost: 85, category: 'canteen', countries: ['SV'], stats: { respect: 7, rehab: -2 } },
  no_grocery_cook: { name: 'Siêu thị trại & tự nấu ăn (+6 sức khỏe, +6 tinh thần)', cost: 40, category: 'canteen', countries: ['NO'], stats: { health: 6, sanity: 6 } },
  no_course_material: { name: 'Giáo trình & đồ thể thao (+5 cải tạo, +4 sức khỏe)', cost: 65, category: 'canteen', countries: ['NO'], stats: { rehab: 5, health: 4 } },
  inmate_laundry: { name: 'Thuê bạn tù phụ việc & giặt đồ (+5 sức khỏe, +3 tinh thần, −1 cải tạo)', cost: 25, category: 'inmate', stats: { health: 5, sanity: 3, rehab: -1 } },
  inmate_intel: { name: 'Mua tin nội bộ khu giam (+6 uy tín, +3 tinh thần)', cost: 40, category: 'inmate', stats: { respect: 6, sanity: 3 }, riskNote: 'Nếu uy tín < 30: 25% bị lừa mất tiền' },
  inmate_smokes: { name: 'Thuốc lá & đồ trao đổi (+7 uy tín, +4 tinh thần, −2 cải tạo)', cost: 50, category: 'inmate', stats: { respect: 7, sanity: 4, rehab: -2 }, riskBase: 0.1, riskNote: '10% bị nhắc nhở (+1 vi phạm)' },
  bm_burner_phone: { name: 'Điện thoại lậu & SIM (+14 tinh thần, +1 hậu phương, −4 cải tạo)', cost: 110, category: 'black_market', stats: { sanity: 14, rehab: -4 }, riskBase: 0.25, riskSv: 0.4, riskNote: 'Bị khám buồng: tịch thu, +1 vi phạm, −6 cải tạo' },
  bm_hooch: { name: 'Rượu tự ủ / hàng giải sầu (+16 tinh thần, −5 sức khỏe, −4 cải tạo)', cost: 65, category: 'black_market', stats: { sanity: 16, health: -5, rehab: -4 }, riskBase: 0.2, riskSv: 0.35, riskNote: 'Bị phát hiện: +1 vi phạm, −5 sức khỏe' },
  bm_contraband_deal: { name: 'Tuồn hàng lậu / lót tay ngầm (+10 uy tín, bảo kê băng đảng, −5 cải tạo)', cost: 140, category: 'black_market', excludedCountries: ['NO'], stats: { respect: 10, rehab: -5 }, riskBase: 0.3, riskSv: 0.45, riskNote: 'Bị bắt quả tang: +2 vi phạm (dễ biệt giam)' },
}

const allPurchaseIds = Object.keys(purchases) as Purchase[]
export function purchasesForCountry(countryId: CountryId, category: PurchaseCategory = 'canteen'): Purchase[] {
  return allPurchaseIds.filter(id => {
    const spec = purchases[id]
    if (spec.category !== category) return false
    if (spec.countries && !spec.countries.includes(countryId)) return false
    return true
  })
}

export function purchaseRiskChance(action: Purchase, actor: Pick<Actor, 'countryId' | 'stats' | 'relationships'>): number {
  if (action === 'inmate_intel') return actor.stats.respect < 30 ? 0.25 : 0
  const spec = purchases[action]
  const base = actor.countryId === 'SV' && spec.riskSv !== undefined ? spec.riskSv : (spec.riskBase ?? 0)
  if (base <= 0 || spec.category !== 'black_market') return base
  const guardRel = actor.relationships?.guard ?? 0
  const mod = guardRel >= 4 ? -0.08 : guardRel <= -4 ? 0.08 : 0
  return Math.max(0.05, Math.min(0.85, base + mod))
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
