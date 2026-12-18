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
  setMpSharedSpeed,
  setMpIntendedStance,
  stanceNames,
  statNames,
  type MpRoomStateResponse,
  type MpSpeed,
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

function formatMpLogText(text: string): string {
  return text.replace(/\b(HARD_LABOR|TRAIN_STUDY|SOCIALIZE|LAY_LOW)\b/g, code => stanceNames[code as Stance] ?? code)
}

function preserveSpeed(room: MpRoomStateResponse['room'], current: MpRoomStateResponse['room']) {
  return { ...room, sharedSpeed: current.sharedSpeed, sharedSpeedUpdatedBy: current.sharedSpeedUpdatedBy,
    sharedSpeedUpdatedAt: current.sharedSpeedUpdatedAt }
}

export function MPGameScreen({ initialState, token, onLeave, onTheme, onFont, largeFont, onSolo }: Props) {
  const [state, setState] = useState<MpRoomStateResponse>(initialState)
  const [selectedStance, setSelectedStance] = useState<Stance | null>(
    initialState.myPrivate.committedStance ?? initialState.myPrivate.intendedStance ?? null,
  )
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [pendingSpeed, setPendingSpeed] = useState<MpSpeed | null>(null)
  const [speedError, setSpeedError] = useState(false)
  const speedRevision = useRef(0)

  const room = state.room
  const me = state.myPrivate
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

  async function handleCommit() {
    if (!selectedStance || me.committedStance !== null || me.status !== 'in_prison' || submitting) return
    setSubmitting(true)
    setError('')
    try {
      const res = await commitMpStance(room.id, token, selectedStance)
      if (res.resolved && res.myPrivate) {
        setNotice(`Tháng ${res.myPrivate.currentMonth} đã hoàn tất.`)
        setSelectedStance(null)
      }
      const refreshed = await getMpRoom(room.id, token)
      setState(prev => ({ ...refreshed, room: preserveSpeed(refreshed.room, prev.room) }))
    } catch (err) {
      setError(err instanceof MultiplayerApiError ? err.message : 'Chốt tháng thất bại.')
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
            {home.name} · {crimeInfo?.name ?? room.crimeId} · Còn {me.sentenceRemaining ?? Math.max(0, room.sentenceTotal - me.currentMonth)} / {me.sentenceTotal ?? room.sentenceTotal} th
          </div>
          <div className="toolbar">
            <button type="button" onClick={onFont} aria-pressed={largeFont} aria-label="Tăng cỡ chữ">A+</button>
            <button type="button" aria-label="Đổi giao diện sáng hoặc tối" onClick={onTheme}>◐</button>
            <button type="button" onClick={handleExit}>Rời phòng</button>
          </div>
        </div>
      </header>

      {error && <div className="mp-banner" role="alert">{error}</div>}
      {notice && <div className="mp-note" role="status" style={{ padding: '0 1.5rem' }}>{notice}</div>}

      <div className="mp-game-grid">
        <section className="stack">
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
            <h2>Chọn chế độ sinh hoạt — Tháng {me.currentMonth + 1}</h2>
            {me.status !== 'in_prison' ? (
              <p>Trạng thái hiện tại: <strong>{me.status}</strong>. Đang chờ các thành viên còn lại hoàn tất.</p>
            ) : (
              <>
                <div className="mp-stance-list">
                  {STANCES.map(s => (
                    <button
                      key={s}
                      type="button"
                      className={selectedStance === s ? 'primary' : ''}
                      aria-pressed={selectedStance === s}
                      disabled={me.committedStance !== null || submitting}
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
                    disabled={!selectedStance || me.committedStance !== null || submitting}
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
                </div>
              </>
            )}
          </div>

          {me.recentLogs && me.recentLogs.length > 0 && (
            <div className="card">
              <h2>Nhật ký gần đây</h2>
              <ul className="mp-slots">
                {[...me.recentLogs].reverse().map((entry, idx) => {
                  const cleanText = formatMpLogText(entry.text)
                  const redundantTitle = entry.title.trim() === `Tháng ${entry.month}`
                  return (
                    <li key={`${entry.month}-${idx}`} className="mp-slot">
                      <span>
                        <strong>Tháng {entry.month}:</strong>{' '}
                        {redundantTitle ? cleanText : `${entry.title} — ${cleanText}`}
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
