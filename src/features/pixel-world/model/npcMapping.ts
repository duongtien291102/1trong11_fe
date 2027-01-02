import { relationshipStatus } from '../../../entities/game-session/model/causality.ts'
import type { ActorRelationships, GameEvent, PrisonCast, Run } from '../../../entities/game-session/model/types.ts'
import { SOLITARY_EVENT_STAND, zoneAt, type ZoneId } from './mapVn.ts'

export type NpcId =
  | 'cellmate' | 'cellBoss' | 'guard' | 'foreman' | 'instructor'
  | 'canteen_staff' | 'medic' | 'visitor' | 'visitation_guard' | 'waiting_inmate'

export const NPC_SHIFT_START_SEC = 30
export const NPC_SHIFT_WALK_SEC = 3

export interface NpcPlacement {
  id: NpcId
  name: string
  tx: number
  ty: number
  zone: ZoneId
  decorative?: boolean
  walking?: boolean
  hasPending?: boolean
  pendingPriority?: GameEvent['priority']
}

export const NPC_OVERRIDES: Record<string, NpcId> = {
  EVT_CELL_VN_01: 'cellmate', EVT_CELL_VN_02: 'cellmate', EVT_CELL_VN_03: 'cellmate',
  EVT_VN_EARLY_02: 'canteen_staff',
  EVT_VN_EARLY_05: 'medic', EVT_ILLNESS_01: 'medic', EVT_EMERGENCY_01: 'medic',
  EVT_SNITCH_01: 'guard', EVT_VN_AMNESTY_INFO: 'guard', EVT_VN_AMNESTY: 'guard',
}

export function resolveEventNpc(event: Pick<GameEvent, 'id' | 'tags'>): NpcId {
  if (NPC_OVERRIDES[event.id]) return NPC_OVERRIDES[event.id]!
  const tags = event.tags ?? []
  const has = (...ts: string[]) => ts.some(t => tags.includes(t))
  if (has('FAMILY_VISIT', 'FAMILY_REUNION', 'LEGAL', 'LEGAL_APPEAL')) return 'visitor'
  if (has('LABOR', 'PRISON_STRIKE')) return 'foreman'
  if (has('EDUCATION', 'VOCATIONAL_TRAINING')) return 'instructor'
  if (has('CONTRABAND', 'GANG', 'GANG_PRESSURE', 'GANG_WAR', 'VIOLENCE', 'VIOLENT_OUTBREAK')) return 'cellBoss'
  if (has('STATE_AMNESTY', 'MILITARY_CONTROL')) return 'guard'
  if (has('HUMANE_CARE')) return 'medic'
  if (has('DISCIPLINE_REHAB')) return 'guard'
  return 'cellmate'
}

const STATIC_NAMES: Record<Exclude<NpcId, 'cellmate' | 'cellBoss' | 'guard'>, string> = {
  foreman: 'Quản đốc Xưởng',
  instructor: 'Cán bộ Dạy nghề',
  canteen_staff: 'Nhân viên Căng-tin',
  medic: 'Y tá Bệnh xá',
  visitor: 'Thân nhân / Luật sư',
  visitation_guard: 'Cán bộ trực thăm gặp',
  waiting_inmate: 'Phạm nhân chờ thăm',
}

export function getNpcDisplayName(npcId: NpcId, cast?: PrisonCast): string {
  if (npcId === 'cellmate') return cast?.cellmate ?? 'Bạn cùng buồng'
  if (npcId === 'cellBoss') return cast?.cellBoss ?? 'Cầm đầu khu'
  if (npcId === 'guard') return cast?.guard ?? 'Quản giáo'
  return STATIC_NAMES[npcId]
}

const REL_DIALOGUE: Record<'cellmate' | 'cellBoss' | 'guard', [string, string, string]> = {
  cellmate: ['Có gì khó cứ nói tao, anh em chung buồng lo cho nhau.', 'Chiều nay đến phiên quét buồng đấy, nhớ giữ sức.', 'Mạnh ai nấy sống đi, đừng lại gần giường tao.'],
  cellBoss: ['Mày biết điều đấy. Cần đồ gì cứ ra sau bếp nhắn một câu.', 'Ở đây muốn yên thân thì phải hiểu luật buồng trước.', 'Mặt mày dạo này lấc cấc lắm, coi chừng đấy.'],
  guard: ['Thái độ cải tạo tốt, cố giữ đều đến kỳ xét giảm án.', 'Chấp hành đúng nội quy, không tụ tập gây rối.', 'Tôi đang để mắt đến hồ sơ của anh đấy.'],
}

const STATIC_DIALOGUE: Record<Exclude<NpcId, 'cellmate' | 'cellBoss' | 'guard'>, string> = {
  foreman: 'Định mức hôm nay còn dày lắm, vào bàn máy làm đi.',
  instructor: 'Tranh thủ đọc sách học nghề, ra ngoài còn có cái mà làm ăn.',
  canteen_staff: 'Mở sổ lưu ký mua gì thì báo sớm, mỗi tháng chỉ chốt một lượt.',
  medic: 'Thấy người mệt thì nghỉ hoặc mua thuốc bổ sớm, đừng để suy kiệt.',
  visitor: 'Gia đình vẫn ngóng tin ngoài này, cố gắng giữ sức khỏe nhé.',
  visitation_guard: 'Giữ trật tự trong phòng thăm gặp, hết giờ là về buồng ngay.',
  waiting_inmate: 'Sáng giờ chưa thấy nhà gửi giấy vào, chắc kẹt xe ngoài quốc lộ...',
}

export function getNpcDialogue(npcId: NpcId, relationships?: ActorRelationships): string {
  if (npcId === 'cellmate' || npcId === 'cellBoss' || npcId === 'guard') {
    const score = relationships?.[npcId] ?? 0
    const [pos, mid, neg] = REL_DIALOGUE[npcId]
    return score >= 2 ? pos : score <= -2 ? neg : mid
  }
  return STATIC_DIALOGUE[npcId]
}

export function getNpcRelationshipBadge(npcId: NpcId, relationships?: ActorRelationships) {
  if (npcId !== 'cellmate' && npcId !== 'cellBoss' && npcId !== 'guard') return null
  return relationshipStatus(relationships?.[npcId] ?? 0)
}

interface Anchor { id: Exclude<NpcId, 'visitor'>; morning: { tx: number; ty: number; zone: ZoneId }; afternoon: { tx: number; ty: number; zone: ZoneId }; decorative?: boolean }

const ROSTER: readonly Anchor[] = [
  { id: 'cellmate', morning: { tx: 23, ty: 20, zone: 'COURTYARD' }, afternoon: { tx: 13, ty: 21, zone: 'CELL_BLOCK' } },
  { id: 'cellBoss', morning: { tx: 33, ty: 22, zone: 'COURTYARD' }, afternoon: { tx: 46, ty: 36, zone: 'INFIRMARY_ALLEY' } },
  { id: 'guard', morning: { tx: 10, ty: 8, zone: 'WARD_NORTH' }, afternoon: { tx: 29, ty: 14, zone: 'COURTYARD' } },
  { id: 'foreman', morning: { tx: 48, ty: 21, zone: 'WORKSHOP' }, afternoon: { tx: 48, ty: 21, zone: 'WORKSHOP' } },
  { id: 'instructor', morning: { tx: 48, ty: 8, zone: 'LIBRARY' }, afternoon: { tx: 48, ty: 8, zone: 'LIBRARY' } },
  { id: 'canteen_staff', morning: { tx: 26, ty: 35, zone: 'CANTEEN' }, afternoon: { tx: 26, ty: 35, zone: 'CANTEEN' } },
  { id: 'medic', morning: { tx: 46, ty: 35, zone: 'INFIRMARY_ALLEY' }, afternoon: { tx: 46, ty: 35, zone: 'INFIRMARY_ALLEY' } },
  { id: 'visitation_guard', morning: { tx: 25, ty: 7, zone: 'VISITATION' }, afternoon: { tx: 25, ty: 7, zone: 'VISITATION' }, decorative: true },
  { id: 'waiting_inmate', morning: { tx: 33, ty: 9, zone: 'VISITATION' }, afternoon: { tx: 33, ty: 9, zone: 'VISITATION' }, decorative: true },
]

export function getNpcPositionForShift(npcId: Exclude<NpcId, 'visitor'>, elapsedSec: number) {
  const entry = ROSTER.find(a => a.id === npcId)!
  if (elapsedSec < NPC_SHIFT_START_SEC) return { ...entry.morning, walking: false }
  if (elapsedSec >= NPC_SHIFT_START_SEC + NPC_SHIFT_WALK_SEC) return { ...entry.afternoon, walking: false }
  const t = (elapsedSec - NPC_SHIFT_START_SEC) / NPC_SHIFT_WALK_SEC
  const walking = entry.morning.tx !== entry.afternoon.tx || entry.morning.ty !== entry.afternoon.ty
  return {
    tx: entry.morning.tx + (entry.afternoon.tx - entry.morning.tx) * t,
    ty: entry.morning.ty + (entry.afternoon.ty - entry.morning.ty) * t,
    zone: entry.afternoon.zone,
    walking,
  }
}

export function getNpcRoster(
  run: Pick<Run, 'player' | 'pending'>,
  elapsedSec: number,
  pendingEvent?: Pick<GameEvent, 'id' | 'tags' | 'priority'> | null,
): NpcPlacement[] {
  const pendingNpc = run.pending && pendingEvent ? resolveEventNpc(pendingEvent) : null
  const inSolitary = run.player.flags.solitaryMonths > 0
  const list: NpcPlacement[] = ROSTER.map(s => {
    const holdsPending = pendingNpc === s.id
    const pos = holdsPending && inSolitary
      ? { tx: SOLITARY_EVENT_STAND.tx, ty: SOLITARY_EVENT_STAND.ty, zone: 'SOLITARY' as ZoneId, walking: false }
      : getNpcPositionForShift(s.id, elapsedSec)
    return {
      id: s.id,
      name: getNpcDisplayName(s.id, run.player.cast),
      tx: pos.tx, ty: pos.ty,
      zone: zoneAt(pos.tx, pos.ty) ?? pos.zone,
      decorative: s.decorative,
      walking: pos.walking,
      hasPending: holdsPending,
      pendingPriority: holdsPending ? pendingEvent?.priority : undefined,
    }
  })

  if (pendingNpc === 'visitor') {
    const pos = inSolitary
      ? { tx: SOLITARY_EVENT_STAND.tx, ty: SOLITARY_EVENT_STAND.ty, zone: 'SOLITARY' as ZoneId }
      : { tx: 29, ty: 7, zone: 'VISITATION' as ZoneId }
    list.push({ id: 'visitor', name: getNpcDisplayName('visitor', run.player.cast), ...pos, walking: false, hasPending: true, pendingPriority: pendingEvent?.priority })
  }
  return list
}
