import type { CountryId, Stance } from '../../../entities/game-session'
import courtyard from '../assets/courtyard.png'

interface Props {
  countryId: CountryId
  stance: Stance
  solitaryMonths: number
  isPostRelease: boolean
  gangTier: number
  running: boolean
  caption: string
}

const uniformByCountry: Record<CountryId, { shirt: string; pants: string }> = {
  US: { shirt: '#ea580c', pants: '#c2410c' },
  VN: { shirt: '#475569', pants: '#334155' },
  SV: { shirt: '#e2e8f0', pants: '#cbd5e1' },
  NO: { shirt: '#0f766e', pants: '#1e293b' },
}

interface PersonSpec {
  x: number
  y: number
  shirt: string
  pants: string
  skin?: string
  hair?: string
  scale?: number
  isPlayer?: boolean
  isGuard?: boolean
  prop?: 'crate' | 'book' | 'barbell'
}

function PixelPerson({ x, y, shirt, pants, skin = '#e5b899', hair = '#1e1b18', scale = 1.4, isPlayer, isGuard, prop }: PersonSpec) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} className={isPlayer ? 'pixel-player' : undefined}>
      {/* Ground shadow */}
      <ellipse cx="4" cy="15.2" rx="4.2" ry="1.2" fill={isPlayer ? 'rgba(145, 28, 65, 0.35)' : 'rgba(18, 37, 46, 0.28)'} />
      {isPlayer && <rect x="1.5" y="-3" width="5" height="1.5" fill="#911c41" />}
      {/* Hair / Cap */}
      {isGuard ? (
        <>
          <rect x="2" y="0" width="4" height="1.5" fill="#0f172a" />
          <rect x="1.5" y="1" width="5" height="1" fill="#1e293b" />
        </>
      ) : (
        <rect x="2" y="0.5" width="4" height="1.5" fill={hair} />
      )}
      {/* Head */}
      <rect x="2" y="2" width="4" height="3.5" fill={skin} />
      <rect x="2.8" y="3.2" width="0.8" height="0.8" fill="#171717" />
      <rect x="4.4" y="3.2" width="0.8" height="0.8" fill="#171717" />
      {/* Torso */}
      <rect x="1.5" y="5.5" width="5" height="4.5" fill={shirt} />
      {/* Arms */}
      <rect x="0.5" y="5.8" width="1" height="3.5" fill={shirt} />
      <rect x="6.5" y="5.8" width="1" height="3.5" fill={shirt} />
      {/* Legs */}
      <rect x="1.8" y="10" width="1.8" height="4.5" fill={pants} />
      <rect x="4.4" y="10" width="1.8" height="4.5" fill={pants} />
      {/* Shoes */}
      <rect x="1.6" y="14.2" width="2" height="1" fill="#18181b" />
      <rect x="4.4" y="14.2" width="2" height="1" fill="#18181b" />
      {/* Optional Props */}
      {prop === 'crate' && <rect x="6.5" y="7" width="4" height="3.5" fill="#92400e" stroke="#451a03" strokeWidth="0.4" />}
      {prop === 'book' && <rect x="5.5" y="7.2" width="3" height="2.2" fill="#fef3c7" stroke="#78350f" strokeWidth="0.3" />}
      {prop === 'barbell' && (
        <>
          <rect x="-1.5" y="4.5" width="11" height="0.8" fill="#334155" />
          <rect x="-2" y="3.5" width="1.5" height="2.8" fill="#0f172a" />
          <rect x="8.5" y="3.5" width="1.5" height="2.8" fill="#0f172a" />
        </>
      )}
    </g>
  )
}

export function CourtyardScene({ countryId, stance, solitaryMonths, isPostRelease, gangTier, running, caption }: Props) {
  const inmate = uniformByCountry[countryId]
  const guard = { shirt: '#1e3a5f', pants: '#0f172a', isGuard: true }

  let people: PersonSpec[] = []

  if (solitaryMonths > 0) {
    people = [
      { x: 184, y: 84, ...inmate, scale: 1.7, isPlayer: true },
    ]
  } else if (isPostRelease) {
    people = [
      { x: 148, y: 86, shirt: '#0d9488', pants: '#1e293b', scale: 1.65, isPlayer: true },
      { x: 170, y: 88, shirt: '#e11d48', pants: '#334155', hair: '#451a03', scale: 1.55 },
      { x: 245, y: 85, shirt: '#2563eb', pants: '#1e293b', skin: '#d4a07e', scale: 1.45 },
      { x: 300, y: 88, shirt: '#d97706', pants: '#334155', scale: 1.4 },
    ]
  } else if (stance === 'HARD_LABOR') {
    people = [
      { x: 112, y: 84, ...inmate, scale: 1.65, isPlayer: true, prop: 'crate' },
      { x: 142, y: 86, ...inmate, skin: '#d4a07e', hair: '#451a03', scale: 1.5, prop: 'crate' },
      { x: 172, y: 83, ...inmate, skin: '#8d5524', scale: 1.45 },
      { x: 228, y: 87, ...inmate, scale: 1.45, prop: 'crate' },
      { x: 292, y: 82, ...guard, scale: 1.5 },
      { x: 65, y: 86, ...inmate, skin: '#f1c27d', scale: 1.4 },
    ]
  } else if (stance === 'TRAIN_STUDY') {
    people = [
      { x: 196, y: 84, ...inmate, scale: 1.65, isPlayer: true, prop: 'barbell' },
      { x: 226, y: 87, ...inmate, skin: '#d4a07e', scale: 1.45 },
      { x: 262, y: 85, ...inmate, skin: '#8d5524', scale: 1.5, prop: 'barbell' },
      { x: 42, y: 87, ...inmate, hair: '#451a03', scale: 1.45, prop: 'book' },
      { x: 302, y: 86, ...inmate, scale: 1.45, prop: 'book' },
      { x: 132, y: 81, ...guard, scale: 1.45 },
    ]
  } else if (stance === 'SOCIALIZE') {
    const gangShirt = gangTier > 0 ? '#911c41' : inmate.shirt
    people = [
      { x: 134, y: 85, ...inmate, shirt: gangShirt, scale: 1.65, isPlayer: true },
      { x: 156, y: 86, ...inmate, shirt: gangShirt, skin: '#d4a07e', scale: 1.55 },
      { x: 178, y: 84, ...inmate, skin: '#8d5524', hair: '#451a03', scale: 1.5 },
      { x: 112, y: 88, ...inmate, skin: '#f1c27d', scale: 1.5 },
      { x: 248, y: 86, ...inmate, scale: 1.45 },
      { x: 274, y: 88, ...inmate, skin: '#d4a07e', scale: 1.45 },
      { x: 326, y: 82, ...guard, scale: 1.45 },
    ]
  } else {
    // LAY_LOW
    people = [
      { x: 46, y: 87, ...inmate, scale: 1.65, isPlayer: true },
      { x: 148, y: 85, ...inmate, skin: '#d4a07e', scale: 1.45 },
      { x: 215, y: 87, ...inmate, skin: '#8d5524', scale: 1.5 },
      { x: 242, y: 85, ...inmate, hair: '#451a03', scale: 1.45 },
      { x: 304, y: 87, ...inmate, skin: '#f1c27d', scale: 1.45 },
      { x: 108, y: 81, ...guard, scale: 1.45 },
    ]
  }

  return (
    <figure className={`card scene${running ? ' scene-running' : ''}`}>
      <div className="scene-stage">
        <img
          src={courtyard}
          alt="Sân trại giam với dãy nhà, ghế dài, sân thể thao và các phạm nhân đang sinh hoạt"
          width="384"
          height="126"
        />
        <svg
          className="scene-overlay"
          viewBox="0 0 384 126"
          aria-hidden="true"
          shapeRendering="crispEdges"
        >
          {solitaryMonths > 0 && (
            <g>
              <rect width="384" height="126" fill="rgba(15, 23, 26, 0.52)" />
              {Array.from({ length: 16 }, (_, i) => (
                <rect key={i} x={i * 24 + 10} y="0" width="3" height="126" fill="rgba(15, 23, 26, 0.72)" />
              ))}
            </g>
          )}
          {people.map((person, idx) => (
            <PixelPerson key={idx} {...person} />
          ))}
        </svg>
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  )
}
