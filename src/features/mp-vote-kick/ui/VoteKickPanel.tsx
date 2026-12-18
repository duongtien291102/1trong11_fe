import { useState } from 'react'
import { MultiplayerApiError, voteKickMpPlayer, type MpRoomStateResponse } from '../../../entities/game-session'

type Tally = NonNullable<MpRoomStateResponse['kickVotes']>[number]

function VoteRow({ roomId, token, name, tally, canVote }: {
  roomId: string
  token: string
  name: string
  tally: Tally
  canVote: boolean
}) {
  const [receipt, setReceipt] = useState<Tally | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const current = receipt && !tally.hasVoted ? receipt : tally

  async function vote() {
    if (pending || current.hasVoted || current.passed || !canVote) return
    setPending(true)
    setError('')
    try {
      const result = await voteKickMpPlayer(roomId, token, tally.targetPlayerId)
      setReceipt({ ...result, hasVoted: true })
    } catch (err) {
      setError(err instanceof MultiplayerApiError ? err.message : 'Gửi phiếu thất bại. Hãy thử lại.')
    } finally {
      setPending(false)
    }
  }

  return <div className="mp-vote-row">
    <span role="status">
      <strong>{name}</strong> · {current.votes}/{current.needed} phiếu
      {current.passed ? ' · Đã đủ phiếu' : current.hasVoted ? ' · Bạn đã bỏ phiếu' : ''}
    </span>
    {canVote && !current.hasVoted && !current.passed && (
      <button type="button" aria-disabled={pending} onClick={() => void vote()}>
        {pending ? 'Đang gửi phiếu…' : `Bỏ phiếu kick ${name}`}
      </button>
    )}
    {error && !current.hasVoted && !current.passed && <span role="alert">{error}</span>}
  </div>
}

export function VoteKickPanel({ state, token }: { state: MpRoomStateResponse; token: string }) {
  const activeCount = state.players.filter(p => p.status === 'in_prison').length
  return <>{state.players.map(player => {
    const tally = state.kickVotes?.find(v => v.targetPlayerId === player.id)
    if (!tally) return null
    const twoPlayerGuard = activeCount > 2 || player.presenceStatus === 'offline'
    const canVote = twoPlayerGuard && state.myPrivate.status === 'in_prison' && player.status === 'in_prison'
      && player.id !== state.myPrivate.id && player.committedStance === null
    if (!canVote && tally.votes === 0) return null
    return <VoteRow key={player.id} roomId={state.room.id} token={token} name={player.name}
      tally={tally} canVote={canVote} />
  })}</>
}
