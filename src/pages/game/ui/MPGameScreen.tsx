import { useEffect, useRef, useState } from 'react'
import {
  MultiplayerApiError,
  buyMpItem,
  choiceActualCost,
  chooseMpEvent,
  clearCurrentMpRoomId,
  clearPlayerToken,
  commitMpStance,
  country,
  crime,
  eventById,
  forfeitMpRoom,
  formatFunds,
  formatPlayerStanceLabel,
  formatTurnWait,
  getMpRoom,
  gameSession,
  getPresenceDisplay,
  getSharedStanceBonusDisplay,
  getSpeedLastUpdatedBy,
  getTurnReadiness,
  purchaseCategoryLabels,
  purchaseRiskChance,
  purchases,
  purchasesForCountry,
  performMpOutsideAction,
  setMpIntendedStance,
  setMpSharedSpeed,
  stanceNames,
  statNames,
  submitMpDilemmaChoice,
  transferMpResource,
  type MpOutsideAction,
  type MpRoomStateResponse,
  type MpSpeed,
  type Purchase,
  type PurchaseCategory,
  type MpTransferAction,
  type Stance,
} from '../../../entities/game-session'
import { QuickChat } from '../../../features/mp-quick-chat'
import { VoteKickPanel } from '../../../features/mp-vote-kick'
import { MPResults } from './MPResults'
import { SpawnRoulette } from './SpawnRoulette'

interface Props {
  onSolo: () => void
  initialState: MpRoomStateResponse
  token: string
  onLeave: () => void
  onTheme: () => void
  onFont: () => void
  largeFont: boolean
}

const STANCES: Stance[] = ['HARD_LABOR', 'TRAIN_STUDY', 'SOCIALIZE', 'LAY_LOW']
const CATEGORIES: PurchaseCategory[] = ['canteen', 'inmate', 'black_market']

function formatMpLogText(text: string): string {
  return text.replace(/\b(HARD_LABOR|TRAIN_STUDY|SOCIALIZE|LAY_LOW)\b/g, code => stanceNames[code as Stance] ?? code)
}

function preserveSpeed(room: MpRoomStateResponse['room'], current: MpRoomStateResponse['room']) {
  return {
    ...room,
    sharedSpeed: current.sharedSpeed,
    sharedSpeedUpdatedBy: current.sharedSpeedUpdatedBy,
    sharedSpeedUpdatedAt: current.sharedSpeedUpdatedAt,
  }
}

function hasSeenRoulette(roomId: string): boolean {
  try {
    return typeof window !== 'undefined' && window.sessionStorage.getItem(`mp_roulette_seen_${roomId}`) === '1'
  } catch {
    return true
  }
}

function markRouletteSeen(roomId: string) {
  try {
    if (typeof window !== 'undefined') window.sessionStorage.setItem(`mp_roulette_seen_${roomId}`, '1')
  } catch {
    // ignore storage errors
  }
}

export function MPGameScreen({ initialState, token, onLeave, onTheme, onFont, largeFont, onSolo }: Props) {
  const [state, setState] = useState<MpRoomStateResponse>(initialState)
  const [showRoulette, setShowRoulette] = useState(
    () => initialState.myPrivate.currentMonth === 0 && !hasSeenRoulette(initialState.room.id),
  )
  const [selectedStance, setSelectedStance] = useState<Stance | null>(
    initialState.myPrivate.committedStance ?? initialState.myPrivate.intendedStance ?? null,
  )
  const [submitting, setSubmitting] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const [buying, setBuying] = useState(false)
  const [canteenOpen, setCanteenOpen] = useState(false)
  const [canteenTab, setCanteenTab] = useState<PurchaseCategory>('canteen')
  const [dilemmaBusy, setDilemmaBusy] = useState(false)
  const [transferBusy, setTransferBusy] = useState(false)
  const [outsideBusy, setOutsideBusy] = useState(false)
  const [targetCellmateId, setTargetCellmateId] = useState<string>('')
  const [notice, setNotice] = useState('')
  const [retryTurn, setRetryTurn] = useState<{ month: number; stance: Stance } | null>(null)
  const [error, setError] = useState('')
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [pendingSpeed, setPendingSpeed] = useState<MpSpeed | null>(null)
  const [speedError, setSpeedError] = useState(false)
  const speedRevision = useRef(0)

  const room = state.room
  const me = state.myPrivate
  const home = country(room.countryId)
  const crimeInfo = crime(room.crimeId)
  const pendingEvent = me.pendingEventId ? eventById(me.pendingEventId) : undefined

  const totalSentence = me.sentenceTotal ?? room.sentenceTotal
  const remainingSentence = me.sentenceRemaining ?? Math.max(0, totalSentence - me.currentMonth)
  const progressPct = totalSentence > 0 ? Math.min(100, Math.round(((totalSentence - remainingSentence) / totalSentence) * 100)) : 0

  function transferToSolo() {
    try {
      gameSession.getState().continueFromRoom(state)
      clearCurrentMpRoomId()
      clearPlayerToken(room.id)
      onSolo()
    } catch {
      setError('Chưa lưu được ván chơi đơn. Hãy thử lại.')
    }
  }

  useEffect(() => {
    if (!state.soloState) return
    try {
      gameSession.getState().continueFromRoom(state)
    } catch {
      setError('Chưa lưu được ván chơi đơn. Chọn tiếp tục để thử lại.')
    }
  }, [state.soloState])

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (room.status === 'finished') return
    let cancelled = false
    let timerId: number | undefined

    async function poll() {
      if (cancelled) return
      const revision = speedRevision.current
      try {
        const next = await getMpRoom(room.id, token)
        if (cancelled) return
        setState(prev => {
          if (next.myPrivate.currentMonth > prev.myPrivate.currentMonth) {
            setNotice(`Tháng ${next.myPrivate.currentMonth} đã hoàn tất.`)
            setSelectedStance(next.myPrivate.committedStance ?? next.myPrivate.intendedStance ?? null)
          }
          if (revision === speedRevision.current) return next
          return { ...next, room: preserveSpeed(next.room, prev.room) }
        })
        setError('')
        if (next.room.status === 'finished') return
      } catch (err) {
        if (cancelled) return
        if (err instanceof MultiplayerApiError && (err.status === 401 || err.status === 404)) {
          clearPlayerToken(room.id)
          clearCurrentMpRoomId()
          onLeave()
          return
        }
        setError('Đang kết nối lại...')
      }
      if (!cancelled) {
        timerId = window.setTimeout(() => void poll(), 3000)
      }
    }

    timerId = window.setTimeout(() => void poll(), 3000)
    return () => {
      cancelled = true
      if (timerId !== undefined) window.clearTimeout(timerId)
    }
  }, [room.id, room.status, token, onLeave])

  async function handlePickStance(stance: Stance) {
    if (me.committedStance !== null || me.status !== 'in_prison' || submitting || Boolean(pendingEvent)) return
    setSelectedStance(stance)
    setError('')
    try {
      await setMpIntendedStance(room.id, token, stance)
      const refreshed = await getMpRoom(room.id, token)
      setState(prev => ({ ...refreshed, room: preserveSpeed(refreshed.room, prev.room) }))
    } catch (err) {
      setError(err instanceof MultiplayerApiError ? err.message : 'Không cập nhật được lựa chọn.')
    }
  }

  async function handleCommit(retry = false) {
    const turn = retry ? retryTurn : selectedStance && { month: room.currentMonth, stance: selectedStance }
    if (!turn || submitting) return
    if (!retry && (retryTurn || me.committedStance || me.status !== 'in_prison' || state.storyState?.activeDilemma)) return
    setSubmitting(true)
    setError('')
    try {
      const res = await commitMpStance(room.id, token, turn.stance, turn.month)
      setRetryTurn(null)
      if (res.resolved && res.myPrivate) {
        setNotice(`Tháng ${res.myPrivate.currentMonth} đã hoàn tất.`)
        setSelectedStance(null)
      }
      const refreshed = await getMpRoom(room.id, token)
      setState(prev => ({ ...refreshed, room: preserveSpeed(refreshed.room, prev.room) }))
    } catch (err) {
      setRetryTurn(err instanceof MultiplayerApiError && err.status < 500 ? null : turn)
      setError(err instanceof MultiplayerApiError ? err.message : 'Chưa xác nhận được lượt. Bạn có thể bấm Chốt tháng để thử lại.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleChoose(choiceIndex: number) {
    if (!pendingEvent || choosing) return
    setChoosing(true)
    setError('')
    try {
      const res = await chooseMpEvent(room.id, token, pendingEvent.id, choiceIndex)
      setNotice(res.log)
      const refreshed = await getMpRoom(room.id, token)
      setState(prev => ({ ...refreshed, room: preserveSpeed(refreshed.room, prev.room) }))
    } catch (err) {
      setError(err instanceof MultiplayerApiError ? err.message : 'Không xử lý được biến cố.')
    } finally {
      setChoosing(false)
    }
  }

  async function handleBuy(action: Purchase) {
    if (buying) return
    setBuying(true)
    setError('')
    try {
      const res = await buyMpItem(room.id, token, action)
      setNotice(res.outcomeNote || `Đã chi tiêu: ${purchases[action].name}`)
      const refreshed = await getMpRoom(room.id, token)
      setState(prev => ({ ...refreshed, room: preserveSpeed(refreshed.room, prev.room) }))
    } catch (err) {
      setError(err instanceof MultiplayerApiError ? err.message : 'Không thể mua mặt hàng này.')
    } finally {
      setBuying(false)
    }
  }

  async function handleSpeed(speed: MpSpeed) {
    if (pendingSpeed !== null || speed === room.sharedSpeed) return
    setPendingSpeed(speed)
    setSpeedError(false)
    try {
      const result = await setMpSharedSpeed(room.id, token, speed)
      speedRevision.current++
      setState(prev => ({
        ...prev,
        room: { ...prev.room, sharedSpeed: result.sharedSpeed, sharedSpeedUpdatedBy: me.id },
      }))
    } catch {
      setSpeedError(true)
    } finally {
      setPendingSpeed(null)
    }
  }

  async function handleDilemmaPick(choiceId: string) {
    if (dilemmaBusy || me.status !== 'in_prison') return
    setDilemmaBusy(true)
    setError('')
    try {
      const res = await submitMpDilemmaChoice(room.id, token, choiceId)
      setNotice(
        res.resolved
          ? (res.roomAlert ?? 'Biến cố cả buồng đã ngã ngũ!')
          : 'Đã niêm phong lựa chọn mật — đang chờ đồng phạm còn lại.',
      )
      const refreshed = await getMpRoom(room.id, token)
      setState(prev => ({ ...refreshed, room: preserveSpeed(refreshed.room, prev.room) }))
    } catch (err) {
      setError(err instanceof MultiplayerApiError ? err.message : 'Không chốt được lựa chọn biến cố.')
    } finally {
      setDilemmaBusy(false)
    }
  }

  async function handleInmateTransfer(action: MpTransferAction) {
    const activeOthers = state.players.filter(p => p.id !== me.id && p.status === 'in_prison')
    const chosenTarget = activeOthers.find(p => p.id === targetCellmateId)?.id ?? activeOthers[0]?.id
    if (!chosenTarget || transferBusy) return
    setTransferBusy(true)
    setError('')
    try {
      const res = await transferMpResource(room.id, token, chosenTarget, action)
      setNotice(res.summary)
      const refreshed = await getMpRoom(room.id, token)
      setState(prev => ({ ...refreshed, room: preserveSpeed(refreshed.room, prev.room) }))
    } catch (err) {
      setError(err instanceof MultiplayerApiError ? err.message : 'Giao dịch nội bộ thất bại.')
    } finally {
      setTransferBusy(false)
    }
  }

  async function handleOutsideAction(action: MpOutsideAction) {
    const activeInmates = state.players.filter(p => p.status === 'in_prison')
    const chosenTarget =
      action === 'RAID_STASH' ? null : (activeInmates.find(p => p.id === targetCellmateId)?.id ?? activeInmates[0]?.id)
    if (action !== 'RAID_STASH' && !chosenTarget) return
    if (outsideBusy) return
    setOutsideBusy(true)
    setError('')
    try {
      const res = await performMpOutsideAction(room.id, token, action, chosenTarget)
      setNotice(res.roomAlert)
      const refreshed = await getMpRoom(room.id, token)
      setState(prev => ({ ...refreshed, room: preserveSpeed(refreshed.room, prev.room) }))
    } catch (err) {
      setError(err instanceof MultiplayerApiError ? err.message : 'Thao tác hậu phương thất bại.')
    } finally {
      setOutsideBusy(false)
    }
  }

  async function handleExit() {
    if (room.status === 'playing' && me.status === 'in_prison') {
      try {
        await forfeitMpRoom(room.id, token)
      } catch {
        // still clear local session on network failure
      }
    }
    clearPlayerToken(room.id)
    clearCurrentMpRoomId()
    onLeave()
  }

  function mpPurchaseDisabledReason(action: Purchase): string {
    const spec = purchases[action]
    if (pendingEvent) return 'Đang chờ xử lý biến cố'
    if (me.status !== 'in_prison') return 'Chỉ dùng trong trại giam'
    if ((me.spentMonth ?? -1) === me.currentMonth) return 'Đã chi tiêu 1 lần tháng này'
    if (me.solitaryMonths > 0 && action !== 'lawyer') return 'Đang bị biệt giam — chỉ liên hệ luật sư'
    if (spec.category === 'inmate' && !me.hasInmateContact) return 'Chưa mở khóa Bạn tù'
    if (spec.countries && !spec.countries.includes(room.countryId)) return 'Không bán tại quốc gia này'
    if (spec.excludedCountries && spec.excludedCountries.includes(room.countryId)) return 'Không khả dụng tại quốc gia này'
    if (action === 'letter') {
      if (room.countryId === 'SV') return 'Bị khóa tại El Salvador'
      if ((me.familySupport ?? 0) >= 3) return 'Hậu phương đã đạt tối đa (3)'
    }
    if (action === 'discipline') {
      if (room.countryId === 'NO') return 'Không áp dụng tại Na Uy'
      if ((me.strikes ?? 0) <= 0) return 'Chưa có vi phạm kỷ luật'
    }
    if (action === 'lawyer') {
      if ((me.totalReductionsCount ?? 0) >= 2) return 'Đã đạt tối đa 2 lần giảm án'
      if ((me.lawyerBonus ?? 0) >= 0.15) return 'Đã cộng dồn tối đa +15%'
    }
    if (me.stats.funds < spec.cost) return `Cần ${formatFunds(spec.cost, room.countryId)}`
    return ''
  }

  const orderedPlayers = [
    ...state.players.filter(p => p.id === me.id),
    ...state.players.filter(p => p.id !== me.id),
  ]
  const sharedBonusDisplay = getSharedStanceBonusDisplay(state.players)
  const speedAuthor = getSpeedLastUpdatedBy(room, state.players, me.id)
  const readiness = getTurnReadiness(state.players)
  const story = state.storyState
  const activeCellmates = state.players.filter(p => p.id !== me.id && p.status === 'in_prison')
  const selectedCellmateId = activeCellmates.find(p => p.id === targetCellmateId)?.id ?? activeCellmates[0]?.id ?? ''
  const spentThisMonth = (me.spentMonth ?? -1) === me.currentMonth
  const visibleCategories: PurchaseCategory[] = me.hasInmateContact ? CATEGORIES : ['canteen', 'black_market']
  const effectiveTab: PurchaseCategory = visibleCategories.includes(canteenTab) ? canteenTab : 'canteen'
  const availablePurchases = purchasesForCountry(room.countryId, effectiveTab)

  if (showRoulette) {
    return (
      <SpawnRoulette
        playerName={me.name}
        countryId={room.countryId}
        crimeId={room.crimeId}
        sentenceTotal={totalSentence}
        onComplete={() => {
          markRouletteSeen(room.id)
          setShowRoulette(false)
        }}
      />
    )
  }

  if (room.status === 'finished' || me.status === 'deceased') {
    const finished = room.status === 'finished'
    return (
      <main className="mp-outcome">
        <section className="card mp-card">
          <span className="intake-kicker">PHÒNG {room.roomCode} · THÁNG {room.currentMonth}</span>
          <h1>{finished ? 'Kết quả ván mô phỏng' : 'Nhân vật của bạn đã qua đời'}</h1>
          {finished ? <>
            <p>{home.name} · {crimeInfo?.name ?? room.crimeId} · Án ban đầu {room.sentenceTotal} tháng</p>
            <MPResults players={state.players} myId={me.id} />
          </> : <p>Phòng vẫn đang chơi. Kết quả của cả phòng sẽ xuất hiện tại đây khi ván kết thúc.</p>}
          {error && <p role="alert">{error}</p>}
          <div className="mp-actions">
            {state.soloState && <button type="button" className="primary" onClick={transferToSolo}>Tiếp tục chơi đơn</button>}
            <button type="button" onClick={handleExit}>Về màn hình chính</button>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="session mp-game">
      <header className="transport">
        <div className="transport-head">
          <h1>
            <button type="button" className="mp-brand-btn" onClick={handleExit} title="Rời phòng về menu chính">
              <em>1</em> trong 11 triệu
            </button>
            {' '}· MP {room.roomCode}
          </h1>
          <div className="clock"><strong>{me.currentMonth}</strong> tháng</div>
          <div className="progress">
            <span>{home.name} · {crimeInfo?.name ?? room.crimeId} · Còn {remainingSentence} / {totalSentence} tháng</span>
            <div className="progress-track" aria-hidden="true">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
          <div className="toolbar">
            <button type="button" onClick={onFont} aria-pressed={largeFont} aria-label="Tăng cỡ chữ">A+</button>
            <button type="button" aria-label="Đổi giao diện sáng hoặc tối" onClick={onTheme}>◐</button>
            <button type="button" onClick={handleExit}>Rời phòng</button>
          </div>
        </div>
      </header>

      {retryTurn && (
        <div className="mp-banner">
          <span role="status">Chưa xác nhận được lượt tháng {retryTurn.month}.</span>{' '}
          <button type="button" disabled={submitting} onClick={() => void handleCommit(true)}>
            {submitting ? 'Đang gửi lại…' : 'Thử lại lượt này'}
          </button>
        </div>
      )}
      {error && !retryTurn && <div className="mp-banner" role="alert">{error}</div>}
      {notice && <div className="mp-note" role="status" style={{ padding: '0 1.5rem' }}>{notice}</div>}
      {story?.roomAlert && (
        <div className="mp-story-alert" role="status">
          <strong>Diễn biến buồng giam:</strong> {story.roomAlert}
        </div>
      )}

      <div className="mp-game-grid">
        <section className="stack">
          {story?.caseBrief && (
            <details className="card mp-brief-card" open={me.currentMonth <= 1}>
              <summary>
                <span>{story.caseBrief.title}</span>
                {me.isSnitch && <span className="mp-snitch-pill">Dấu mật: Kẻ chỉ điểm</span>}
              </summary>
              <p className="mp-brief-kicker">{story.caseBrief.kicker}</p>
              <p>{story.caseBrief.synopsis}</p>
              <p className="mp-brief-stakes"><strong>Thế giằng co:</strong> {story.caseBrief.stakes}</p>
            </details>
          )}

          {story?.activeDilemma && me.status === 'in_prison' && (
            <section className="card mp-dilemma-card" aria-labelledby="mp-dilemma-title">
              <span className="intake-kicker">{story.activeDilemma.kicker}</span>
              <h2 id="mp-dilemma-title">{story.activeDilemma.title}</h2>
              <p className="mp-dilemma-desc">{story.activeDilemma.description}</p>
              <div className="mp-dilemma-progress" role="status">
                Phiếu kín đã chốt: <strong>{story.activeDilemma.readyCount}/{story.activeDilemma.totalCount}</strong>
                {story.activeDilemma.waitingNames.length > 0 && (
                  <span> · Đang chờ {story.activeDilemma.waitingNames.join(', ')}</span>
                )}
              </div>
              {story.activeDilemma.myChoice ? (
                <p className="mp-note" role="status">
                  Lựa chọn bí mật của bạn đã được niêm phong. Hệ quả sẽ công bố khi cả buồng chốt đủ.
                </p>
              ) : (
                <div className="mp-dilemma-options">
                  {story.activeDilemma.options.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      className="choice-btn"
                      disabled={dilemmaBusy}
                      onClick={() => void handleDilemmaPick(opt.id)}
                    >
                      <strong>{opt.label}</strong>
                      <small>{opt.hint}</small>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Stats Card — matching Single-Player meters */}
          <div className="card">
            <div className="focus-head" style={{ marginBottom: '.6rem' }}>
              <h2>Hồ sơ của bạn ({me.name})</h2>
              <span className="focus-tag">
                Hậu phương {me.familySupport ?? 0}/3 · Vi phạm {me.strikes ?? 0}
                {me.solitaryMonths > 0 ? ` · Biệt giam ${me.solitaryMonths} th` : ''}
              </span>
            </div>
            <div className="mp-meters">
              {(['health', 'sanity', 'rehab', 'respect'] as const).map(k => (
                <div key={k} className="mp-meter">
                  <div className="mp-meter-head">
                    <span>{statNames[k]}</span>
                    <strong>{me.stats[k]}</strong>
                  </div>
                  <div className="mp-meter-bar">
                    <div
                      className={`mp-meter-fill${me.stats[k] < 25 ? ' low' : ''}`}
                      style={{ width: `${Math.max(0, Math.min(100, me.stats[k]))}%` }}
                    />
                  </div>
                </div>
              ))}
              <div className="mp-meter funds">
                <div className="mp-meter-head">
                  <span>{statNames.funds}</span>
                  <strong>{formatFunds(me.stats.funds, room.countryId)}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Monthly Focus & Canteen Trigger — matching Single-Player */}
          <div className="card focus-card">
            <div className="focus-head">
              <h2>Tập trung tháng {me.currentMonth + 1}</h2>
              <span className="focus-tag">
                {pendingEvent ? 'Cần xử lý biến cố' : me.committedStance ? 'Đã chốt lượt' : 'Chọn chế độ & chốt tháng'}
              </span>
            </div>
            {me.status !== 'in_prison' ? (
              me.status === 'released' || me.status === 'escaped' ? (
                <div className="mp-outside-panel">
                  <p>
                    Bạn đã bước ra khỏi song sắt trước đồng bọn. Mỗi tháng bạn có thể tác động ngược vào buồng giam hoặc độc chiếm quỹ đen chung:
                  </p>
                  {activeCellmates.length > 0 && (
                    <label className="mp-target-picker">
                      <span>Đồng phạm mục tiêu trong trại:</span>
                      <select
                        value={selectedCellmateId}
                        onChange={e => setTargetCellmateId(e.target.value)}
                        disabled={!story?.canActOutsideThisMonth || outsideBusy}
                      >
                        {activeCellmates.map(c => (
                          <option key={c.id} value={c.id}>
                            {c.name} (SK: {c.health} · UT: {c.respect})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <div className="mp-dilemma-options">
                    <button
                      type="button"
                      className="choice-btn"
                      disabled={!story?.canActOutsideThisMonth || outsideBusy || me.stats.funds < 30}
                      onClick={() => void handleOutsideAction('SEND_CARE_PACK')}
                    >
                      <strong>Gửi quà &amp; tiền tiếp tế hợp pháp (−30 Funds)</strong>
                      <small>Đồng phạm được chọn nhận +45 Funds lưu ký và +8 Tinh thần.</small>
                    </button>
                    <button
                      type="button"
                      className="choice-btn"
                      disabled={!story?.canActOutsideThisMonth || outsideBusy}
                      onClick={() => void handleOutsideAction('SMUGGLE_CONTRABAND')}
                    >
                      <strong>Tuồn gói hàng lậu vượt tường rào</strong>
                      <small>70% trót lọt (+90 Funds, +6 Uy tín cho bạn tù); 30% bị chó nghiệp vụ tóm (+1 vi phạm cho người nhận)!</small>
                    </button>
                    <button
                      type="button"
                      className="choice-btn"
                      disabled={!story?.canActOutsideThisMonth || outsideBusy}
                      onClick={() => void handleOutsideAction('RAID_STASH')}
                    >
                      <strong>Đào trộm sạch quỹ đen chung ngoài đời (+150 Funds)</strong>
                      <small>Đâm sau lưng tất cả đồng phạm còn trong trại (mỗi người bị −25 Funds và −14 Tinh thần)!</small>
                    </button>
                  </div>
                  {!story?.canActOutsideThisMonth && (
                    <p className="mp-note">Đã hành động trong tháng này — chờ đồng phạm trong trại qua tháng tiếp theo.</p>
                  )}
                </div>
              ) : (
                <p>Trạng thái hiện tại: <strong>{me.status}</strong>. Đang chờ các thành viên còn lại hoàn tất.</p>
              )
            ) : (
              <>
                <div className="pill-row">
                  {STANCES.map(s => (
                    <button
                      key={s}
                      type="button"
                      className={`stance-pill${selectedStance === s ? ' active' : ''}`}
                      aria-pressed={selectedStance === s}
                      disabled={me.committedStance !== null || submitting || Boolean(pendingEvent) || Boolean(story?.activeDilemma)}
                      onClick={() => void handlePickStance(s)}
                    >
                      {stanceNames[s]}
                    </button>
                  ))}
                </div>
                <div className="focus-foot">
                  <button
                    type="button"
                    className="primary"
                    disabled={Boolean(retryTurn) || !selectedStance || me.committedStance !== null || submitting || Boolean(pendingEvent) || Boolean(story?.activeDilemma)}
                    onClick={() => void handleCommit()}
                  >
                    {me.committedStance !== null
                      ? `Đã chốt (${stanceNames[me.committedStance]}) · Đang chờ...`
                      : submitting
                        ? 'Đang chốt...'
                        : selectedStance
                          ? `Chốt tháng (${stanceNames[selectedStance]})`
                          : 'Chọn chế độ để chốt'}
                  </button>
                  <button
                    type="button"
                    className="canteen-toggle"
                    disabled={Boolean(pendingEvent)}
                    onClick={() => setCanteenOpen(true)}
                  >
                    Chi tiêu · Canteen{spentThisMonth ? ' (Đã dùng)' : ''}
                  </button>
                </div>
              </>
            )}
          </div>

          {me.status === 'in_prison' && activeCellmates.length > 0 && (
            <div className="card mp-transfer-card">
              <h2>Giao dịch ngầm &amp; Luật buồng giam (1 lần/tháng)</h2>
              <label className="mp-target-picker">
                <span>Chọn bạn cùng buồng:</span>
                <select
                  value={selectedCellmateId}
                  onChange={e => setTargetCellmateId(e.target.value)}
                  disabled={!story?.canTransferThisMonth || transferBusy}
                >
                  {activeCellmates.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} (SK: {c.health} · UT: {c.respect})
                    </option>
                  ))}
                </select>
              </label>
              <div className="mp-actions">
                <button
                  type="button"
                  disabled={!story?.canTransferThisMonth || transferBusy || me.stats.funds < 40}
                  onClick={() => void handleInmateTransfer('GIFT_FUNDS')}
                >
                  Tuồn 35 Funds (−40 Funds)
                </button>
                <button
                  type="button"
                  disabled={!story?.canTransferThisMonth || transferBusy || me.stats.funds < 45}
                  onClick={() => void handleInmateTransfer('SMUGGLE_MEDS')}
                >
                  Cứu thuốc lậu +12 SK (−45 Funds)
                </button>
                <button
                  type="button"
                  disabled={
                    !story?.canTransferThisMonth ||
                    transferBusy ||
                    me.stats.respect < ((activeCellmates.find(c => c.id === selectedCellmateId)?.respect ?? 999) + 10)
                  }
                  title="Đòi hỏi Uy tín của bạn cao hơn đối phương ít nhất 10 điểm"
                  onClick={() => void handleInmateTransfer('EXTORT_CELLMATE')}
                >
                  Trấn lột +30 Funds (UT vượt ≥ 10)
                </button>
              </div>
            </div>
          )}

          {/* Long-form Event & Story Journal — matching Single-Player EventFeed */}
          <div className="card">
            <div className="focus-head" style={{ marginBottom: '.65rem' }}>
              <h2>Nhật ký ván ({me.recentLogs?.length ?? 0})</h2>
              <span className="focus-tag">Biến cố · Sinh hoạt · Chi tiêu</span>
            </div>
            {me.recentLogs && me.recentLogs.length > 0 ? (
              <ul className="mp-journal">
                {[...me.recentLogs].reverse().map((entry, idx) => {
                  const cleanText = formatMpLogText(entry.text)
                  const redundantTitle = entry.title.trim() === `Tháng ${entry.month}`
                  return (
                    <li key={`${entry.month}-${idx}`} className="mp-journal-item">
                      <span className="mp-journal-month">THÁNG {entry.month}</span>
                      {!redundantTitle && <strong>{entry.title}</strong>}
                      <p>{cleanText}</p>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p style={{ color: 'var(--muted)', margin: 0 }}>
                Chọn chế độ sinh hoạt và bấm Chốt tháng để bắt đầu câu chuyện tháng đầu tiên trong trại.
              </p>
            )}
          </div>
        </section>

        <aside className="stack">
          <section className="card mp-card">
            <h2>Buồng giam ({state.players.length} người)</h2>
            <section className="mp-room-meta" aria-label="Bảng chờ">
              <strong>Bảng chờ · Tháng {room.currentMonth + 1}</strong>
              <div role="status">
                {readiness.ready}/{readiness.total} người đã chốt.{' '}
                {readiness.waiting.length ? `Đang chờ ${readiness.waiting.join(', ')}.` : 'Đang cập nhật lượt.'}
              </div>
              <span>Thời gian từ đầu lượt: {formatTurnWait(room.currentTurnStartedAt, nowMs)}</span>
              <VoteKickPanel state={state} token={token} />
            </section>
            <ul className="mp-slots">
              {orderedPlayers.map(player => {
                const presence = getPresenceDisplay(player, me.id)
                return (
                  <li key={player.id} className="mp-slot filled">
                    <div className="mp-slot-main">
                      <div className="mp-slot-name">
                        <strong>{player.name}</strong>
                        {presence.isSelf && <span className="mp-badge-self">Bạn</span>}
                        {presence.showDot && presence.dotColor && (
                          <span className="mp-dot" style={{ backgroundColor: presence.dotColor }} title={presence.label} />
                        )}
                      </div>
                      <span style={{ fontSize: '.82rem', color: 'var(--muted)' }}>
                        {formatPlayerStanceLabel(player, stanceNames)}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
            {sharedBonusDisplay && (
              <p className="mp-note" role="status">{sharedBonusDisplay.text}</p>
            )}
            <div className="mp-room-meta" style={{ fontSize: '.82rem', color: 'var(--muted)' }}>
              <strong id="mp-speed-label">Tốc độ chung</strong>
              <div className="mp-actions mp-speed" role="group" aria-labelledby="mp-speed-label" aria-busy={pendingSpeed !== null}>
                {([1, 4, 16] as const).map(speed => {
                  const active = speed === (pendingSpeed ?? room.sharedSpeed)
                  return (
                    <button
                      key={speed}
                      type="button"
                      className={active ? 'primary' : ''}
                      aria-pressed={active}
                      aria-disabled={pendingSpeed !== null}
                      onClick={() => void handleSpeed(speed)}
                    >
                      {speed}x
                    </button>
                  )
                })}
              </div>
              <span role="status">{pendingSpeed !== null ? 'Đang đồng bộ…' : speedAuthor}</span>
              {speedError && <div role="alert">Không đổi được tốc độ. Thử lại.</div>}
            </div>
          </section>
          <QuickChat state={state} token={token} />
        </aside>
      </div>

      {/* Story Event Modal — identical experience to Single-Player */}
      {pendingEvent && !retryTurn && (
        <div className="canteen-backdrop" role="dialog" aria-modal="true" aria-labelledby="mp-event-title">
          <div className="card mp-event-modal">
            <span className="intake-kicker">THÁNG {me.currentMonth} · {pendingEvent.priority}</span>
            <h2 id="mp-event-title">{pendingEvent.title}</h2>
            <p className="mp-event-desc">{pendingEvent.description}</p>
            <div className="mp-event-choices">
              {pendingEvent.choices.map((ch, idx) => {
                const cost = ch.dynamicCost ? choiceActualCost(ch, room.countryId) : 0
                const unaffordable = ch.dynamicCost && me.stats.funds < cost
                return (
                  <button
                    key={idx}
                    type="button"
                    className="mp-choice-btn"
                    disabled={choosing || unaffordable}
                    onClick={() => void handleChoose(idx)}
                  >
                    <span>{ch.text}</span>
                    {cost > 0 && (
                      <small className="cost-chip">
                        {formatFunds(-cost, room.countryId)}{unaffordable ? ' (Không đủ tiền)' : ''}
                      </small>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Canteen / Inmate Trade / Black Market Modal */}
      {canteenOpen && (
        <div className="canteen-backdrop" role="dialog" aria-modal="true" aria-labelledby="mp-canteen-title">
          <div className="card canteen-modal">
            <div className="canteen-modal-bar">
              <div className="canteen-balance">
                Tiền lưu ký: <strong>{formatFunds(me.stats.funds, room.countryId)}</strong>
              </div>
              <button type="button" className="canteen-close" onClick={() => setCanteenOpen(false)}>Đóng</button>
            </div>
            <section className="action-panel">
              <header className="panel-head">
                <h2 id="mp-canteen-title">Chi tiêu chủ động</h2>
                <span className="panel-tag">{spentThisMonth ? 'Đã dùng tháng này' : 'Tối đa 1 lần/tháng'}</span>
              </header>
              <div className="canteen-tabs" role="tablist" aria-label="Nguồn chi tiêu trong trại">
                {visibleCategories.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={effectiveTab === cat}
                    className={`canteen-tab${effectiveTab === cat ? ' active' : ''}`}
                    onClick={() => setCanteenTab(cat)}
                  >
                    {purchaseCategoryLabels[cat]}
                  </button>
                ))}
              </div>
              <div className="canteen-grid" role="tabpanel">
                {availablePurchases.map(action => {
                  const item = purchases[action]
                  const reason = mpPurchaseDisabledReason(action)
                  const riskPct = Math.round(purchaseRiskChance(action, { countryId: room.countryId, stats: me.stats }) * 100)
                  return (
                    <button
                      key={action}
                      type="button"
                      className="canteen-btn"
                      disabled={Boolean(reason) || buying}
                      title={reason || item.riskNote || item.name}
                      onClick={() => void handleBuy(action)}
                    >
                      <div className="canteen-top">
                        <strong>{item.name}</strong>
                        <span className="cost-chip">{formatFunds(-item.cost, room.countryId)}</span>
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
            </section>
          </div>
        </div>
      )}
    </main>
  )
}
