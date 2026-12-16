import { useStore } from 'zustand'
import { gameSession, speeds } from '../../../entities/game-session'
import './playback.css'

export function SpeedPicker() {
  const speed = useStore(gameSession, s => s.speed)
  return <fieldset className="speed">
    <legend className="sr-only">Tốc độ mô phỏng</legend>
    {speeds.map(value => <label key={value}>
      <input type="radio" name="speed" checked={value === speed}
        onChange={() => gameSession.getState().setSpeed(value)} />
      <span>{value}×</span>
    </label>)}
  </fieldset>
}

export function PlaybackControls() {
  const running = useStore(gameSession, s => s.status === 'running')
  const speed = useStore(gameSession, s => s.speed)
  const run = useStore(gameSession, s => s.run)
  const blocked = !run || Boolean(run.pending) || Boolean(run.ending)
  return <>
    <button
      type="button"
      disabled={!running && blocked}
      onClick={running ? gameSession.getState().pause : gameSession.getState().play}
    >
      <span aria-hidden="true">{running ? 'Ⅱ' : '▷'}</span> {running ? 'Tạm dừng' : 'Tiếp tục'}
    </button>
    <SpeedPicker />
    {speed === 16 && <span className="fast-badge" aria-label="Đang tua nhanh 16 lần">⏩ 16x</span>}
    {run?.pauseReason && <span className="pause-note" role="status" aria-live="polite">{run.pauseReason}</span>}
  </>
}
