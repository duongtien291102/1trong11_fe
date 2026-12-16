import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { gameSession } from '../../../entities/game-session'
import { useSessionClock } from '../../../features/session-playback'
import { EntryScreen } from './EntryScreen'
import { SessionScreen } from './SessionScreen'
import './game.css'

export function GamePage() {
  useSessionClock()
  const run = useStore(gameSession, s => s.run)
  const [screen, setScreen] = useState<'entry' | 'session'>(() => (gameSession.getState().run ? 'session' : 'entry'))
  const [dark, setDark] = useState(true)
  const [largeFont, setLargeFont] = useState(false)
  const toggleTheme = () => setDark(value => !value)
  const toggleFont = () => setLargeFont(value => !value)

  useEffect(() => {
    if (!run && screen === 'session') setScreen('entry')
  }, [run, screen])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  function enter() {
    setScreen('session')
  }
  function overview() {
    gameSession.getState().pause()
    setScreen('entry')
  }

  return (
    <div className="game-shell" data-theme={dark ? 'dark' : 'light'} data-font={largeFont ? 'large' : 'normal'}>
      {screen === 'entry' || !run ? (
        <EntryScreen onEnter={enter} onTheme={toggleTheme} onFont={toggleFont} largeFont={largeFont} />
      ) : (
        <SessionScreen onOverview={overview} onTheme={toggleTheme} onFont={toggleFont} largeFont={largeFont} />
      )}
    </div>
  )
}
