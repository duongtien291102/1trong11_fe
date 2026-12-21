import { useEffect, useRef, useState } from 'react'
import {
  MultiplayerApiError,
  clearCurrentMpRoomId,
  clearPlayerToken,
  commitMpStance,
  country,
  crime,
  formatFunds,
  formatPlayerStanceLabel,
  formatTurnWait,
  getMpRoom,
  gameSession,
  getPresenceDisplay,
  getSharedStanceBonusDisplay,
  getSpeedLastUpdatedBy,
  getTurnReadiness,
  performMpOutsideAction,
  setMpSharedSpeed,
  setMpIntendedStance,
  stanceNames,
  statNames,
  readMpInterrogation,
  submitMpDilemmaChoice,
  transferMpResource,
  type MpOutsideAction,
  type MpRoomStateResponse,
  type MpSpeed,
  type MpTransferAction,
  type Stance,
} from '../../../entities/game-session'
import { QuickChat } from '../../../features/mp-quick-chat'
import { VoteKickPanel } from '../../../features/mp-vote-kick'
import { MPResults } from './MPResults'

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

function preserveSpeed(room: MpRoomStateResponse['room'], current: MpRoomStateResponse['room']) {
  return { ...room, sharedSpeed: current.sharedSpeed, sharedSpeedUpdatedBy: current.sharedSpeedUpdatedBy,
    sharedSpeedUpdatedAt: current.sharedSpeedUpdatedAt }
}

export function MPGameScreen({ initialState, token, onLeave, onTheme, onFont, largeFont, onSolo }: Props) {
  const [state, setState] = useState<MpRoomStateResponse>(initialState)
  const [selectedStance, setSelectedStance] = useState<Stance>(
    initialState.myPrivate.committedStance ?? initialState.myPrivate.intendedStance ?? 'LAY_LOW',
  )
  const [submitting, setSubmitting] = useState(false)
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
  const intakeKey = `mp_intake_entered_${room.id}_${me.id}`
  const [entered, setEntered] = useState(() => {
    try { return sessionStorage.getItem(intakeKey) === '1' } catch { return false }
  })
  const result = state.storyState?.interrogationResult
  const unreadResult = result?.read === false
  const atIntakeDoor = room.currentMonth === 0 && !!state.storyState?.activeDilemma && !state.storyState.activeDilemma.myChoice && !entered
  const home = country(room.countryId)
  const crimeInfo = crime(room.crimeId)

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

  // UI display timer for waiting elapsed time
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  // Recursive 3s polling while playing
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
            setSelectedStance('LAY_LOW')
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
    if (me.committedStance !== null || me.status !== 'in_prison' || submitting) return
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
    if (!retry && (unreadResult || retryTurn || me.committedStance || me.status !== 'in_prison' || state.storyState?.activeDilemma)) return
    setSubmitting(true)
    setError('')
    try {
      const res = await commitMpStance(room.id, token, turn.stance, turn.month)
      setRetryTurn(null)
      if (res.resolved && res.myPrivate) {
        setNotice(`Tháng ${res.myPrivate.currentMonth} đã hoàn tất.`)
        setSelectedStance('LAY_LOW')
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

  async function readResult() {
    setDilemmaBusy(true)
    setError('')
    try {
      await readMpInterrogation(room.id, token)
      const refreshed = await getMpRoom(room.id, token)
      setState(prev => ({ ...refreshed, room: preserveSpeed(refreshed.room, prev.room) }))
    } catch (err) {
      setError(err instanceof MultiplayerApiError ? err.message : 'Chưa lưu được xác nhận. Hãy thử lại.')
    } finally { setDilemmaBusy(false) }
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

  function handleExit() {
    clearPlayerToken(room.id)
    clearCurrentMpRoomId()
    onLeave()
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
            <button type="button" className="brand-home-btn" onClick={handleExit} title="Rời phòng về menu chính">
              <em>1</em> trong 11 triệu
            </button>
            {' '}· MP {room.roomCode}
          </h1>
          <div className="clock"><strong>{me.currentMonth}</strong> tháng</div>
          <div className="progress">
            {home.name} · {crimeInfo?.name ?? room.crimeId} · Còn {me.sentenceRemaining ?? Math.max(0, room.sentenceTotal - me.currentMonth)} / {me.sentenceTotal ?? room.sentenceTotal} th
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

          {atIntakeDoor && me.status === 'in_prison' && (
            <section className="card mp-dilemma-card">
              <h2>Trước cửa phòng hỏi cung</h2>
              <p>{crimeInfo?.name ?? room.crimeId} · Án ban đầu {room.sentenceTotal} tháng.</p>
              <p>Cả nhóm được gọi vào riêng. Bạn chưa biết những người còn lại sẽ khai gì.</p>
              <button type="button" className="primary" onClick={() => {
                setEntered(true)
                try { sessionStorage.setItem(intakeKey, '1') } catch { /* Keep the current screen available. */ }
              }}>Vào phòng hỏi cung</button>
            </section>
          )}
          {unreadResult && result && (
            <section className="card mp-dilemma-card">
              <h2>Kết quả hỏi cung của bạn</h2>
              <p>{result.text}</p>
              <p>Án còn lại: {result.before} → {result.after} tháng.</p>
              <button type="button" className="primary" disabled={dilemmaBusy} onClick={() => void readResult()}>
                {dilemmaBusy ? 'Đang xác nhận…' : 'Đã đọc · Chọn sinh hoạt'}
              </button>
            </section>
          )}
          {!atIntakeDoor && story?.activeDilemma && me.status === 'in_prison' && (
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

          <div className="card">
            <h2>5 Chỉ số của bạn ({me.name})</h2>
            <div className="intake-stats">
              {(['health', 'sanity', 'rehab', 'respect', 'funds'] as const).map(k => (
                <div key={k} className="intake-stat">
                  <span>{statNames[k]}</span>
                  <strong>{k === 'funds' ? formatFunds(me.stats.funds, room.countryId) : me.stats[k]}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2>
              {me.status === 'in_prison'
                ? `Chọn chế độ sinh hoạt — Tháng ${me.currentMonth + 1}`
                : me.status === 'released' || me.status === 'escaped'
                  ? `Bảng Chân rết ngoài đời (${me.status === 'escaped' ? 'Đang đào tẩu' : 'Đã mãn hạn'})`
                  : 'Trạng thái nhân vật'}
            </h2>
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
                <div className="mp-stance-list">
                  {STANCES.map(s => (
                    <button
                      key={s}
                      type="button"
                      className={selectedStance === s ? 'primary' : ''}
                      aria-pressed={selectedStance === s}
                      disabled={me.committedStance !== null || submitting || unreadResult || Boolean(story?.activeDilemma)}
                      onClick={() => void handlePickStance(s)}
                    >
                      {stanceNames[s]}
                    </button>
                  ))}
                </div>
                <div className="mp-actions" style={{ marginTop: '.9rem' }}>
                  <button
                    type="button"
                    className="primary"
                    disabled={Boolean(retryTurn) || me.committedStance !== null || submitting || unreadResult || Boolean(story?.activeDilemma)}
                    onClick={() => void handleCommit()}
                  >
                    {story?.activeDilemma
                      ? (story.activeDilemma.myChoice ? 'Đang chờ các phiếu còn lại' : 'Chọn phương án cho biến cố trước')
                      : me.committedStance !== null
                        ? `Đã chốt (${stanceNames[me.committedStance]}) · Đang chờ...`
                        : submitting
                          ? 'Đang chốt...'
                          : 'Chốt tháng'}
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

          {me.recentLogs && me.recentLogs.length > 0 && (
            <div className="card">
              <h2>Nhật ký gần đây</h2>
              <ul className="mp-slots">
                {[...me.recentLogs].reverse().map((entry, idx) => {
                  const isCause = entry.title === 'Hệ quả nhân quả' || entry.text.startsWith('Hệ quả từ ')
                  return (
                    <li key={`${entry.month}-${idx}`} className={isCause ? 'mp-slot mp-slot-cause' : 'mp-slot'}>
                      <span>
                        <strong>Tháng {entry.month}:</strong>{' '}
                        {isCause ? <em className="journal-cause">{entry.title}</em> : `${entry.title} — `}
                        {entry.text}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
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
                    <button key={speed} type="button" className={active ? 'primary' : ''}
                      aria-pressed={active} aria-disabled={pendingSpeed !== null}
                      onClick={() => void handleSpeed(speed)}>{speed}x</button>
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
    </main>
  )
}
