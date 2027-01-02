import { useCallback, useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { country, formatFunds, gameSession, stanceNames, type CountryId, type Stance } from '../../../entities/game-session'
import { CanteenActions } from './CanteenActions'
import './actions.css'

function stanceShortEffect(stance: Stance, countryId: CountryId): string {
  switch (stance) {
    case 'HARD_LABOR':
      return `+2 Cải tạo · ${formatFunds(15, countryId, { signed: true })} · −2 Sức khỏe`
    case 'TRAIN_STUDY':
      return `+2 Sức khỏe (${formatFunds(-5, countryId)} nếu đủ) · +2 Tinh thần · +1 Cải tạo`
    case 'SOCIALIZE':
      return `+3 Uy tín · −1 Cải tạo · ${formatFunds(-10, countryId)}`
    case 'LAY_LOW':
      return '+1 Tinh thần · +1 Cải tạo · −1 Uy tín · −50% rủi ro bạo lực'
  }
}

const postReleaseNames: Record<Stance, string> = {
  HARD_LABOR: 'Làm thuê tự do',
  TRAIN_STUDY: 'Việc chính ngạch / Học nghề',
  SOCIALIZE: 'Làm ăn xám',
  LAY_LOW: 'Tĩnh dưỡng / Gia đình',
}

function postReleaseShortEffect(stance: Stance, countryId: CountryId): string {
  const rent = countryId === 'US' ? 25 : countryId === 'SV' ? 20 : 15
  switch (stance) {
    case 'HARD_LABOR':
      return `Thu nhập ổn (${formatFunds(35 - rent, countryId, { signed: true })}/th) · −1 SK · +1 Cải tạo`
    case 'TRAIN_STUDY':
      return `Theo Cải tạo & chứng chỉ nghề · +2 Cải tạo · +1 Tinh thần`
    case 'SOCIALIZE': {
      const pct = Math.round(8 * country(countryId).gameplayTuning.recidivismGameplayChance * 10) / 10
      return `Tiền nhanh (${formatFunds(65 - rent, countryId, { signed: true })}/th) · Rủi ro ${pct}%/th bị bắt tái phạm`
    }
    case 'LAY_LOW':
      return '+2 Sức khỏe · +2 Tinh thần · Giảm tiền trọ nếu còn gia đình'
  }
}
const phaseLabel: Record<string, string> = {
  EARLY: 'Giai đoạn đầu',
  MID: 'Giai đoạn giữa',
  LATE: 'Giai đoạn cuối',
  POST_RELEASE: 'Hậu mãn hạn',
}

const stanceList: Stance[] = ['HARD_LABOR', 'TRAIN_STUDY', 'SOCIALIZE', 'LAY_LOW']

export function MonthlyFocusCard() {
  const run = useStore(gameSession, s => s.run)
  const [showCanteen, setShowCanteen] = useState(false)
  const wasRunningRef = useRef(false)

  const openCanteen = useCallback(() => {
    wasRunningRef.current = gameSession.getState().status === 'running'
    if (wasRunningRef.current) {
      gameSession.getState().pause()
    }
    setShowCanteen(true)
  }, [])

  const closeCanteen = useCallback(() => {
    setShowCanteen(false)
    if (wasRunningRef.current) {
      wasRunningRef.current = false
      const cur = gameSession.getState().run
      const safeToResume = !cur?.pauseReason || cur.pauseReason === 'Bạn đã tạm dừng.'
      if (cur && safeToResume && !cur.ending && !cur.pending && !cur.pendingReflection) {
        gameSession.getState().play()
      }
    }
  }, [])

  useEffect(() => {
    if (!showCanteen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') closeCanteen()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showCanteen, closeCanteen])

  if (!run) return null
  const p = run.player
  const inPrison = p.status === 'IN_PRISON'
  const released = p.status === 'RELEASED'
  const solitary = p.flags.solitaryMonths > 0
  const locked = (!inPrison && !released) || solitary || Boolean(run.ending)
  const spentThisMonth = p.spentMonth === run.currentMonth
  const autoCanteenEnabled = Boolean(run.settings.autoCanteen?.enabled)
  const homeName = country(p.countryId).name
  const activeLabels = released ? postReleaseNames : stanceNames

  let lockNote = ''
  if (solitary) lockNote = `Đang biệt giam (${p.flags.solitaryMonths} tháng còn lại): khóa toàn bộ chế độ sinh hoạt.`
  else if (released) lockNote = 'Hậu mãn hạn: chọn nhịp sống tái hòa nhập hàng tháng (đã tính chi phí sinh hoạt).'

  return (
    <section className="card focus-card" aria-labelledby="focus-heading">
      <header className="focus-head">
        <h2 id="focus-heading">{released ? 'Nhịp sống tái hòa nhập tháng này' : 'Chế độ sinh hoạt tháng này'}</h2>
        <span className="focus-tag">CÓ THỂ ĐỔI BẤT CỨ LÚC NÀO</span>
      </header>

      <p className="focus-sub">
        Tháng {run.currentMonth} · {phaseLabel[run.phase] ?? run.phase} · {homeName}
      </p>

      {lockNote && <p className="lock-note" role="status">{lockNote}</p>}

      <div className="pill-row" role="group" aria-label="Chọn chế độ sinh hoạt">
        {stanceList.map(stance => {
          const active = run.currentStance === stance
          return (
            <button
              key={stance}
              type="button"
              className={`stance-pill${active ? ' active' : ''}`}
              aria-pressed={active}
              disabled={locked}
              title={inPrison && p.countryId === 'SV' && stance === 'LAY_LOW' ? 'Ở El Salvador, nằm im = chết đói. Cân nhắc kỹ trước khi chọn.' : undefined}
              onClick={() => gameSession.getState().setStance(stance)}
            >
              {activeLabels[stance]}
            </button>
          )
        })}
      </div>

      <footer className="focus-foot">
        <div className="focus-summary">
          <strong>{activeLabels[run.currentStance]}</strong>
          <span>{released ? postReleaseShortEffect(run.currentStance, p.countryId) : stanceShortEffect(run.currentStance, p.countryId)}</span>
        </div>
        {inPrison && (
          <button
            type="button"
            className={`canteen-toggle${showCanteen ? ' open' : ''}`}
            aria-haspopup="dialog"
            aria-expanded={showCanteen}
            onClick={openCanteen}
          >
            Chi tiêu · Canteen {autoCanteenEnabled ? ' (Tự động)' : ''} {spentThisMonth ? ' (Đã dùng)' : ''}
          </button>
        )}
      </footer>

      {inPrison && showCanteen && (
        <div
          className="canteen-backdrop"
          role="presentation"
          onClick={e => {
            if (e.target === e.currentTarget) closeCanteen()
          }}
        >
          <div
            className="card canteen-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="canteen-heading"
          >
            <div className="canteen-modal-bar">
              <span className="canteen-balance">
                Tiền lưu ký: <strong>{formatFunds(p.stats.funds, p.countryId)}</strong>
              </span>
              <button
                type="button"
                className="canteen-close"
                aria-label="Đóng"
                onClick={closeCanteen}
              >
                Đóng ✕
              </button>
            </div>
            <CanteenActions />
          </div>
        </div>
      )}
    </section>
  )
}
