export const MAP_WIDTH = 60
export const MAP_HEIGHT = 44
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
  isBuilding?: boolean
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
    id: 'courtyard_board', zone: 'COURTYARD', x1: 29, y1: 17, x2: 30, y2: 17,
    label: 'Bảng tin nội quy', action: 'instructions',
  },
  {
    id: 'player_bed', zone: 'CELL_BLOCK', x1: 6, y1: 21, x2: 7, y2: 21,
    label: 'Giường của bạn', action: 'flavor',
    flavorTitle: 'Giường của bạn',
    flavorText: 'Bạn ngồi xuống mép giường gỗ cứng, trần buồng giam ám mùi ẩm mốc...',
  },
  {
    id: 'solitary_bars', zone: 'SOLITARY', x1: 10, y1: 32, x2: 11, y2: 32,
    label: 'Song sắt biệt giam', action: 'flavor',
    flavorTitle: 'Song sắt biệt giam',
    flavorText: 'Qua khe song sắt lạnh ngắt, khoảng sân ngoài kia yên ắng đến rợn người.',
  },
]

export const ZONE_INTRO_TOASTS: Record<ZoneId, string> = {
  CELL_BLOCK: 'Buồng giam A: Bấm Space cạnh giường để Nằm im, hoặc xa giường để Giao du.',
  COURTYARD: 'Sân chung: Sân nối trước cửa mọi khu. Để ý các hành lang phía sau tường nhà — có thể có vật phẩm ẩn.',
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

export const PLAYER_SPAWN: TilePoint = { tx: 10, ty: 21 }
export const PLAYER_BED: TilePoint = { tx: 7, ty: 21 }
export const SOLITARY_SPAWN: TilePoint = { tx: 10, ty: 35 }
export const SOLITARY_EVENT_STAND: TilePoint = { tx: 10, ty: 33 }

/** 8 detached buildings with open COURTYARD weaving between and around every building (outer lane 2 tiles, inner lanes 4 tiles). */
export const ZONES: readonly ZoneInfo[] = [
  { id: 'WARD_NORTH', label: 'Nhà quản giáo & Hỏi cung', shortLabel: 'Quản giáo', x1: 4, y1: 4, x2: 17, y2: 11, anchor: { tx: 10, ty: 8 }, floorColor: '#3a424c', floorAltColor: '#343b45', isBuilding: true },
  { id: 'VISITATION', label: 'Phòng thăm gặp', shortLabel: 'Thăm gặp', x1: 22, y1: 4, x2: 37, y2: 11, anchor: { tx: 29, ty: 8 }, floorColor: '#484d46', floorAltColor: '#41463f', isBuilding: true },
  { id: 'LIBRARY', label: 'Thư viện & Lớp học nghề', shortLabel: 'Thư viện', x1: 42, y1: 4, x2: 55, y2: 11, anchor: { tx: 48, ty: 8 }, floorColor: '#4a4337', floorAltColor: '#433c31', isBuilding: true },
  { id: 'CELL_BLOCK', label: 'Dãy buồng giam A', shortLabel: 'Buồng giam', x1: 4, y1: 16, x2: 17, y2: 27, anchor: { tx: 10, ty: 21 }, floorColor: '#3f464e', floorAltColor: '#383f47', isBuilding: true },
  { id: 'COURTYARD', label: 'Sân điểm danh & Sinh hoạt', shortLabel: 'Sân chung', x1: 2, y1: 2, x2: 57, y2: 41, anchor: { tx: 29, ty: 21 }, floorColor: '#696457', floorAltColor: '#615c50', isBuilding: false },
  { id: 'WORKSHOP', label: 'Xưởng may / Đan mây tre', shortLabel: 'Xưởng', x1: 42, y1: 16, x2: 55, y2: 27, anchor: { tx: 48, ty: 21 }, floorColor: '#4c4740', floorAltColor: '#443f39', isBuilding: true },
  { id: 'SOLITARY', label: 'Khu biệt giam', shortLabel: 'Biệt giam', x1: 4, y1: 32, x2: 17, y2: 39, anchor: { tx: 10, ty: 35 }, floorColor: '#2d3138', floorAltColor: '#282c32', isBuilding: true },
  { id: 'CANTEEN', label: 'Căng-tin & Nhà ăn', shortLabel: 'Căng-tin', x1: 22, y1: 32, x2: 37, y2: 39, anchor: { tx: 29, ty: 35 }, floorColor: '#4d4843', floorAltColor: '#45403b', isBuilding: true },
  { id: 'INFIRMARY_ALLEY', label: 'Bệnh xá & Góc khuất sau bếp', shortLabel: 'Bệnh xá', x1: 42, y1: 32, x2: 55, y2: 39, anchor: { tx: 48, ty: 35 }, floorColor: '#424d4f', floorAltColor: '#3a4547', isBuilding: true },
]

export const BUILDING_ZONES: readonly ZoneInfo[] = ZONES.filter(z => z.isBuilding)
export const ZONE_BY_ID = Object.fromEntries(ZONES.map(z => [z.id, z])) as Record<ZoneId, ZoneInfo>

export const SOLITARY_DOORS: readonly TilePoint[] = [{ tx: 10, ty: 32 }, { tx: 11, ty: 32 }]

export const OPEN_DOORS: readonly TilePoint[] = [
  { tx: 10, ty: 11 }, { tx: 11, ty: 11 },
  { tx: 29, ty: 11 }, { tx: 30, ty: 11 },
  { tx: 48, ty: 11 }, { tx: 49, ty: 11 },
  { tx: 17, ty: 21 }, { tx: 17, ty: 22 },
  { tx: 42, ty: 21 }, { tx: 42, ty: 22 },
  { tx: 29, ty: 32 }, { tx: 30, ty: 32 },
  { tx: 48, ty: 32 }, { tx: 49, ty: 32 },
]

export const MAP_PROPS: readonly PropRect[] = [
  // WARD_NORTH (4..17, 4..11)
  { x: 6, y: 5, w: 3, h: 1, kind: 'desk' }, { x: 13, y: 5, w: 3, h: 1, kind: 'desk' },
  // VISITATION (22..37, 4..11)
  { x: 24, y: 5, w: 2, h: 1, kind: 'table' }, { x: 33, y: 5, w: 2, h: 1, kind: 'table' }, { x: 24, y: 9, w: 2, h: 1, kind: 'bench' },
  // LIBRARY (42..55, 4..11)
  { x: 44, y: 5, w: 3, h: 1, kind: 'shelf' }, { x: 51, y: 5, w: 3, h: 1, kind: 'shelf' }, { x: 44, y: 9, w: 2, h: 1, kind: 'desk' }, { x: 52, y: 9, w: 2, h: 1, kind: 'desk' },
  // CELL_BLOCK (4..17, 16..27)
  { x: 6, y: 18, w: 2, h: 1, kind: 'bed' }, { x: 6, y: 21, w: 2, h: 1, kind: 'bed' }, { x: 6, y: 24, w: 2, h: 1, kind: 'bed' },
  { x: 14, y: 18, w: 2, h: 1, kind: 'bed' }, { x: 14, y: 24, w: 2, h: 1, kind: 'bed' },
  // COURTYARD central plaza (18..41, 16..27)
  { x: 29, y: 17, w: 2, h: 1, kind: 'board' }, { x: 22, y: 25, w: 3, h: 1, kind: 'bench' }, { x: 35, y: 25, w: 3, h: 1, kind: 'bench' },
  // WORKSHOP (42..55, 16..27)
  { x: 45, y: 18, w: 2, h: 1, kind: 'machine' }, { x: 51, y: 18, w: 2, h: 1, kind: 'machine' }, { x: 45, y: 24, w: 2, h: 1, kind: 'machine' }, { x: 52, y: 24, w: 2, h: 2, kind: 'crate' },
  // SOLITARY (4..17, 32..39)
  { x: 6, y: 37, w: 2, h: 1, kind: 'bed' },
  // CANTEEN (22..37, 32..39)
  { x: 24, y: 37, w: 4, h: 1, kind: 'counter' }, { x: 32, y: 34, w: 2, h: 1, kind: 'table' }, { x: 32, y: 37, w: 2, h: 1, kind: 'table' },
  // INFIRMARY_ALLEY (42..55, 32..39)
  { x: 44, y: 34, w: 2, h: 1, kind: 'med_bed' }, { x: 52, y: 34, w: 2, h: 1, kind: 'med_bed' }, { x: 52, y: 37, w: 2, h: 1, kind: 'crate' },
]

export const tileIndex = (tx: number, ty: number) => ty * MAP_WIDTH + tx
export const inBounds = (tx: number, ty: number) => tx >= 0 && tx < MAP_WIDTH && ty >= 0 && ty < MAP_HEIGHT

export function isBuildingWallTile(tx: number, ty: number): boolean {
  for (const z of BUILDING_ZONES) {
    const onX = (tx === z.x1 || tx === z.x2) && ty >= z.y1 && ty <= z.y2
    const onY = (ty === z.y1 || ty === z.y2) && tx >= z.x1 && tx <= z.x2
    if (onX || onY) return true
  }
  return false
}

export function createVnMap(): Uint8Array {
  const grid = new Uint8Array(MAP_WIDTH * MAP_HEIGHT)
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (x <= 1 || x >= MAP_WIDTH - 2 || y <= 1 || y >= MAP_HEIGHT - 2 || isBuildingWallTile(x, y)) {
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
  if (x <= 1 || x >= MAP_WIDTH - 2 || y <= 1 || y >= MAP_HEIGHT - 2) return null
  const b = BUILDING_ZONES.find(z => x >= z.x1 && x <= z.x2 && y >= z.y1 && y <= z.y2)
  return b ? b.id : 'COURTYARD'
}
