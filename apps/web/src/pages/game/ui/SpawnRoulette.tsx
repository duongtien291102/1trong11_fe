import { useEffect, useMemo, useRef, useState } from 'react'
import { countries, country, crime, type CountryId } from '../../../entities/game-session'

interface Props {
  playerName: string
  countryId: CountryId
  crimeId: string
  sentenceTotal: number
  onComplete: () => void
}

const TOTAL_CARDS = 44
const WIN_INDEX = 36
const CARD_WIDTH = 136
const CARD_GAP = 8
const CARD_STEP = CARD_WIDTH + CARD_GAP

const tierColor: Record<CountryId, string> = {
  NO: '#f59e0b',
  SV: '#e11d48',
  US: '#7c3aed',
  VN: '#0d9488',
}

function buildReel(winningId: CountryId): CountryId[] {
  const pool: CountryId[] = []
  for (const c of countries) {
    const count = Math.max(1, Math.round(c.gameplayTuning.spawnWeight / 5))
    for (let i = 0; i < count; i++) pool.push(c.id as CountryId)
  }
  const reel: CountryId[] = []
  for (let i = 0; i < TOTAL_CARDS; i++) {
    if (i === WIN_INDEX) {
      reel.push(winningId)
    } else {
      const pick = pool[(i * 7 + winningId.charCodeAt(0)) % pool.length]!
      reel.push(pick)
    }
  }
  return reel
}

export function SpawnRoulette({ playerName, countryId, crimeId, sentenceTotal, onComplete }: Props) {
  const reel = useMemo(() => buildReel(countryId), [countryId])
  const jitter = useMemo(() => Math.round((Math.random() - 0.5) * 44), [])
  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  const [spinning, setSpinning] = useState(!reducedMotion)
  const [landed, setLanded] = useState(reducedMotion)
  const [translateX, setTranslateX] = useState(0)
  const viewportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const vpWidth = viewportRef.current?.clientWidth ?? 560
    const target = -(WIN_INDEX * CARD_STEP + CARD_WIDTH / 2 - vpWidth / 2 + jitter)
    if (reducedMotion) {
      setTranslateX(target)
      setSpinning(false)
      setLanded(true)
      return
    }
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTranslateX(target)
      })
    })
    const timer = window.setTimeout(() => {
      setSpinning(false)
      setLanded(true)
    }, 4250)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
    }
  }, [jitter, reducedMotion])

  function skip() {
    const vpWidth = viewportRef.current?.clientWidth ?? 560
    setTranslateX(-(WIN_INDEX * CARD_STEP + CARD_WIDTH / 2 - vpWidth / 2))
    setSpinning(false)
    setLanded(true)
  }

  const winner = country(countryId)
  const crimeInfo = crime(crimeId)
  const warningText = 'warningText' in winner.gameplayTuning ? winner.gameplayTuning.warningText : undefined

  return (
    <div className="roulette-backdrop" role="presentation">
      <section
        className="card roulette-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="roulette-title"
      >
        <header className="roulette-head">
          <span className="roulette-kicker">BỐC THĂM QUỐC GIA NHẬP TRẠI</span>
          <h2 id="roulette-title">
            {landed ? `Kết quả: ${winner.name}` : 'Đang quay hồ sơ phân bổ…'}
          </h2>
        </header>

        <div className="roulette-viewport" ref={viewportRef}>
          <div className="roulette-needle" aria-hidden="true" />
          <div
            className={`roulette-track${spinning ? ' spinning' : ''}`}
            style={{ transform: `translate3d(${translateX}px, 0, 0)` }}
          >
            {reel.map((cid, idx) => {
              const c = country(cid)
              const isWinner = landed && idx === WIN_INDEX
              return (
                <div
                  key={idx}
                  className={`roulette-card${isWinner ? ' winner' : ''}`}
                  style={{ '--tier': tierColor[cid] } as React.CSSProperties}
                >
                  <span className="rc-code">{cid}</span>
                  <strong className="rc-name">{c.name}</strong>
                  <small className="rc-meta">
                    {c.gameplayTuning.difficulty} · {c.gameplayTuning.spawnWeight}%
                  </small>
                </div>
              )
            })}
          </div>
        </div>

        {landed ? (
          <div className="roulette-reveal">
            {warningText && (
              <div className="warning-banner" role="alert">
                <span aria-hidden="true">⚠️</span> <strong>{warningText}</strong>
              </div>
            )}
            <p className="roulette-summary">
              <strong>{playerName}</strong> · <strong>{winner.name}</strong> · {crimeInfo?.name ?? crimeId} · Án tham chiếu <strong>{sentenceTotal} tháng</strong>
            </p>
            <div className="roulette-actions">
              <button type="button" className="primary" onClick={onComplete}>
                Xem hồ sơ nhập trại ›
              </button>
            </div>
          </div>
        ) : (
          <div className="roulette-actions">
            <button type="button" onClick={skip}>
              Bỏ qua
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
