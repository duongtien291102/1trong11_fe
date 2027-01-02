import { getDayNightTint } from './atmosphere.ts'
import type { RenderState } from './controller.ts'
import { FOG_EXPLORED, FOG_UNEXPLORED, isNpcVisibleInFog } from './fogOfWar.ts'
import {
  BUILDING_ZONES, MAP_HEIGHT, MAP_PROPS, MAP_WIDTH, OPEN_DOORS, SOLITARY_DOORS, TILE_SIZE, ZONES, ZONE_BY_ID,
  isBuildingWallTile, tileIndex, zoneAt, type PropRect, type ZoneId,
} from './mapVn.ts'
import type { NpcId, NpcPlacement } from './npcMapping.ts'

export const VIEWPORT_WIDTH = 480
export const VIEWPORT_HEIGHT = 270
export const MINIMAP_SCALE = 3
export const MINIMAP_WIDTH = MAP_WIDTH * MINIMAP_SCALE
export const MINIMAP_HEIGHT = MAP_HEIGHT * MINIMAP_SCALE
export const MINIMAP_THROTTLE_MS = 200

type BufferCanvas = OffscreenCanvas | HTMLCanvasElement
type BufferCtx = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

function createBufferCanvas(w: number, h: number): BufferCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

const ROOF_COLORS: Partial<Record<ZoneId, { main: string; ridge: string; trim: string }>> = {
  WARD_NORTH: { main: '#2e3c4f', ridge: '#3d5068', trim: '#1d2633' },
  VISITATION: { main: '#3c4a41', ridge: '#4e6055', trim: '#252f29' },
  LIBRARY: { main: '#5a3f30', ridge: '#70503e', trim: '#3b281e' },
  CELL_BLOCK: { main: '#3a4048', ridge: '#4b535e', trim: '#23272d' },
  WORKSHOP: { main: '#4f3a34', ridge: '#664a42', trim: '#332420' },
  SOLITARY: { main: '#252830', ridge: '#343844', trim: '#15171c' },
  CANTEEN: { main: '#524938', ridge: '#695d48', trim: '#363024' },
  INFIRMARY_ALLEY: { main: '#32494d', ridge: '#415f64', trim: '#202f31' },
}

const NPC_COLORS: Record<NpcId | 'player', { shirt: string; pants: string; hair: string; skin: string; cap?: string }> = {
  player: { shirt: '#475569', pants: '#334155', hair: '#1e1b18', skin: '#e5b899' },
  cellmate: { shirt: '#64748b', pants: '#334155', hair: '#27272a', skin: '#d8ab8a' },
  cellBoss: { shirt: '#7f1d1d', pants: '#27272a', hair: '#09090b', skin: '#c69372' },
  guard: { shirt: '#1e3a5f', pants: '#0f172a', hair: '#0f172a', skin: '#e0b494', cap: '#0f172a' },
  foreman: { shirt: '#854d0e', pants: '#1e293b', hair: '#1c1917', skin: '#d6a481', cap: '#713f12' },
  instructor: { shirt: '#0f766e', pants: '#1e293b', hair: '#292524', skin: '#e6ba9c' },
  canteen_staff: { shirt: '#d97706', pants: '#334155', hair: '#1f2937', skin: '#e3b698' },
  medic: { shirt: '#e2e8f0', pants: '#475569', hair: '#1e293b', skin: '#e8c1a7' },
  visitor: { shirt: '#9333ea', pants: '#334155', hair: '#1e1b18', skin: '#e8bea2' },
  visitation_guard: { shirt: '#1e3a5f', pants: '#0f172a', hair: '#0f172a', skin: '#d9aa87', cap: '#0f172a' },
  waiting_inmate: { shirt: '#52525b', pants: '#3f3f46', hair: '#18181b', skin: '#cfa07e' },
}

function drawProp(ctx: BufferCtx, prop: PropRect) {
  const px = prop.x * TILE_SIZE, py = prop.y * TILE_SIZE, pw = prop.w * TILE_SIZE, ph = prop.h * TILE_SIZE
  ctx.fillStyle = 'rgba(0,0,0,0.28)'
  ctx.fillRect(px + 1, py + ph - 2, pw, 3)
  if (prop.kind === 'bed') {
    ctx.fillStyle = '#3f3f46'; ctx.fillRect(px, py + 2, pw, ph - 2)
    ctx.fillStyle = '#64748b'; ctx.fillRect(px + 2, py + 3, pw - 4, ph - 5)
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(px + 3, py + 4, 7, ph - 7)
  } else if (prop.kind === 'med_bed') {
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(px, py + 2, pw, ph - 2)
    ctx.fillStyle = '#991b1b'; ctx.fillRect(px + pw - 9, py + 4, 5, 2); ctx.fillRect(px + pw - 7, py + 2, 2, 5)
  } else if (prop.kind === 'desk' || prop.kind === 'table') {
    ctx.fillStyle = '#5c4033'; ctx.fillRect(px, py + 2, pw, ph - 2)
    ctx.fillStyle = '#7c5843'; ctx.fillRect(px + 1, py + 2, pw - 2, ph - 5)
  } else if (prop.kind === 'shelf') {
    ctx.fillStyle = '#4a3525'; ctx.fillRect(px, py, pw, ph)
    ctx.fillStyle = '#991b1b'; ctx.fillRect(px + 2, py + 3, 5, 5)
    ctx.fillStyle = '#0f766e'; ctx.fillRect(px + 9, py + 3, 4, 5)
    ctx.fillStyle = '#d97706'; ctx.fillRect(px + 15, py + 3, 6, 5)
  } else if (prop.kind === 'machine') {
    ctx.fillStyle = '#334155'; ctx.fillRect(px, py + 1, pw, ph - 1)
    ctx.fillStyle = '#64748b'; ctx.fillRect(px + 2, py + 3, pw - 4, 6)
    ctx.fillStyle = '#d97706'; ctx.fillRect(px + pw - 8, py + 5, 4, 3)
  } else if (prop.kind === 'bench') {
    ctx.fillStyle = '#475569'; ctx.fillRect(px, py + 5, pw, ph - 8)
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(px + 1, py + 5, pw - 2, 3)
  } else if (prop.kind === 'counter') {
    ctx.fillStyle = '#6b4f3a'; ctx.fillRect(px, py + 1, pw, ph - 1)
    ctx.fillStyle = '#e5e7eb'; ctx.fillRect(px + 1, py + 2, pw - 2, 5)
  } else if (prop.kind === 'board') {
    ctx.fillStyle = '#1e293b'; ctx.fillRect(px, py, pw, ph)
    ctx.fillStyle = '#f1f5f9'; ctx.fillRect(px + 2, py + 2, 8, 6)
    ctx.fillStyle = '#fde68a'; ctx.fillRect(px + 12, py + 3, 7, 5)
  } else {
    ctx.fillStyle = '#78350f'; ctx.fillRect(px, py + 1, pw, ph - 1)
    ctx.fillStyle = '#92400e'; ctx.fillRect(px + 2, py + 3, pw - 4, ph - 5)
  }
}

export class PixelWorldRenderer {
  private readonly staticBuffer: BufferCanvas
  private readonly sceneBuffer: BufferCanvas
  private lastMinimapDrawMs = -Infinity
  private camX = 0
  private camY = 0
  private readonly reducedMotion: boolean
  private resizeObserver: ResizeObserver | null = null
  private observedCanvas: HTMLCanvasElement | null = null
  private cachedRect: { width: number; height: number } | null = null

  constructor() {
    this.staticBuffer = createBufferCanvas(MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE)
    this.sceneBuffer = createBufferCanvas(VIEWPORT_WIDTH, VIEWPORT_HEIGHT)
    this.reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    this.buildStaticMap()
  }

  private buildStaticMap() {
    const ctx = this.staticBuffer.getContext('2d') as BufferCtx | null
    if (!ctx) throw new Error('Could not initialize 2D canvas context')
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#1b2028'
    ctx.fillRect(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE)

    // Draw open courtyard ground first so it weaves continuously around and in front of every building.
    const yard = ZONE_BY_ID.COURTYARD
    for (let y = yard.y1; y <= yard.y2; y++) {
      for (let x = yard.x1; x <= yard.x2; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? yard.floorColor : yard.floorAltColor
        ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE)
      }
    }
    for (const z of BUILDING_ZONES) {
      for (let y = z.y1; y <= z.y2; y++) {
        for (let x = z.x1; x <= z.x2; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? z.floorColor : z.floorAltColor
          ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE)
        }
      }
    }

    const doorSet = new Set([...OPEN_DOORS, ...SOLITARY_DOORS].map(d => tileIndex(d.tx, d.ty)))
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const isBorder = x <= 1 || x >= MAP_WIDTH - 2 || y <= 1 || y >= MAP_HEIGHT - 2 || isBuildingWallTile(x, y)
        if (!isBorder) continue
        if (doorSet.has(tileIndex(x, y))) {
          ctx.fillStyle = '#52525b'
          ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE)
        } else {
          ctx.fillStyle = '#1f2630'
          ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE)
          ctx.fillStyle = '#313b4a'
          ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, 4)
        }
      }
    }
    for (const prop of MAP_PROPS) drawProp(ctx, prop)
  }

  private drawSprite(ctx: BufferCtx, px: number, py: number, role: NpcId | 'player', bob: number, isPlayer: boolean) {
    const pal = NPC_COLORS[role]
    const x = Math.round(px - 8), y = Math.round(py - 14 + bob)
    ctx.fillStyle = isPlayer ? 'rgba(145,28,65,0.4)' : 'rgba(0,0,0,0.34)'
    ctx.fillRect(x + 3, Math.round(py) - 2, 10, 3)
    ctx.fillStyle = pal.cap ?? pal.hair; ctx.fillRect(x + 5, y + 1, 6, 2)
    ctx.fillStyle = pal.skin; ctx.fillRect(x + 5, y + 3, 6, 4)
    ctx.fillStyle = '#111827'; ctx.fillRect(x + 6, y + 5, 1, 1); ctx.fillRect(x + 9, y + 5, 1, 1)
    ctx.fillStyle = pal.shirt; ctx.fillRect(x + 4, y + 7, 8, 5)
    ctx.fillStyle = pal.pants; ctx.fillRect(x + 5, y + 12, 2, 3); ctx.fillRect(x + 9, y + 12, 2, 3)
    if (isPlayer) { ctx.fillStyle = '#e11d48'; ctx.fillRect(x + 6, y - 3, 4, 2) }
  }

  private drawEdgeArrow(ctx: CanvasRenderingContext2D, pendingNpc: NpcPlacement, timeSec: number, scaleX: number, scaleY: number) {
    const sx = (pendingNpc.tx + 0.5) * TILE_SIZE - this.camX
    const sy = (pendingNpc.ty + 0.5) * TILE_SIZE - this.camY
    if (sx >= 10 && sx <= VIEWPORT_WIDTH - 10 && sy >= 10 && sy <= VIEWPORT_HEIGHT - 10) return

    const cx = VIEWPORT_WIDTH / 2, cy = VIEWPORT_HEIGHT / 2
    const angle = Math.atan2(sy - cy, sx - cx)
    const pad = 18
    const ax = Math.max(pad, Math.min(VIEWPORT_WIDTH - pad, cx + Math.cos(angle) * (cx - pad)))
    const ay = Math.max(pad, Math.min(VIEWPORT_HEIGHT - pad, cy + Math.sin(angle) * (cy - pad)))
    const pulse = this.reducedMotion ? 0 : Math.sin(timeSec * 5) * 1.5
    const s = Math.min(scaleX, scaleY)

    ctx.save()
    ctx.translate((ax + Math.cos(angle) * pulse) * scaleX, (ay + Math.sin(angle) * pulse) * scaleY)
    ctx.rotate(angle)
    ctx.fillStyle = pendingNpc.pendingPriority === 'MANDATORY' ? '#ef4444' : '#f59e0b'
    ctx.beginPath()
    ctx.moveTo(8 * s, 0)
    ctx.lineTo(-5 * s, -5 * s)
    ctx.lineTo(-5 * s, 5 * s)
    ctx.closePath()
    ctx.fill()
    ctx.restore()

    const label = ZONE_BY_ID[pendingNpc.zone].shortLabel
    const fontSize = Math.max(11, Math.round(7.5 * s))
    ctx.font = `600 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const textW = ctx.measureText(label).width
    const boxW = textW + 10 * s
    const boxH = fontSize + 5 * s
    const lx = Math.max(boxW / 2 + 4 * s, Math.min(VIEWPORT_WIDTH * scaleX - boxW / 2 - 4 * s, ax * scaleX))
    const ly = (ay > VIEWPORT_HEIGHT - 30 ? ay - 12 : ay + 15) * scaleY
    ctx.fillStyle = 'rgba(15,23,42,0.88)'
    ctx.fillRect(Math.round(lx - boxW / 2), Math.round(ly - boxH / 2), Math.round(boxW), Math.round(boxH))
    ctx.fillStyle = '#f8fafc'
    ctx.fillText(label, lx, ly)
  }

  private ensureCanvasRect(canvas: HTMLCanvasElement): { width: number; height: number } {
    if (this.observedCanvas !== canvas) {
      this.resizeObserver?.disconnect()
      this.observedCanvas = canvas
      const r = canvas.getBoundingClientRect()
      this.cachedRect = { width: r.width, height: r.height }
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(entries => {
          const entry = entries[0]
          if (entry) this.cachedRect = { width: entry.contentRect.width, height: entry.contentRect.height }
        })
        this.resizeObserver.observe(canvas)
      }
    }
    if (!this.cachedRect) {
      const r = canvas.getBoundingClientRect()
      this.cachedRect = { width: r.width, height: r.height }
    }
    return this.cachedRect
  }

  dispose() {
    this.resizeObserver?.disconnect()
    this.resizeObserver = null
    this.observedCanvas = null
    this.cachedRect = null
  }

  screenToWorldTile(clientX: number, clientY: number, canvas: HTMLCanvasElement) {
    const r = canvas.getBoundingClientRect()
    return {
      tx: (((clientX - r.left) / r.width) * VIEWPORT_WIDTH + this.camX) / TILE_SIZE,
      ty: (((clientY - r.top) / r.height) * VIEWPORT_HEIGHT + this.camY) / TILE_SIZE,
    }
  }

  render(canvas: HTMLCanvasElement, state: RenderState, timeSec: number) {
    const outCtx = canvas.getContext('2d')
    const ctx = this.sceneBuffer.getContext('2d') as BufferCtx | null
    if (!outCtx || !ctx) return

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 3) : 1
    const rect = this.ensureCanvasRect(canvas)
    const targetW = rect.width > 0 ? Math.round(rect.width * dpr) : VIEWPORT_WIDTH * 2
    const targetH = rect.height > 0 ? Math.round(rect.height * dpr) : VIEWPORT_HEIGHT * 2
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
    }
    ctx.imageSmoothingEnabled = false

    const baseCamX = Math.max(0, Math.min(MAP_WIDTH * TILE_SIZE - VIEWPORT_WIDTH, Math.round(state.playerX * TILE_SIZE - VIEWPORT_WIDTH / 2)))
    const baseCamY = Math.max(0, Math.min(MAP_HEIGHT * TILE_SIZE - VIEWPORT_HEIGHT, Math.round(state.playerY * TILE_SIZE - VIEWPORT_HEIGHT / 2)))
    const shake = state.mandatoryPulseAgeSec !== null && !this.reducedMotion
      ? Math.round(Math.sin(state.mandatoryPulseAgeSec * 55) * 1.5 * (1 - state.mandatoryPulseAgeSec / 0.5))
      : 0
    this.camX = baseCamX + shake
    this.camY = baseCamY + (shake !== 0 ? Math.sign(shake) : 0)

    ctx.fillStyle = '#080b10'
    ctx.fillRect(0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT)

    // Layer 1: Static map buffer
    ctx.drawImage(this.staticBuffer as CanvasImageSource, this.camX, this.camY, VIEWPORT_WIDTH, VIEWPORT_HEIGHT, 0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT)

    if (state.solitaryLocked) {
      ctx.fillStyle = '#991b1b'
      for (const d of SOLITARY_DOORS) {
        const dx = d.tx * TILE_SIZE - this.camX, dy = d.ty * TILE_SIZE - this.camY
        ctx.fillRect(dx + 2, dy, 2, TILE_SIZE); ctx.fillRect(dx + 7, dy, 2, TILE_SIZE); ctx.fillRect(dx + 12, dy, 2, TILE_SIZE)
      }
    }

    if (state.path.length > 0) {
      ctx.fillStyle = 'rgba(248,250,252,0.35)'
      for (const n of state.path) ctx.fillRect(n.tx * TILE_SIZE + 7 - this.camX, n.ty * TILE_SIZE + 7 - this.camY, 2, 2)
    }

    if (state.clickPing && !this.reducedMotion) {
      const t = state.clickPing.ageSec / 0.45
      ctx.strokeStyle = `rgba(248,250,252,${(1 - t) * 0.8})`
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc((state.clickPing.tx + 0.5) * TILE_SIZE - this.camX, (state.clickPing.ty + 0.5) * TILE_SIZE - this.camY, 3 + t * 11, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Layer 2: Filter NPCs & discovery spots by fog VISIBLE and roof occlusion before Y-sort
    const playerZone = zoneAt(state.playerX, state.playerY)
    const insideBuilding = playerZone && playerZone !== 'COURTYARD' ? playerZone : null
    const drawList: Array<{ y: number; draw: () => void }> = []
    const npcOverlays: Array<{ npc: NpcPlacement; sx: number; sy: number }> = []
    for (const spot of state.discoverySpots) {
      if (!isNpcVisibleInFog(state.fog, spot.tx, spot.ty)) continue
      const spotZone = zoneAt(spot.tx, spot.ty)
      if (spotZone && spotZone !== 'COURTYARD' && spotZone !== insideBuilding) continue
      const sx = (spot.tx + 0.5) * TILE_SIZE - this.camX
      const sy = (spot.ty + 0.5) * TILE_SIZE - this.camY
      if (sx < -16 || sx > VIEWPORT_WIDTH + 16 || sy < -16 || sy > VIEWPORT_HEIGHT + 16) continue
      drawList.push({
        y: spot.ty + 0.5,
        draw: () => {
          const pulse = this.reducedMotion ? 0 : Math.sin(timeSec * 5) * 1.2
          ctx.fillStyle = 'rgba(251,191,36,0.28)'
          ctx.fillRect(Math.round(sx - 5), Math.round(sy - 5), 10, 10)
          ctx.fillStyle = '#fbbf24'
          ctx.fillRect(Math.round(sx - 2), Math.round(sy - 2 + pulse), 4, 4)
        },
      })
    }
    for (const npc of state.npcs) {
      if (!isNpcVisibleInFog(state.fog, npc.tx, npc.ty)) continue
      const npcZone = zoneAt(npc.tx, npc.ty)
      const hiddenByRoof = Boolean(npcZone && npcZone !== 'COURTYARD' && npcZone !== insideBuilding)
      const sx = (npc.tx + 0.5) * TILE_SIZE - this.camX
      const sy = (npc.ty + 0.5) * TILE_SIZE - this.camY
      if (sx < -24 || sx > VIEWPORT_WIDTH + 24 || sy < -24 || sy > VIEWPORT_HEIGHT + 24) continue
      if (hiddenByRoof) {
        // Keep only pending (!/?) marker visible above closed roofs so players never miss a story event.
        if (npc.hasPending) npcOverlays.push({ npc, sx, sy })
        continue
      }
      npcOverlays.push({ npc, sx, sy })
      drawList.push({
        y: npc.ty + 0.5,
        draw: () => {
          const npcBob = npc.walking && !this.reducedMotion ? Math.abs(Math.sin(timeSec * 10 + npc.id.length)) * -1.5 : 0
          this.drawSprite(ctx, sx, sy, npc.id, npcBob, false)
        },
      })
    }

    const px = state.playerX * TILE_SIZE - this.camX
    const py = state.playerY * TILE_SIZE - this.camY
    const bob = state.isMoving && !this.reducedMotion ? Math.abs(Math.sin(state.walkPhase)) * -1.5 : 0
    drawList.push({
      y: state.playerY,
      draw: () => this.drawSprite(ctx, px, py, 'player', bob, true),
    })
    drawList.sort((a, b) => a.y - b.y)
    for (const item of drawList) item.draw()

    // Roofs hide interiors of buildings the player is not currently inside.
    for (const b of BUILDING_ZONES) {
      if (b.id === insideBuilding) continue
      const rx = b.x1 * TILE_SIZE - this.camX
      const ry = b.y1 * TILE_SIZE - this.camY
      const rw = (b.x2 - b.x1 + 1) * TILE_SIZE
      const rh = (b.y2 - b.y1 + 1) * TILE_SIZE
      if (rx + rw < 0 || rx > VIEWPORT_WIDTH || ry + rh < 0 || ry > VIEWPORT_HEIGHT) continue
      const pal = ROOF_COLORS[b.id] ?? { main: '#3a4048', ridge: '#4b535e', trim: '#23272d' }
      ctx.fillStyle = pal.trim
      ctx.fillRect(rx, ry, rw, rh)
      ctx.fillStyle = pal.main
      ctx.fillRect(rx + 2, ry + 2, rw - 4, rh - 6)
      ctx.fillStyle = pal.trim
      for (let sy = ry + 8; sy < ry + rh - 6; sy += 8) {
        ctx.fillRect(rx + 2, sy, rw - 4, 1)
      }
      const ridgeY = Math.round(ry + (rh - 4) / 2) - 2
      ctx.fillStyle = pal.ridge
      ctx.fillRect(rx + 2, ridgeY, rw - 4, 5)
      ctx.fillStyle = 'rgba(255,255,255,0.08)'
      ctx.fillRect(rx + 2, ridgeY, rw - 4, 1)
      ctx.fillStyle = 'rgba(0,0,0,0.28)'
      ctx.fillRect(rx + 2, ry + rh, rw - 2, 4)
      const doors = b.id === 'SOLITARY' ? SOLITARY_DOORS : OPEN_DOORS
      for (const d of doors) {
        if (d.tx >= b.x1 && d.tx <= b.x2 && d.ty >= b.y1 && d.ty <= b.y2) {
          ctx.fillStyle = b.id === 'SOLITARY' ? '#7f1d1d' : '#a16207'
          ctx.fillRect(d.tx * TILE_SIZE - this.camX, d.ty * TILE_SIZE - this.camY, TILE_SIZE, TILE_SIZE)
          ctx.fillStyle = b.id === 'SOLITARY' ? '#ef4444' : '#fbbf24'
          ctx.fillRect(d.tx * TILE_SIZE - this.camX + 2, d.ty * TILE_SIZE - this.camY + 2, TILE_SIZE - 4, 3)
        }
      }
    }

    // Weather visual drawn across outdoor courtyard & back alleys, punching out detached building interiors.
    if (state.weather !== 'CLEAR') {
      const cyZone = ZONE_BY_ID.COURTYARD
      const wx = cyZone.x1 * TILE_SIZE - this.camX
      const wy = cyZone.y1 * TILE_SIZE - this.camY
      const ww = (cyZone.x2 - cyZone.x1 + 1) * TILE_SIZE
      const wh = (cyZone.y2 - cyZone.y1 + 1) * TILE_SIZE
      ctx.save()
      ctx.beginPath()
      ctx.rect(wx, wy, ww, wh)
      for (const b of BUILDING_ZONES) {
        ctx.rect(
          b.x1 * TILE_SIZE - this.camX,
          b.y1 * TILE_SIZE - this.camY,
          (b.x2 - b.x1 + 1) * TILE_SIZE,
          (b.y2 - b.y1 + 1) * TILE_SIZE,
        )
      }
      ctx.clip('evenodd')
      if (state.weather === 'MIST') {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.14)'
        ctx.fillRect(wx, wy, ww, wh)
      } else {
        ctx.fillStyle = 'rgba(14, 30, 56, 0.16)'
        ctx.fillRect(wx, wy, ww, wh)
        if (!this.reducedMotion) {
          ctx.fillStyle = 'rgba(186, 230, 253, 0.55)'
          for (let i = 0; i < 42; i++) {
            const rx = wx + ((i * 53 + Math.floor(timeSec * 28)) % ww)
            const ry = wy + ((i * 71 + Math.floor(timeSec * 140)) % wh)
            ctx.fillRect(rx, ry, 1, 5)
          }
        }
      }
      ctx.restore()
    }

    // Day/night tint by month progress (0..20s warm, 20..40s neutral, 40..60s dusk)
    const tint = getDayNightTint(state.elapsedSec)
    if (tint) {
      ctx.fillStyle = tint
      ctx.fillRect(0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT)
    }

    // Layer 3: Draw fog directly from `state.fog` (single source of truth with minimap, zero stale buffer)
    const x0 = Math.max(0, Math.floor(this.camX / TILE_SIZE))
    const x1 = Math.min(MAP_WIDTH - 1, Math.ceil((this.camX + VIEWPORT_WIDTH) / TILE_SIZE))
    const y0 = Math.max(0, Math.floor(this.camY / TILE_SIZE))
    const y1 = Math.min(MAP_HEIGHT - 1, Math.ceil((this.camY + VIEWPORT_HEIGHT) / TILE_SIZE))
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const f = state.fog[tileIndex(x, y)] ?? FOG_UNEXPLORED
        if (f !== FOG_UNEXPLORED && f !== FOG_EXPLORED) continue
        ctx.fillStyle = f === FOG_UNEXPLORED ? 'rgba(8,11,16,0.97)' : 'rgba(10,15,22,0.56)'
        ctx.fillRect(x * TILE_SIZE - this.camX, y * TILE_SIZE - this.camY, TILE_SIZE, TILE_SIZE)
      }
    }

    // Mandatory pending pulse vignette (0.5s fade)
    if (state.mandatoryPulseAgeSec !== null && !this.reducedMotion) {
      const alpha = Math.max(0, (1 - state.mandatoryPulseAgeSec / 0.5) * 0.45)
      ctx.strokeStyle = `rgba(220, 38, 38, ${alpha})`
      ctx.lineWidth = 10
      ctx.strokeRect(5, 5, VIEWPORT_WIDTH - 10, VIEWPORT_HEIGHT - 10)
    }

    // Soft dim flash after instant nap / petition (0.5s fade)
    if (state.napDimAgeSec !== null) {
      const alpha = Math.max(0, (1 - state.napDimAgeSec / 0.5) * 0.45)
      ctx.fillStyle = `rgba(8, 11, 16, ${alpha})`
      ctx.fillRect(0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT)
    }

    // Blit low-res pixel scene cleanly onto the HiDPI display canvas, then render crisp native-res text on top.
    outCtx.imageSmoothingEnabled = false
    outCtx.clearRect(0, 0, canvas.width, canvas.height)
    outCtx.drawImage(this.sceneBuffer as CanvasImageSource, 0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT, 0, 0, canvas.width, canvas.height)

    const scaleX = canvas.width / VIEWPORT_WIDTH
    const scaleY = canvas.height / VIEWPORT_HEIGHT
    const s = Math.min(scaleX, scaleY)
    outCtx.imageSmoothingEnabled = true
    outCtx.textAlign = 'center'
    outCtx.textBaseline = 'middle'

    // Zone floor labels (hidden in unexplored fog, dimmed in explored fog)
    const zoneFontPx = Math.max(11, Math.round(7.5 * s))
    outCtx.font = `700 ${zoneFontPx}px system-ui, -apple-system, "Segoe UI", sans-serif`
    for (const z of ZONES) {
      const checkX = z.isBuilding ? Math.floor((z.x1 + z.x2) / 2) : z.anchor.tx
      const checkY = z.isBuilding ? z.y1 + 1 : 16
      const f = state.fog[tileIndex(checkX, checkY)] ?? FOG_UNEXPLORED
      if (f === FOG_UNEXPLORED) continue
      const lx = (z.isBuilding ? (z.x1 + z.x2 + 1) / 2 : z.anchor.tx + 0.5) * TILE_SIZE - this.camX
      const ly = (z.isBuilding ? z.y1 + 0.95 : 16.4) * TILE_SIZE - this.camY
      if (lx < -80 || lx > VIEWPORT_WIDTH + 80 || ly < -20 || ly > VIEWPORT_HEIGHT + 20) continue
      outCtx.fillStyle = f === FOG_EXPLORED ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.42)'
      outCtx.fillText(z.shortLabel.toUpperCase(), lx * scaleX, ly * scaleY)
    }

    // Crisp NPC pending badges & idle emotes
    const badgeFontPx = Math.max(12, Math.round(8 * s))
    const emoteFontPx = Math.max(11, Math.round(7.5 * s))
    for (const { npc, sx, sy } of npcOverlays) {
      if (npc.hasPending) {
        const bobY = this.reducedMotion ? 0 : Math.sin(timeSec * 6) * 2
        const mx = sx * scaleX
        const my = (sy - 21 + bobY) * scaleY
        const box = Math.round(10 * s)
        outCtx.fillStyle = npc.pendingPriority === 'MANDATORY' ? '#dc2626' : '#d97706'
        outCtx.fillRect(Math.round(mx - box / 2), Math.round(my - box / 2), box, box)
        outCtx.fillStyle = '#fff'
        outCtx.font = `700 ${badgeFontPx}px system-ui, -apple-system, "Segoe UI", sans-serif`
        outCtx.fillText(npc.pendingPriority === 'MANDATORY' ? '!' : '?', mx, my + 0.5)
      } else if (!npc.walking && !this.reducedMotion) {
        const phase = Math.floor(timeSec + npc.id.charCodeAt(0)) % 9
        if (phase === 0) {
          const emotes = ['💤', '💭', '👀'] as const
          const emote = emotes[npc.id.length % emotes.length]!
          const mx = sx * scaleX
          const my = (sy - 20) * scaleY
          const bw = Math.round(13 * s)
          const bh = Math.round(10 * s)
          outCtx.fillStyle = 'rgba(15,23,42,0.75)'
          outCtx.fillRect(Math.round(mx - bw / 2), Math.round(my - bh / 2), bw, bh)
          outCtx.font = `${emoteFontPx}px sans-serif`
          outCtx.fillText(emote, mx, my + 0.5)
        }
      }
    }

    // Short NPC map speech bubble after Socialize (1.5s); fall back to player head if NPC is out of view.
    if (state.speechBubble) {
      const target = npcOverlays.find(o => o.npc.id === state.speechBubble!.npcId) ?? { sx: px, sy: py }
      const rem = state.speechBubble.durationSec - state.speechBubble.ageSec
      const alpha = Math.max(0, Math.min(1, rem / 0.3))
      const bubbleFontPx = Math.max(11, Math.round(7.5 * s))
      outCtx.save()
      outCtx.globalAlpha = alpha
      outCtx.font = `600 ${bubbleFontPx}px system-ui, -apple-system, "Segoe UI", sans-serif`
      const tw = outCtx.measureText(state.speechBubble.text).width
      const padX = Math.round(6 * s)
      const bh = bubbleFontPx + Math.round(6 * s)
      const bw = tw + padX * 2
      const bx = Math.max(bw / 2 + 6, Math.min(canvas.width - bw / 2 - 6, target.sx * scaleX))
      const by = Math.max(bh / 2 + 6, (target.sy - 29) * scaleY)
      outCtx.fillStyle = 'rgba(15,23,42,0.92)'
      outCtx.fillRect(Math.round(bx - bw / 2), Math.round(by - bh / 2), Math.round(bw), Math.round(bh))
      outCtx.strokeStyle = 'rgba(94,234,212,0.7)'
      outCtx.lineWidth = Math.max(1, Math.round(s * 0.6))
      outCtx.strokeRect(Math.round(bx - bw / 2), Math.round(by - bh / 2), Math.round(bw), Math.round(bh))
      outCtx.fillStyle = '#f8fafc'
      outCtx.fillText(state.speechBubble.text, bx, by + 0.5)
      outCtx.restore()
    }

    // Crisp HiDPI floating juice text (+20s / +25s / PERFECT! / COMBO x3!)
    if (state.floatingFeedbacks.length > 0) {
      const floatFontPx = Math.max(13, Math.round(9 * s))
      outCtx.save()
      outCtx.font = `800 ${floatFontPx}px system-ui, -apple-system, "Segoe UI", sans-serif`
      outCtx.lineJoin = 'round'
      outCtx.lineWidth = Math.max(2.5, Math.round(s * 1.4))
      outCtx.strokeStyle = 'rgba(8,11,16,0.92)'
      for (const fb of state.floatingFeedbacks) {
        if (this.reducedMotion && fb.ageSec >= 0.7) continue
        const p = Math.min(1, fb.ageSec / fb.durationSec)
        const offsetY = this.reducedMotion ? 0 : p * 18
        const alpha = this.reducedMotion ? 1 : Math.max(0, 1 - Math.max(0, (p - 0.5) / 0.5))
        const fx = (fb.tx * TILE_SIZE - this.camX) * scaleX
        const fy = (fb.ty * TILE_SIZE - this.camY - 24 - offsetY) * scaleY
        outCtx.globalAlpha = alpha
        outCtx.strokeText(fb.text, fx, fy)
        outCtx.fillStyle = fb.color
        outCtx.fillText(fb.text, fx, fy)
      }
      outCtx.restore()
    }

    const pendingNpc = state.npcs.find(n => n.hasPending)
    if (pendingNpc) this.drawEdgeArrow(outCtx, pendingNpc, timeSec, scaleX, scaleY)
  }

  renderMinimap(canvas: HTMLCanvasElement, state: RenderState, nowMs: number, force = false): boolean {
    if (!force && !state.minimapDirty) return false
    if (!force && nowMs - this.lastMinimapDrawMs < MINIMAP_THROTTLE_MS) return false
    this.lastMinimapDrawMs = nowMs

    const ctx = canvas.getContext('2d')
    if (!ctx) return false
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#080b10'
    ctx.fillRect(0, 0, MINIMAP_WIDTH, MINIMAP_HEIGHT)

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const f = state.fog[tileIndex(x, y)] ?? FOG_UNEXPLORED
        if (f === FOG_UNEXPLORED) continue
        const blocked = state.grid[tileIndex(x, y)] !== 0
        ctx.fillStyle = blocked
          ? (f === FOG_EXPLORED ? '#2c3543' : '#475569')
          : (f === FOG_EXPLORED ? '#3f4958' : '#738297')
        ctx.fillRect(x * MINIMAP_SCALE, y * MINIMAP_SCALE, MINIMAP_SCALE, MINIMAP_SCALE)
      }
    }

    for (const npc of state.npcs) {
      if (!npc.hasPending) continue
      ctx.fillStyle = npc.pendingPriority === 'MANDATORY' ? '#ef4444' : '#f59e0b'
      ctx.fillRect(Math.floor(npc.tx) * MINIMAP_SCALE - 1, Math.floor(npc.ty) * MINIMAP_SCALE - 1, 5, 5)
    }

    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(Math.floor(state.playerX) * MINIMAP_SCALE, Math.floor(state.playerY) * MINIMAP_SCALE, MINIMAP_SCALE + 1, MINIMAP_SCALE + 1)
    return true
  }
}
