import { useEffect, useRef, type PointerEvent } from 'react'
import type { RenderState } from '../model/controller'
import { FOG_EXPLORED, FOG_UNEXPLORED } from '../model/fogOfWar'
import { MAP_HEIGHT, MAP_WIDTH, ZONES, tileIndex, zoneAt, type ZoneId } from '../model/mapVn'

const FULL_SCALE = 10
const FULL_W = MAP_WIDTH * FULL_SCALE
const FULL_H = MAP_HEIGHT * FULL_SCALE

interface Props {
  open: boolean
  renderState: RenderState | null
  unlockedZones: ZoneId[]
  inSolitary: boolean
  onSelectZone: (zoneId: ZoneId) => void
  onClose: () => void
}

export function FullMapModal({ open, renderState, unlockedZones, inSolitary, onSelectZone, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!open || !canvasRef.current || !renderState) return
    const ctx = canvasRef.current.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#080b10'
    ctx.fillRect(0, 0, FULL_W, FULL_H)

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const f = renderState.fog[tileIndex(x, y)] ?? FOG_UNEXPLORED
        if (f === FOG_UNEXPLORED) continue
        const blocked = renderState.grid[tileIndex(x, y)] !== 0
        ctx.fillStyle = blocked
          ? (f === FOG_EXPLORED ? '#2c3543' : '#475569')
          : (f === FOG_EXPLORED ? '#3f4958' : '#738297')
        ctx.fillRect(x * FULL_SCALE, y * FULL_SCALE, FULL_SCALE, FULL_SCALE)
      }
    }

    ctx.font = 'bold 10px monospace'
    ctx.textAlign = 'center'
    for (const z of ZONES) {
      const unlocked = unlockedZones.includes(z.id)
      const cx = ((z.x1 + z.x2 + 1) / 2) * FULL_SCALE
      const cy = ((z.y1 + z.y2 + 1) / 2) * FULL_SCALE
      ctx.fillStyle = unlocked ? 'rgba(248,250,252,0.9)' : 'rgba(148,163,184,0.45)'
      ctx.fillText(z.shortLabel, cx, cy)
    }

    for (const npc of renderState.npcs) {
      if (!npc.hasPending) continue
      ctx.fillStyle = npc.pendingPriority === 'MANDATORY' ? '#ef4444' : '#f59e0b'
      ctx.fillRect(Math.floor(npc.tx) * FULL_SCALE, Math.floor(npc.ty) * FULL_SCALE, FULL_SCALE, FULL_SCALE)
      ctx.fillStyle = '#fff'
      ctx.fillText(npc.pendingPriority === 'MANDATORY' ? '!' : '?', Math.floor(npc.tx) * FULL_SCALE + 5, Math.floor(npc.ty) * FULL_SCALE + 8)
    }

    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(Math.floor(renderState.playerX) * FULL_SCALE, Math.floor(renderState.playerY) * FULL_SCALE, FULL_SCALE, FULL_SCALE)
  }, [open, renderState, unlockedZones])

  if (!open) return null

  function onClickCanvas(e: PointerEvent<HTMLCanvasElement>) {
    if (!canvasRef.current || inSolitary) return
    const r = canvasRef.current.getBoundingClientRect()
    const tx = (((e.clientX - r.left) / r.width) * FULL_W) / FULL_SCALE
    const ty = (((e.clientY - r.top) / r.height) * FULL_H) / FULL_SCALE
    const zone = zoneAt(tx, ty)
    if (zone && unlockedZones.includes(zone)) {
      onSelectZone(zone)
      onClose()
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section className="card pw-fullmap-modal" role="dialog" aria-modal="true" aria-label="Bản đồ tổng trại giam" onClick={e => e.stopPropagation()}>
        <header className="pw-sheet-head">
          <strong>Bản đồ tổng (M) — {inSolitary ? 'Đang biệt giam' : 'Bấm vào khu đã mở để tới nhanh'}</strong>
          <button type="button" onClick={onClose}>Đóng (Esc)</button>
        </header>
        <canvas ref={canvasRef} className="pw-fullmap-canvas" width={FULL_W} height={FULL_H} onPointerDown={onClickCanvas} />
      </section>
    </div>
  )
}
