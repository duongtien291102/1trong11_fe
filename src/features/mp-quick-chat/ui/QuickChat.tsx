import { useState } from 'react'
import {
  sendMpQuickChat,
  type MpRoomStateResponse,
  type QuickChatCode,
} from '../../../entities/game-session'

const phrases = {
  COME_HARD_LABOR: 'Cùng lao động nhé?',
  I_PICK_TRAIN_STUDY: 'Tôi chọn tập luyện và đọc sách',
  I_PICK_SOCIALIZE: 'Tôi chọn giao du',
  I_PICK_LAY_LOW: 'Tôi chọn nằm im',
  I_AM_AFK: 'Tôi tạm vắng',
  WAIT_FOR_ME: 'Chờ tôi',
  KEEP_SILENT: 'Ngậm miệng giữ luật, đừng đứa nào khai!',
  WATCH_SNITCH: 'Trong buồng có mùi chim mồi phản bội...',
  NEED_FUNDS_HELP: 'Đang nguy kịch máu/tiền, cứu tao tháng này!',
  COVER_SHAKEDOWN: 'Có biến khám buồng, bọc lót cho nhau!',
  PLAN_BREAKOUT: 'Đêm nay mở nắp cống — đi chung hay ở lại?',
  PAY_DEBT_NOW: 'Nợ máu tới hạn rồi, sòng phẳng đi!',
} satisfies Record<QuickChatCode, string>

const buttons = Object.entries(phrases) as [QuickChatCode, string][]
const clock = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' })

export function QuickChat({ state, token }: { state: MpRoomStateResponse; token: string }) {
  const [sending, setSending] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [failed, setFailed] = useState(false)
  const canSend = state.myPrivate.status === 'in_prison'

  async function send(code: QuickChatCode) {
    if (sending || !canSend) return
    setSending(true)
    setFailed(false)
    setFeedback('Đang gửi…')
    try {
      await sendMpQuickChat(state.room.id, token, code)
      setFeedback(`Đã gửi “${phrases[code]}”.`)
    } catch (err) {
      setFailed(true)
      setFeedback(err instanceof Error && err.message ? err.message : 'Gửi tin không thành công. Chọn lại câu để thử lại.')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="card mp-card" aria-labelledby="mp-chat-title">
      <h2 id="mp-chat-title">Ám hiệu &amp; Chat nhanh buồng giam</h2>
      {canSend && <div className="mp-actions mp-chat-buttons" aria-label="Chọn câu để gửi" role="group">
        {buttons.map(([code, label]) => (
          <button key={code} type="button" aria-disabled={sending} onClick={() => void send(code)}>{label}</button>
        ))}
      </div>}
      {feedback && <p className="mp-note" role={failed ? 'alert' : 'status'}>{feedback}</p>}
      {state.recentChats.length === 0 ? <p className="mp-note">Chưa có tin nhắn trong phòng.</p> : (
        <ol className="mp-chat-history" aria-label="Tin nhắn gần đây, mới nhất trước">
          {[...state.recentChats].reverse().map(message => {
            const sender = message.playerId === state.myPrivate.id ? 'Bạn'
              : state.players.find(p => p.id === message.playerId)?.name ?? 'Thành viên'
            const timestamp = Date.parse(message.createdAt)
            return <li key={message.id}>
              <strong>{sender}</strong>
              {Number.isFinite(timestamp) && <time dateTime={message.createdAt}>{clock.format(timestamp)}</time>}
              <div>{phrases[message.presetCode] ?? message.text}</div>
            </li>
          })}
        </ol>
      )}
    </section>
  )
}
