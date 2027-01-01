import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { clamp, countrySpecialtyPurchases, defaultAutoCanteen, formatFunds, gameSession, purchaseAllowed, purchaseCategoryLabels, purchaseRiskChance, purchases, purchasesForCountry, type Actor, type Purchase, type PurchaseCategory } from '../../../entities/game-session'
import './actions.css'

const categories: PurchaseCategory[] = ['canteen', 'inmate', 'black_market']

function disabledReason(p: Actor, action: Purchase, month: number, pending: string | null): string {
  const item = purchases[action]
  if (pending) return 'Đang chờ xử lý biến cố'
  if (p.status !== 'IN_PRISON') return 'Chỉ dùng trong trại giam'
  if (p.spentMonth === month) return 'Đã chi tiêu 1 lần trong tháng này'
  if (p.flags.solitaryMonths > 0 && action !== 'lawyer') return 'Đang bị biệt giam — chỉ có thể liên hệ luật sư'
  if (item.countries && !item.countries.includes(p.countryId)) return 'Không bán tại quốc gia này'
  if (item.excludedCountries && item.excludedCountries.includes(p.countryId)) return 'Không khả dụng tại quốc gia này'
  if (action === 'letter') {
    if (p.countryId === 'SV') return 'Bị khóa tại El Salvador'
    if (p.flags.familySupport >= 3) return 'Hậu phương đã đạt tối đa (3)'
  }
  if (action === 'discipline') {
    if (p.countryId === 'NO') return 'Không áp dụng tại Na Uy'
    if (p.flags.strikes <= 0) return 'Chưa có vi phạm kỷ luật'
  }
  if (action === 'lawyer') {
    if (p.totalReductionsCount >= 2) return 'Đã đạt tối đa 2 lần giảm án'
    if (p.lawyerBonus >= 0.15) return 'Đã cộng dồn tối đa +15%'
  }
  if (p.stats.funds < item.cost) return `Cần ${formatFunds(item.cost, p.countryId)}`
  return ''
}

interface Props {
  initialTab?: PurchaseCategory
  onlyAction?: Purchase
  allowedCategories?: PurchaseCategory[]
}

export function CanteenActions({ initialTab, onlyAction, allowedCategories }: Props = {}) {
  const run = useStore(gameSession, s => s.run)
  const auto = run?.settings.autoCanteen ?? defaultAutoCanteen()
  const [thresholdInput, setThresholdInput] = useState(String(auto.medicineBelow))
  const [activeTab, setActiveTab] = useState<PurchaseCategory>(initialTab ?? 'canteen')

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab)
  }, [initialTab])

  useEffect(() => {
    setThresholdInput(String(auto.medicineBelow))
  }, [auto.medicineBelow])

  if (!run || run.player.status !== 'IN_PRISON') return null
  const p = run.player
  const spentThisMonth = p.spentMonth === run.currentMonth
  const updateAuto = gameSession.getState().setAutoCanteen
  const visibleCategories: PurchaseCategory[] = allowedCategories
    ? allowedCategories
    : (p.flags.hasInmateContact ? categories : ['canteen', 'black_market'])
  const isCategoryLocked = (cat: PurchaseCategory) => Boolean(allowedCategories) && cat === 'inmate' && !p.flags.hasInmateContact
  const enabledCategories = visibleCategories.filter(cat => !isCategoryLocked(cat))
  const effectiveTab: PurchaseCategory = enabledCategories.includes(activeTab) ? activeTab : (enabledCategories[0] ?? 'canteen')
  const heading = onlyAction
    ? purchases[onlyAction].name
    : allowedCategories && allowedCategories.length === 1 && allowedCategories[0] === 'canteen'
      ? 'Căng-tin'
      : allowedCategories && !allowedCategories.includes('canteen')
        ? 'Bạn tù & Chợ đen'
        : 'Chi tiêu chủ động'
  const availablePurchases = onlyAction ? [onlyAction] : purchasesForCountry(p.countryId, effectiveTab)
  const [spec1Id, spec2Id] = countrySpecialtyPurchases(p.countryId)
  const spec1 = purchases[spec1Id]
  const spec2 = purchases[spec2Id]

  return (
    <section className="card action-panel" aria-labelledby="canteen-heading">
      <header className="panel-head">
        <h2 id="canteen-heading">{heading}</h2>
        <span className="panel-tag">{spentThisMonth ? 'Đã dùng tháng này' : 'Tối đa 1 lần/tháng'}</span>
      </header>
      {!onlyAction && (
        <div className="canteen-tabs" role="tablist" aria-label="Nguồn chi tiêu trong trại">
          {visibleCategories.map(cat => {
            const locked = isCategoryLocked(cat)
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                disabled={locked}
                title={locked ? 'Mở khóa khi Uy tín ≥ 45 hoặc có nhãn Bạn tù tin cậy' : undefined}
                aria-selected={effectiveTab === cat}
                className={`canteen-tab${effectiveTab === cat ? ' active' : ''}`}
                onClick={() => setActiveTab(cat)}
              >
                {purchaseCategoryLabels[cat]}
              </button>
            )
          })}
        </div>
      )}
      <div className="canteen-grid" role="tabpanel">
        {availablePurchases.map(action => {
          const item = purchases[action]
          const allowed = !run.pending && !run.ending && purchaseAllowed(p, action, run.currentMonth)
          const reason = allowed ? '' : disabledReason(p, action, run.currentMonth, run.pending)
          const riskPct = Math.round(purchaseRiskChance(action, p) * 100)
          return (
            <button
              key={action}
              type="button"
              className="canteen-btn"
              disabled={!allowed}
              title={reason || item.riskNote || item.name}
              onClick={() => gameSession.getState().buy(action)}
            >
              <div className="canteen-top">
                <strong>{item.name}</strong>
                <span className="cost-chip">{formatFunds(-item.cost, p.countryId)}</span>
              </div>
              {riskPct > 0 && !reason && (
                <small className="risk-note">Rủi ro {riskPct}%{item.riskNote ? ` · ${item.riskNote}` : ''}</small>
              )}
              {riskPct === 0 && item.countries && !reason && <small className="reason-note">Đặc trưng quốc gia</small>}
              {reason && <small className="reason-note">{reason}</small>}
            </button>
          )
        })}
      </div>

      {!onlyAction && (!allowedCategories || allowedCategories.includes('canteen')) && (
        <div className="auto-canteen">
        <div className="auto-canteen-head">
          <label className="auto-canteen-toggle">
            <input
              type="checkbox"
              checked={auto.enabled}
              disabled={Boolean(run.ending)}
              onChange={e => updateAuto({ enabled: e.target.checked })}
            />
            <strong>Tự động chi</strong>
          </label>
          <span className="auto-canteen-hint">Tối đa 1 món/tháng · Tự lưu mặc định cho ván sau</span>
        </div>

        <fieldset className="auto-canteen-options" disabled={!auto.enabled || Boolean(run.ending)}>
          <legend className="sr-only">Tùy chọn tự động chi Canteen</legend>

          <label className="auto-opt">
            <input
              type="checkbox"
              checked={auto.medicine}
              onChange={e => updateAuto({ medicine: e.target.checked })}
            />
            <span className="auto-opt-text">
              <strong>Thuốc bổ</strong> (khi sức khỏe dưới{' '}
              <input
                type="number"
                className="auto-num"
                aria-label="Ngưỡng sức khỏe tự mua thuốc bổ"
                min={10}
                max={95}
                step={5}
                value={thresholdInput}
                onChange={e => {
                  const raw = e.target.value
                  setThresholdInput(raw)
                  const val = Number(raw)
                  if (raw !== '' && !Number.isNaN(val) && val >= 10 && val <= 95) {
                    updateAuto({ medicineBelow: val })
                  }
                }}
                onBlur={() => {
                  const parsed = Number(thresholdInput)
                  const next = thresholdInput === '' || Number.isNaN(parsed)
                    ? auto.medicineBelow
                    : Math.round(clamp(parsed, 10, 95))
                  updateAuto({ medicineBelow: next })
                  setThresholdInput(String(next))
                }}
              />
              )
            </span>
          </label>

          <label className={`auto-opt${p.countryId === 'NO' ? ' locked' : ''}`}>
            <input
              type="checkbox"
              checked={auto.discipline && p.countryId !== 'NO'}
              disabled={p.countryId === 'NO'}
              onChange={e => updateAuto({ discipline: e.target.checked })}
            />
            <span className="auto-opt-text">
              <strong>Chạy điểm (−1 vi phạm)</strong>{' '}
              {p.countryId === 'NO' ? '(Không áp dụng tại Na Uy)' : '(khi có ≥ 1 vi phạm kỷ luật)'}
            </span>
          </label>

          <label className={`auto-opt${p.countryId === 'SV' ? ' locked' : ''}`}>
            <input
              type="checkbox"
              checked={auto.letter && p.countryId !== 'SV'}
              disabled={p.countryId === 'SV'}
              onChange={e => updateAuto({ letter: e.target.checked })}
            />
            <span className="auto-opt-text">
              <strong>Gửi thư (+1 hậu phương)</strong>{' '}
              {p.countryId === 'SV' ? '(Bị khóa tại El Salvador)' : '(khi hậu phương dưới mức 3)'}
            </span>
          </label>

          <label className="auto-opt">
            <input
              type="checkbox"
              checked={auto.lawyer}
              onChange={e => updateAuto({ lawyer: e.target.checked })}
            />
            <span className="auto-opt-text">
              <strong>Tư vấn luật (+5% kỳ xét)</strong> (trước kỳ xét giảm án định kỳ mỗi 12 tháng)
            </span>
          </label>

          <label className="auto-opt">
            <input
              type="checkbox"
              checked={Boolean(auto.countrySpecialty1)}
              onChange={e => updateAuto({ countrySpecialty1: e.target.checked })}
            />
            <span className="auto-opt-text">
              <strong>{spec1.name}</strong> (khi tinh thần hoặc sức khỏe dưới 65)
            </span>
          </label>

          <label className="auto-opt">
            <input
              type="checkbox"
              checked={Boolean(auto.countrySpecialty2)}
              onChange={e => updateAuto({ countrySpecialty2: e.target.checked })}
            />
            <span className="auto-opt-text">
              <strong>{spec2.name}</strong> (khi tiền lưu ký dư từ {formatFunds(spec2.cost + 40, p.countryId)})
            </span>
          </label>
        </fieldset>
      </div>
      )}
    </section>
  )
}
