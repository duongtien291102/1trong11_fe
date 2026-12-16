import type { CountryId } from '../../../entities/game-session'

const uniformColors: Record<CountryId, { shirt: string; collar: string }> = {
  US: { shirt: '#ea580c', collar: '#c2410c' },
  VN: { shirt: '#334155', collar: '#94a3b8' },
  SV: { shirt: '#e2e8f0', collar: '#94a3b8' },
  NO: { shirt: '#0f766e', collar: '#14b8a6' },
}

export function PrisonerAvatar({ countryId }: { countryId: CountryId }) {
  const { shirt, collar } = uniformColors[countryId]
  return (
    <svg
      className="prisoner-avatar"
      viewBox="0 0 16 16"
      width="64"
      height="64"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <rect width="16" height="16" fill="#2a3a3f" />
      {/* Background cell bars */}
      <rect x="2" y="0" width="1" height="16" fill="#3b4f56" />
      <rect x="13" y="0" width="1" height="16" fill="#3b4f56" />
      {/* Hair */}
      <rect x="5" y="2" width="6" height="2" fill="#1e1b18" />
      <rect x="4" y="3" width="1" height="3" fill="#1e1b18" />
      <rect x="11" y="3" width="1" height="3" fill="#1e1b18" />
      {/* Face */}
      <rect x="5" y="4" width="6" height="5" fill="#e5b899" />
      {/* Eyes */}
      <rect x="6" y="6" width="1" height="1" fill="#171717" />
      <rect x="9" y="6" width="1" height="1" fill="#171717" />
      {/* Mouth */}
      <rect x="7" y="8" width="2" height="1" fill="#a86d53" />
      {/* Neck */}
      <rect x="7" y="9" width="2" height="1" fill="#d4a07e" />
      {/* Uniform */}
      <rect x="4" y="10" width="8" height="6" fill={shirt} />
      <rect x="6" y="10" width="4" height="1" fill={collar} />
      <rect x="3" y="11" width="1" height="5" fill={shirt} />
      <rect x="12" y="11" width="1" height="5" fill={shirt} />
    </svg>
  )
}
