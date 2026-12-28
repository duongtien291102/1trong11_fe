import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  MultiplayerApiError,
  clearCurrentMpRoomId,
  clearPlayerToken,
  country,
  createMpRoom,
  crime,
  getMpRoom,
  getPresenceDisplay,
  joinMpRoom,
  updateMpLobby,
  recoverMpLobbySession,
  saveCurrentMpRoomId,
  savePlayerToken,
  startLobbyPoller,
  type MpRoomStateResponse,
  type MpRoomView,
  type PublicPlayerView,
} from '../../../entities/game-session'
import { PrivacyModal, recordMpConsent } from './PrivacyModal'

interface Props {
  initialRoomCode?: string
  onBack: () => void
  onEnterGame: (state: MpRoomStateResponse, token: string) => void
  onTheme: () => void
  onFont: () => void
  largeFont: boolean
}

type LobbyPhase = 'initial' | 'in_lobby'

function validateName(raw: string): string | null {
  const trimmed = raw.trim()
  if (trimmed.length < 1 || trimmed.length > 50) {
    return 'Tên người chơi phải từ 1 đến 50 ký tự.'
  }
  return null
}

function validateRoomCode(raw: string): string | null {
  const trimmed = raw.trim()
  if (!/^[a-zA-Z0-9-]{6,36}$/.test(trimmed)) {
    return 'Mã phòng không hợp lệ (6–10 ký tự chữ/số).'
  }
  return null
}

export function MultiplayerLobby({ initialRoomCode = '', onBack, onEnterGame, onTheme, onFont, largeFont }: Props) {
  const [phase, setPhase] = useState<LobbyPhase>('initial')
  const [hostName, setHostName] = useState('')
  const [joinCode, setJoinCode] = useState(initialRoomCode)
  const [joinName, setJoinName] = useState('')
  const [createConsent, setCreateConsent] = useState(false)
  const [joinConsent, setJoinConsent] = useState(false)
  const [showPrivacy, setShowPrivacy] = useState(false)

  const [createError, setCreateError] = useState('')
  const [joinError, setJoinError] = useState('')
  const [globalError, setGlobalError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [recovering, setRecovering] = useState(false)

  const [roomState, setRoomState] = useState<{
    room: MpRoomView
    players: PublicPlayerView[]
    myId: string
    token: string
  } | null>(null)
  const [pollStatus, setPollStatus] = useState<'ok' | 'reconnecting'>('ok')
  const [copiedNote, setCopiedNote] = useState('')

  const clearSession = useCallback((roomId?: string) => {
    if (roomId) clearPlayerToken(roomId)
    clearCurrentMpRoomId()
    setRoomState(null)
    setPhase('initial')
  }, [])

  // Refresh recovery from localStorage
  useEffect(() => {
    let cancelled = false
    setRecovering(true)
    recoverMpLobbySession()
      .then(result => {
        if (cancelled) return
        if (result.kind === 'recovered') {
          if (result.state.room.status !== 'lobby') {
            onEnterGame(result.state, result.token)
            return
          }
          setRoomState({
            room: result.state.room,
            players: result.state.players,
            myId: result.state.myPrivate.id,
            token: result.token,
          })
          setPhase('in_lobby')
        } else if (result.kind === 'cleared') {
          setGlobalError(result.message)
        }
      })
      .finally(() => {
        if (!cancelled) setRecovering(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Polling 3s with recursive setTimeout while in_lobby
  useEffect(() => {
    if (phase !== 'in_lobby' || !roomState || submitting) return
    const currentRoomId = roomState.room.id
    const currentToken = roomState.token
    const currentMyId = roomState.myId

    return startLobbyPoller(currentRoomId, currentToken, {
      onState: res => {
        setRoomState({
          room: res.room,
          players: res.players,
          myId: currentMyId,
          token: currentToken,
        })
      },
      onPlaying: res => {
        onEnterGame(res, currentToken)
      },
      onUnauthorized: message => {
        setRoomState(null)
        setPhase('initial')
        setGlobalError(message)
      },
      onRoomDeleted: message => {
        setRoomState(null)
        setPhase('initial')
        setGlobalError(message)
        onBack()
      },
      onReconnecting: isReconnecting => {
        setPollStatus(isReconnecting ? 'reconnecting' : 'ok')
      },
    })
  }, [phase, roomState?.room.id, roomState?.token, roomState?.myId, onBack, submitting])

  async function lobbyAction(action: 'start' | 'leave' | 'kick', target?: string) {
    if (!roomState || submitting) return
    const { room, token } = roomState
    setSubmitting(true)
    setGlobalError('')
    try {
      await updateMpLobby(room.id, token, action, target)
      if (action === 'leave') {
        clearSession(room.id)
        return
      }
      const next = await getMpRoom(room.id, token)
      if (next.room.status !== 'lobby') onEnterGame(next, token)
      else setRoomState({ room: next.room, players: next.players, token, myId: next.myPrivate.id })
    } catch (err) {
      setGlobalError(err instanceof MultiplayerApiError ? err.message : 'Không cập nhật được phòng. Hãy thử lại.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setCreateError('')
    setGlobalError('')
    const nameErr = validateName(hostName)
    if (nameErr) {
      setCreateError(nameErr)
      return
    }
    if (!createConsent) {
      setCreateError('Vui lòng đồng ý với chính sách sử dụng tên hiển thị trước khi tạo phòng.')
      return
    }

    setSubmitting(true)
    try {
      const created = await createMpRoom({ hostName: hostName.trim() })
      recordMpConsent('create_room')
      savePlayerToken(created.room.id, created.me.playerToken)
      saveCurrentMpRoomId(created.room.id)
      const state = await getMpRoom(created.room.id, created.me.playerToken)
      if (state.room.status === 'playing') {
        onEnterGame(state, created.me.playerToken)
        return
      }
      setRoomState({
        room: state.room,
        players: state.players,
        myId: created.me.id,
        token: created.me.playerToken,
      })
      setPhase('in_lobby')
    } catch (err) {
      if (err instanceof MultiplayerApiError && err.status === 400) {
        setCreateError(err.message)
      } else {
        setGlobalError('Không tạo được phòng. Thử lại.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleJoin(event: FormEvent) {
    event.preventDefault()
    setJoinError('')
    setGlobalError('')
    const codeErr = validateRoomCode(joinCode)
    if (codeErr) {
      setJoinError(codeErr)
      return
    }
    const nameErr = validateName(joinName)
    if (nameErr) {
      setJoinError(nameErr)
      return
    }
    if (!joinConsent) {
      setJoinError('Vui lòng đồng ý với chính sách sử dụng tên hiển thị trước khi vào phòng.')
      return
    }

    setSubmitting(true)
    try {
      const joined = await joinMpRoom(joinCode.trim(), { playerName: joinName.trim() })
      recordMpConsent('join_room')
      savePlayerToken(joined.room.id, joined.me.playerToken)
      saveCurrentMpRoomId(joined.room.id)
      const state = await getMpRoom(joined.room.id, joined.me.playerToken)
      if (state.room.status === 'playing') {
        onEnterGame(state, joined.me.playerToken)
        return
      }
      setRoomState({
        room: state.room,
        players: state.players,
        myId: joined.me.id,
        token: joined.me.playerToken,
      })
      setPhase('in_lobby')
    } catch (err) {
      if (err instanceof MultiplayerApiError) {
        if (err.status === 404) setJoinError('Mã phòng không tồn tại.')
        else if (err.status === 409) setJoinError('Phòng đã đầy hoặc đã bắt đầu.')
        else setJoinError(err.message)
      } else {
        setGlobalError('Không thể kết nối máy chủ. Thử lại.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedNote(`Đã sao chép ${label}.`)
      window.setTimeout(() => setCopiedNote(''), 2500)
    } catch {
      setCopiedNote(`Mã: ${text}`)
    }
  }

  const room = roomState?.room
  const roomCountry = room ? country(room.countryId) : null
  const roomCrime = room ? crime(room.crimeId) : null
  const shareUrl =
    room && typeof window !== 'undefined' ? `${window.location.origin}/?mp=${encodeURIComponent(room.roomCode)}` : ''

  return (
    <main className="mp-lobby">
      <nav className="entry-nav" aria-label="Điều hướng">
        {!roomState && <button type="button" onClick={onBack}>← Quay lại</button>}
        <div className="language">
          <button type="button" onClick={onFont} aria-pressed={largeFont} aria-label="Tăng cỡ chữ">A+</button>
          <button type="button" onClick={onTheme} aria-label="Đổi giao diện sáng hoặc tối">◐</button>
          <span lang="vi">Chơi nhiều người · v2.5-mp-alpha</span>
        </div>
      </nav>

      {globalError && (
        <div className="mp-banner" role="alert">
          {globalError}
        </div>
      )}

      {recovering && (
        <section className="card mp-card">
          <p>Đang khôi phục phiên phòng chơi...</p>
        </section>
      )}

      {!recovering && phase === 'initial' && (
        <div className="mp-grid">
          <section className="card mp-card">
            <span className="intake-kicker">ĐỒNG PHẠM CÙNG VỤ ÁN · 2–3 NGƯỜI (18+)</span>
            <h2>Lập hồ sơ vụ án mới</h2>
            <p>Cả nhóm bị bắt trong cùng một phi vụ và tống vào chung phân khu. Đủ mặt sẽ bước vào Phòng hỏi cung biệt lập Tháng 0.</p>
            <form onSubmit={handleCreate} className="mp-form">
              <label>
                <span>Tên của bạn</span>
                <input
                  type="text"
                  maxLength={50}
                  value={hostName}
                  onChange={e => setHostName(e.target.value)}
                  placeholder="Ví dụ: Minh"
                  disabled={submitting}
                />
              </label>
              <label className="mp-consent">
                <input
                  type="checkbox"
                  checked={createConsent}
                  onChange={e => setCreateConsent(e.target.checked)}
                  disabled={submitting}
                />
                <span>
                  Tôi đồng ý để hệ thống dùng <strong>tên hiển thị</strong> này chỉ nhằm định danh trong phòng chơi theo{' '}
                  <button type="button" className="link-inline-btn" onClick={() => setShowPrivacy(true)}>
                    Chính sách bảo mật
                  </button>
                  .
                </span>
              </label>
              {createError && <p className="mp-error" role="alert">{createError}</p>}
              <button type="submit" className="primary" disabled={submitting || !createConsent}>
                {submitting ? 'Đang tạo...' : 'Tạo phòng'}
              </button>
            </form>
          </section>

          <section className="card mp-card">
            <span className="intake-kicker">NHẬP BUỒNG THEO MÃ CÁO TRẠNG</span>
            <h2>Vào vụ án có sẵn</h2>
            <p>Nhập mã phòng 6 ký tự từ đồng phạm của bạn để cùng bước lên xe bít bùng.</p>
            <form onSubmit={handleJoin} className="mp-form">
              <label>
                <span>Mã phòng</span>
                <input
                  type="text"
                  maxLength={36}
                  value={joinCode}
                  onChange={e => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Ví dụ: SMKAC4Q8"
                  disabled={submitting}
                />
              </label>
              <label>
                <span>Tên của bạn</span>
                <input
                  type="text"
                  maxLength={50}
                  value={joinName}
                  onChange={e => setJoinName(e.target.value)}
                  placeholder="Ví dụ: Lan"
                  disabled={submitting}
                />
              </label>
              <label className="mp-consent">
                <input
                  type="checkbox"
                  checked={joinConsent}
                  onChange={e => setJoinConsent(e.target.checked)}
                  disabled={submitting}
                />
                <span>
                  Tôi đồng ý để hệ thống dùng <strong>tên hiển thị</strong> này chỉ nhằm định danh trong phòng chơi theo{' '}
                  <button type="button" className="link-inline-btn" onClick={() => setShowPrivacy(true)}>
                    Chính sách bảo mật
                  </button>
                  .
                </span>
              </label>
              {joinError && <p className="mp-error" role="alert">{joinError}</p>}
              <button type="submit" disabled={submitting || !joinConsent}>
                {submitting ? 'Đang vào...' : 'Vào phòng'}
              </button>
            </form>
          </section>
        </div>
      )}

      {!recovering && phase === 'in_lobby' && room && roomState && (
        <section className="card mp-card mp-room-card">
          <div className="mp-room-head">
            <div>
              <span className="intake-kicker">SẢNH CHỜ · TỰ BẮT ĐẦU KHI ĐỦ 3 NGƯỜI</span>
              <h2>Phòng: <code>{room.roomCode}</code></h2>
            </div>
            <div className="mp-share-row">
              <button type="button" onClick={() => void copyText(room.roomCode, 'mã phòng')}>Copy mã phòng</button>
              <button type="button" onClick={() => void copyText(shareUrl, 'link mời')}>Copy link mời</button>
            </div>
          </div>
          {copiedNote && <p className="mp-note" role="status">{copiedNote}</p>}
          {pollStatus === 'reconnecting' && <p className="mp-error" role="status">Đang kết nối lại...</p>}

          <div className="mp-room-meta">
            <div><strong>Bối cảnh cáo trạng:</strong> Đồng phạm bị bắt chung một chuyên án — giam cùng buồng</div>
            <div><strong>Quốc gia thụ án:</strong> {roomCountry?.name ?? room.countryId} ({roomCountry?.gameplayTuning.difficulty ?? ''})</div>
            <div><strong>Tội danh chung:</strong> {roomCrime?.name ?? room.crimeId}</div>
            <div><strong>Khung án ban đầu:</strong> {room.sentenceTotal} tháng (có thể biến động sau vòng Thẩm vấn mật Tháng 0!)</div>
            <div>
              <strong>Chỉ số gốc:</strong> SK {room.initialStats.health} · TT {room.initialStats.sanity} · CT {room.initialStats.rehab} · UT {room.initialStats.respect} · Funds {room.initialStats.funds}
            </div>
          </div>

          <h3>Thành viên ({roomState.players.length}/{room.maxPlayers})</h3>
          <ul className="mp-slots">
            {Array.from({ length: room.maxPlayers }).map((_, idx) => {
              const player = roomState.players[idx]
              if (!player) {
                return (
                  <li key={`empty-${idx}`} className="mp-slot empty">
                    <span>Đang chờ người chơi thứ {idx + 1}...</span>
                  </li>
                )
              }
              const isMe = player.id === roomState.myId
              const isHost = player.id === room.hostPlayerId
              const presence = getPresenceDisplay(player, roomState.myId)
              return (
                <li key={player.id} className="mp-slot filled">
                  <div className="mp-slot-main">
                    <div className="mp-slot-name">
                      <strong>{player.name}</strong>
                      {presence.isSelf && <span className="mp-badge-self">Bạn</span>}
                    </div>
                    {presence.showDot && presence.dotColor && (
                      <div className="mp-presence">
                        <span
                          className="mp-dot"
                          style={{ backgroundColor: presence.dotColor }}
                          aria-hidden="true"
                        />
                        <span>{presence.label}</span>
                      </div>
                    )}
                  </div>
                  <span>{isHost ? 'Chủ phòng' : 'Thành viên'}</span>
                  {!isMe && room.hostPlayerId === roomState.myId && (
                    <button type="button" disabled={submitting} aria-label={`Mời ${player.name} ra khỏi phòng`}
                      onClick={() => void lobbyAction('kick', player.id)}>Mời ra</button>
                  )}
                </li>
              )
            })}
          </ul>

          <div className="mp-actions">
            {roomState.myId === room.hostPlayerId && roomState.players.length === 2 && (
              <button type="button" className="primary" disabled={submitting} onClick={() => void lobbyAction('start')}>
                Bắt đầu với 2 người
              </button>
            )}
            <button type="button" disabled={submitting} onClick={() => void lobbyAction('leave')}>
              {roomState.myId === room.hostPlayerId ? 'Đóng phòng và rời' : 'Rời phòng'}
            </button>
          </div>
        </section>
      )}

      <PrivacyModal open={showPrivacy} onClose={() => setShowPrivacy(false)} />
    </main>
  )
}
