export const MAP_WIDTH = 48
export const MAP_HEIGHT = 36
export const TILE_SIZE = 16
export const WALK_SPEED = 4.5

export const TILE_WALKABLE = 0
export const TILE_WALL = 1
export const TILE_SOLITARY_DOOR = 2

export type ZoneId =
  | 'WARD_NORTH'
  | 'VISITATION'
  | 'LIBRARY'
  | 'CELL_BLOCK'
  | 'COURTYARD'
  | 'WORKSHOP'
  | 'SOLITARY'
  | 'CANTEEN'
  | 'INFIRMARY_ALLEY'

export interface TilePoint { tx: number; ty: number }

export interface ZoneInfo {
  id: ZoneId
  label: string
  shortLabel: string
  x1: number; y1: number; x2: number; y2: number
  anchor: TilePoint
  floorColor: string
  floorAltColor: string
}

export interface PropRect {
  x: number; y: number; w: number; h: number
  kind: 'bed' | 'desk' | 'table' | 'machine' | 'shelf' | 'bench' | 'counter' | 'med_bed' | 'board' | 'crate'
}

export interface InteractivePropDef {
  id: 'courtyard_board' | 'player_bed' | 'solitary_bars'
  zone: ZoneId
  x1: number; y1: number; x2: number; y2: number
  label: string
  action: 'instructions' | 'flavor'
  flavorTitle?: string
  flavorText?: string
}

export const INTERACTIVE_PROPS: readonly InteractivePropDef[] = [
  {
    id: 'courtyard_board', zone: 'COURTYARD', x1: 27, y1: 13, x2: 28, y2: 13,
    label: 'Bảng tin nội quy', action: 'instructions',
  },
  {
    id: 'player_bed', zone: 'CELL_BLOCK', x1: 4, y1: 18, x2: 5, y2: 18,
    label: 'Giường của bạn', action: 'flavor',
    flavorTitle: 'Giường của bạn',
    flavorText: 'Bạn ngồi xuống mép giường gỗ cứng, trần buồng giam ám mùi ẩm mốc...',
  },
  {
    id: 'solitary_bars', zone: 'SOLITARY', x1: 15, y1: 29, x2: 16, y2: 30,
    label: 'Song sắt biệt giam', action: 'flavor',
    flavorTitle: 'Song sắt biệt giam',
    flavorText: 'Qua khe song sắt lạnh ngắt, hành lang ngoài kia yên ắng đến rợn người.',
  },
]

export const ZONE_INTRO_TOASTS: Record<ZoneId, string> = {
  CELL_BLOCK: 'Buồng giam A: Bấm Space cạnh giường để Nằm im, hoặc xa giường để Giao du.',
  COURTYARD: 'Sân chung: Khu giao du chính. Bảng tin phía bắc chứa nội quy & hướng dẫn.',
  WORKSHOP: 'Xưởng lao động: Bấm Space để Lao động chăm chỉ kiếm tiền lưu ký & cải tạo.',
  LIBRARY: 'Thư viện & Lớp học nghề: Bấm Space để Tập luyện & Học nghề.',
  WARD_NORTH: 'Nhà quản giáo: Nơi xử lý kỷ luật, đặc xá và hỏi cung.',
  VISITATION: 'Phòng thăm gặp: Thân nhân và luật sư xuất hiện ở đây khi có sự kiện.',
  CANTEEN: 'Căng-tin: Mở sổ lưu ký mua đồ thiết yếu (tối đa 1 lần/tháng).',
  INFIRMARY_ALLEY: 'Bệnh xá & Góc khuất: Chăm sóc sức khỏe và giao dịch ngầm sau bếp.',
  SOLITARY: 'Khu biệt giam: Cửa đã khóa. Có thể Viết đơn khiếu nại hoặc Gọi luật sư.',
}

export function findInteractivePropAt(tx: number, ty: number): InteractivePropDef | null {
  const x = Math.floor(tx), y = Math.floor(ty)
  return INTERACTIVE_PROPS.find(p => x >= p.x1 && x <= p.x2 && y >= p.y1 && y <= p.y2) ?? null
}

export function findNearbyInteractiveProp(px: number, py: number, maxDist: number): InteractivePropDef | null {
  let best: InteractivePropDef | null = null, bestDist = maxDist
  for (const p of INTERACTIVE_PROPS) {
    const cx = (p.x1 + p.x2 + 1) / 2, cy = (p.y1 + p.y2 + 1) / 2
    const d = Math.hypot(cx - px, cy - py)
    if (d <= bestDist) { bestDist = d; best = p }
  }
  return best
}

export const PLAYER_SPAWN: TilePoint = { tx: 8, ty: 18 }
export const PLAYER_BED: TilePoint = { tx: 6, ty: 18 }
export const SOLITARY_SPAWN: TilePoint = { tx: 8, ty: 29 }
export const SOLITARY_EVENT_STAND: TilePoint = { tx: 14, ty: 29 }

export const ZONES: readonly ZoneInfo[] = [
  { id: 'WARD_NORTH', label: 'Nhà quản giáo & Hỏi cung', shortLabel: 'Quản giáo', x1: 2, y1: 2, x2: 15, y2: 10, anchor: { tx: 8, ty: 6 }, floorColor: '#3a424c', floorAltColor: '#343b45' },
  { id: 'VISITATION', label: 'Phòng thăm gặp', shortLabel: 'Thăm gặp', x1: 17, y1: 2, x2: 30, y2: 10, anchor: { tx: 23, ty: 6 }, floorColor: '#484d46', floorAltColor: '#41463f' },
  { id: 'LIBRARY', label: 'Thư viện & Lớp học nghề', shortLabel: 'Thư viện', x1: 32, y1: 2, x2: 45, y2: 10, anchor: { tx: 38, ty: 6 }, floorColor: '#4a4337', floorAltColor: '#433c31' },
  { id: 'CELL_BLOCK', label: 'Dãy buồng giam A', shortLabel: 'Buồng giam', x1: 2, y1: 12, x2: 15, y2: 24, anchor: { tx: 8, ty: 18 }, floorColor: '#3f464e', floorAltColor: '#383f47' },
  { id: 'COURTYARD', label: 'Sân điểm danh & Sinh hoạt', shortLabel: 'Sân chung', x1: 17, y1: 12, x2: 30, y2: 24, anchor: { tx: 23, ty: 18 }, floorColor: '#696457', floorAltColor: '#615c50' },
  { id: 'WORKSHOP', label: 'Xưởng may / Đan mây tre', shortLabel: 'Xưởng', x1: 32, y1: 12, x2: 45, y2: 24, anchor: { tx: 38, ty: 18 }, floorColor: '#4c4740', floorAltColor: '#443f39' },
  { id: 'SOLITARY', label: 'Khu biệt giam', shortLabel: 'Biệt giam', x1: 2, y1: 26, x2: 15, y2: 33, anchor: { tx: 8, ty: 29 }, floorColor: '#2d3138', floorAltColor: '#282c32' },
  { id: 'CANTEEN', label: 'Căng-tin & Nhà ăn', shortLabel: 'Căng-tin', x1: 17, y1: 26, x2: 30, y2: 33, anchor: { tx: 23, ty: 29 }, floorColor: '#4d4843', floorAltColor: '#45403b' },
  { id: 'INFIRMARY_ALLEY', label: 'Bệnh xá & Góc khuất sau bếp', shortLabel: 'Bệnh xá', x1: 32, y1: 26, x2: 45, y2: 33, anchor: { tx: 38, ty: 29 }, floorColor: '#424d4f', floorAltColor: '#3a4547' },
]

export const ZONE_BY_ID = Object.fromEntries(ZONES.map(z => [z.id, z])) as Record<ZoneId, ZoneInfo>

export const SOLITARY_DOORS: readonly TilePoint[] = [{ tx: 16, ty: 29 }, { tx: 16, ty: 30 }]

export const OPEN_DOORS: readonly TilePoint[] = [
  { tx: 16, ty: 17 }, { tx: 16, ty: 18 },
  { tx: 31, ty: 17 }, { tx: 31, ty: 18 },
  { tx: 8, ty: 11 }, { tx: 9, ty: 11 },
  { tx: 16, ty: 5 }, { tx: 16, ty: 6 },
  { tx: 23, ty: 11 }, { tx: 24, ty: 11 },
  { tx: 31, ty: 5 }, { tx: 31, ty: 6 },
  { tx: 38, ty: 11 }, { tx: 39, ty: 11 },
  { tx: 23, ty: 25 }, { tx: 24, ty: 25 },
  { tx: 31, ty: 29 }, { tx: 31, ty: 30 },
  { tx: 38, ty: 25 }, { tx: 39, ty: 25 },
]

export const MAP_PROPS: readonly PropRect[] = [
  { x: 4, y: 3, w: 3, h: 1, kind: 'desk' }, { x: 11, y: 3, w: 3, h: 1, kind: 'desk' },
  { x: 19, y: 3, w: 2, h: 1, kind: 'table' }, { x: 26, y: 3, w: 2, h: 1, kind: 'table' }, { x: 19, y: 8, w: 2, h: 1, kind: 'bench' },
  { x: 34, y: 3, w: 3, h: 1, kind: 'shelf' }, { x: 41, y: 3, w: 3, h: 1, kind: 'shelf' }, { x: 34, y: 8, w: 2, h: 1, kind: 'desk' }, { x: 41, y: 8, w: 2, h: 1, kind: 'desk' },
  { x: 4, y: 14, w: 2, h: 1, kind: 'bed' }, { x: 4, y: 18, w: 2, h: 1, kind: 'bed' }, { x: 4, y: 22, w: 2, h: 1, kind: 'bed' }, { x: 12, y: 14, w: 2, h: 1, kind: 'bed' }, { x: 12, y: 22, w: 2, h: 1, kind: 'bed' },
  { x: 27, y: 13, w: 2, h: 1, kind: 'board' }, { x: 19, y: 22, w: 3, h: 1, kind: 'bench' }, { x: 26, y: 22, w: 3, h: 1, kind: 'bench' },
  { x: 34, y: 14, w: 2, h: 1, kind: 'machine' }, { x: 41, y: 14, w: 2, h: 1, kind: 'machine' }, { x: 34, y: 21, w: 2, h: 1, kind: 'machine' }, { x: 42, y: 21, w: 2, h: 2, kind: 'crate' },
  { x: 4, y: 31, w: 2, h: 1, kind: 'bed' },
  { x: 19, y: 31, w: 4, h: 1, kind: 'counter' }, { x: 26, y: 27, w: 2, h: 1, kind: 'table' }, { x: 26, y: 31, w: 2, h: 1, kind: 'table' },
  { x: 34, y: 27, w: 2, h: 1, kind: 'med_bed' }, { x: 42, y: 27, w: 2, h: 1, kind: 'med_bed' }, { x: 42, y: 31, w: 2, h: 1, kind: 'crate' },
]

export const tileIndex = (tx: number, ty: number) => ty * MAP_WIDTH + tx
export const inBounds = (tx: number, ty: number) => tx >= 0 && tx < MAP_WIDTH && ty >= 0 && ty < MAP_HEIGHT

export function createVnMap(): Uint8Array {
  const grid = new Uint8Array(MAP_WIDTH * MAP_HEIGHT)
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (x <= 1 || x >= 46 || y <= 1 || y >= 34 || x === 16 || x === 31 || y === 11 || y === 25) {
        grid[tileIndex(x, y)] = TILE_WALL
      }
    }
  }
  for (const d of OPEN_DOORS) grid[tileIndex(d.tx, d.ty)] = TILE_WALKABLE
  for (const d of SOLITARY_DOORS) grid[tileIndex(d.tx, d.ty)] = TILE_SOLITARY_DOOR
  for (const p of MAP_PROPS) {
    for (let dy = 0; dy < p.h; dy++) {
      for (let dx = 0; dx < p.w; dx++) grid[tileIndex(p.x + dx, p.y + dy)] = TILE_WALL
    }
  }
  return grid
}

export function isTileBlocked(grid: Uint8Array, tx: number, ty: number, solitaryLocked: boolean): boolean {
  if (!inBounds(tx, ty)) return true
  const code = grid[tileIndex(tx, ty)] ?? TILE_WALL
  return code === TILE_WALL || (code === TILE_SOLITARY_DOOR && solitaryLocked)
}

export function zoneAt(tx: number, ty: number): ZoneId | null {
  const x = Math.floor(tx)
  const y = Math.floor(ty)
  return ZONES.find(z => x >= z.x1 && x <= z.x2 && y >= z.y1 && y <= z.y2)?.id ?? null
}

export const getZoneInfo = (id: ZoneId) => ZONE_BY_ID[id]
