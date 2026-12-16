import rawCountries from '../data/countries.json' with { type: 'json' }
import crimes from '../data/crimes.json' with { type: 'json' }
import rawEvents from '../data/events.json' with { type: 'json' }
import micros from '../data/micro_events.json' with { type: 'json' }
import sources from '../data/sources.json' with { type: 'json' }
import policy from '../data/config/npc-policy.json' with { type: 'json' }
import type { CountryId, GameEvent, Ending, Purchase, Stance, Stats } from './types.ts'

export { crimes, micros, sources, policy }
export const countries = rawCountries
export const ids = countries.map(c => c.id as CountryId)
export const events = rawEvents as GameEvent[]

export function hydrateCatalog(data: {
  countries: unknown[]
  crimes: unknown[]
  events: unknown[]
  micros: unknown[]
  sources: unknown[]
  policy: Record<string, unknown>
}) {
  countries.splice(0, countries.length, ...(data.countries as typeof countries))
  crimes.splice(0, crimes.length, ...(data.crimes as typeof crimes))
  events.splice(0, events.length, ...(data.events as GameEvent[]))
  micros.splice(0, micros.length, ...(data.micros as typeof micros))
  sources.splice(0, sources.length, ...(data.sources as typeof sources))
  Object.assign(policy, data.policy)
  ids.splice(0, ids.length, ...countries.map(c => c.id as CountryId))
}
export function country(id: string) { return countries.find(c => c.id === id)! }
export function crime(id: string) { return crimes.find(c => c.id === id)! }
export function eventById(id: string) { return events.find(e => e.id === id)! }
export const statNames: Record<keyof Stats,string> = { health: 'Sức khỏe', sanity: 'Tinh thần', rehab: 'Cải tạo', respect: 'Uy tín', funds: 'Tiền lưu ký' }
export const stanceNames: Record<Stance,string> = { HARD_LABOR: 'Lao động chăm chỉ', TRAIN_STUDY: 'Tập luyện và đọc sách', SOCIALIZE: 'Giao du khu giam', LAY_LOW: 'Nằm im giữ mình' }
export const purchases: Record<Purchase,{ name: string; cost: number }> = {
  medicine: { name: 'Thuốc bổ (+5 sức khỏe)', cost: 30 }, letter: { name: 'Gửi thư (+1 hậu phương)', cost: 50 },
  lawyer: { name: 'Tư vấn luật (+5 điểm % kỳ xét)', cost: 100 }, discipline: { name: 'Chạy điểm (−1 vi phạm)', cost: 150 },
}
export const endings: Record<Ending,string> = { REHABILITATED: 'Hoàn lương', EXONERATED: 'Được minh oan', KINGPIN: 'Ông trùm trong song sắt', ESCAPED: 'Kẻ đào tẩu', RECIDIVIST: 'Tái phạm', DECEASED: 'Qua đời' }
export const eventTags: Record<string,string[]> = {
  EVT_INIT_01: ['GANG_PRESSURE'], EVT_FOOD_01: ['SURVIVAL'], EVT_GANG_01: ['GANG'], EVT_GANG_02: ['GANG'], EVT_GANG_03: ['GANG'],
  EVT_CONTRA_01: ['CONTRABAND'], EVT_RIOT_01: ['VIOLENCE','VIOLENT_OUTBREAK'], EVT_BULLY_01: ['VIOLENCE'], EVT_VISIT_01: ['FAMILY_VISIT'],
  EVT_VN_EARLY_01: ['DISCIPLINE_REHAB'], EVT_VN_MID_01: ['LABOR'], EVT_VN_MID_02: ['FAMILY_VISIT'], EVT_VN_AMNESTY_INFO: ['STATE_AMNESTY'], EVT_VN_AMNESTY: ['STATE_AMNESTY'],
  EVT_SV_LOCKDOWN: ['MILITARY_CONTROL','EXTREME_ISOLATION'], EVT_NO_EARLY_01: ['HUMANE_CARE'], EVT_NO_EARLY_02: ['EDUCATION'], EVT_NO_DEGREE: ['EDUCATION','PROGRESSION'],
  EVT_SNITCH_EXPOSED: ['VIOLENCE'], EVT_LEGAL_01: ['LEGAL_APPEAL'],
}
export const comparisonNotice = 'Parallel Simulation — Thought Experiment: Đây là kịch bản giả định đặt bốn nhân vật có cùng hồ sơ xuất phát, nhóm tội danh và mức án tham chiếu vào bốn hệ thống tư pháp khác nhau để đối chiếu cơ hội tiếp cận học tập, thăm gặp thân nhân, chăm sóc y tế, quy chế pháp lý và tái hòa nhập. Mức án tham chiếu trong trò chơi không phản ánh mức án thực tế giống nhau giữa các quốc gia ngoài đời thực.'
