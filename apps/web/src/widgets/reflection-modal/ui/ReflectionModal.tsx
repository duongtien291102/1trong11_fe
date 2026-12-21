import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useStore } from 'zustand'
import { country, gameSession, type ReflectionMilestone } from '../../../entities/game-session'
import './reflection-modal.css'

const MAX_LEN = 200

export function ReflectionModal() {
  const run = useStore(gameSession, s => s.run)
  const [text, setText] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const milestone = run?.pendingReflection ?? null

  useEffect(() => {
    if (milestone) {
      setText('')
      inputRef.current?.focus()
    }
  }, [milestone])

  if (!run || run.ending || run.pending || !milestone) return null

  const p = run.player
  const home = country(p.countryId)
  const yearsText = (p.served / 12).toLocaleString('vi-VN', { maximumFractionDigits: 1 })

  const copy: Record<ReflectionMilestone, { kicker: string; title: string; prompt: string; submit: string }> = {
    INTAKE: {
      kicker: 'NHẬP TRẠI · CẢM NHẬN ĐẦU TIÊN',
      title: 'Cửa sắt khép lại sau lưng',
      prompt: `Bạn vừa bước vào trại giam tại ${home.name}. Cảm nhận đầu tiên và mục tiêu của bạn trong chặng đường sắp tới là gì?`,
      submit: 'Lưu & bắt đầu',
    },
    MONTH_3: {
      kicker: 'THÁNG 3 · HẾT 3 CHẶNG CHÀO BUỒNG',
      title: '3 tháng đầu đã qua',
      prompt: run.openingChoice
        ? `Tháng ${run.openingChoice.month}, bạn đã chọn “${run.openingChoice.choice}”. Sau ba tháng, bạn có còn chọn như vậy không?`
        : '3 tháng đầu đã qua — bạn thấy cuộc sống trong trại như nào?',
      submit: 'Lưu & tiếp tục',
    },
    RELEASE: {
      kicker: 'MÃN HẠN · BƯỚC RA TỰ DO',
      title: 'Ngày rời khỏi cánh cổng trại',
      prompt: `Sau ${yearsText} năm sau song sắt, điều đầu tiên bạn muốn làm khi bước ra ngoài là gì?`,
      submit: 'Lưu & tiếp tục',
    },
  }

  const content = copy[milestone]

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    gameSession.getState().submitReflection(text)
  }

  function handleSkip() {
    gameSession.getState().submitReflection('')
  }

  function handleKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key === 'Escape') {
      e.preventDefault()
      handleSkip()
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onKeyDown={handleKeyDown}>
      <section
        className="card reflection-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reflection-modal-title"
        aria-describedby="reflection-modal-prompt"
      >
        <header className="reflection-head">
          <span className="reflection-kicker">{content.kicker}</span>
          <h2 id="reflection-modal-title">{content.title}</h2>
        </header>
        <p id="reflection-modal-prompt" className="reflection-prompt">{content.prompt}</p>
        <form onSubmit={handleSubmit} className="reflection-form">
          <label className="sr-only" htmlFor="reflection-input">Cảm nghĩ của bạn</label>
          <textarea
            id="reflection-input"
            ref={inputRef}
            rows={3}
            maxLength={MAX_LEN}
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Viết ngắn gọn 1–2 câu suy nghĩ của bạn (không bắt buộc)..."
          />
          <div className="reflection-foot">
            <span className="reflection-count">{text.length}/{MAX_LEN}</span>
            <div className="reflection-actions">
              <button type="button" onClick={handleSkip}>Bỏ qua</button>
              <button type="submit" className="primary">{content.submit}</button>
            </div>
          </div>
        </form>
      </section>
    </div>
  )
}
