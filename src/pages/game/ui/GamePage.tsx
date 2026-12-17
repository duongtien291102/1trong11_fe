import { useCallback, useEffect, useState } from 'react'
import { useStore } from 'zustand'
import {
  fetchCatalog,
  gameSession,
  getClientSaveId,
  hydrateCatalog,
  loadCurrentMpRoomId,
  pushRemoteSave,
  type MpRoomStateResponse,
} from '../../../entities/game-session'
import { useSessionClock } from '../../../features/session-playback'
import { EntryScreen } from './EntryScreen'
import { MPGameScreen } from './MPGameScreen'
import { MultiplayerLobby } from './MultiplayerLobby'
import { SessionScreen } from './SessionScreen'
import './game.css'

function readMpInviteFromUrl(): string {
  if (typeof window === 'undefined') return ''
  return new URLSearchParams(window.location.search).get('mp')?.trim() ?? ''
}

export function GamePage() {
  useSessionClock()
  const run = useStore(gameSession, s => s.run)
  const [inviteCode] = useState<string>(() => readMpInviteFromUrl())
  const [mpSession, setMpSession] = useState<{ state: MpRoomStateResponse; token: string } | null>(null)
  const [screen, setScreen] = useState<'entry' | 'session' | 'mp-lobby' | 'mp-game'>(() => {
    if (readMpInviteFromUrl() || loadCurrentMpRoomId()) return 'mp-lobby'
    return gameSession.getState().run ? 'session' : 'entry'
  })
  const [dark, setDark] = useState(true)
  const [largeFont, setLargeFont] = useState(false)
  const [apiState, setApiState] = useState<'loading' | 'ready' | 'offline'>('loading')
  const toggleTheme = () => setDark(value => !value)
  const toggleFont = () => setLargeFont(value => !value)

  const syncCatalog = useCallback((signal?: AbortSignal) => {
    setApiState('loading')
    fetchCatalog(signal)
      .then(catalog => {
        hydrateCatalog(catalog)
        setApiState('ready')
      })
      .catch(err => {
        if ((err as { name?: string })?.name === 'AbortError') return
        setApiState('offline')
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    syncCatalog(controller.signal)
    return () => controller.abort()
  }, [syncCatalog])

  useEffect(() => {
    const clientId = getClientSaveId()
    let timer: number | undefined
    const unsubscribe = gameSession.subscribe((next, prev) => {
      if (!next.run || next.run === prev.run) return
      window.clearTimeout(timer)
      const payload = next.run
      timer = window.setTimeout(() => {
        void pushRemoteSave(clientId, payload)
      }, 1500)
    })
    return () => {
      window.clearTimeout(timer)
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    window.history.replaceState({ screen }, '')
    function onPopState(event: PopStateEvent) {
      const target = (event.state as { screen?: string } | null)?.screen === 'session' ? 'session' : 'entry'
      if (target === 'session' && !gameSession.getState().run) {
        setScreen('entry')
        return
      }
      if (target === 'entry') gameSession.getState().pause()
      setScreen(target)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (!run && screen === 'session') setScreen('entry')
  }, [run, screen])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  function navigateScreen(next: 'entry' | 'session') {
    if (next !== screen) {
      window.history.pushState({ screen: next }, '')
      setScreen(next)
    }
  }
  function enter() {
    navigateScreen('session')
  }
  function restartToMenu() {
    gameSession.getState().pause()
    navigateScreen('entry')
  }

  return (
    <div className="game-shell" data-theme={dark ? 'dark' : 'light'} data-font={largeFont ? 'large' : 'normal'}>
      {apiState === 'offline' && (
        <div className="api-banner" role="status">
          <span>Không kết nối được máy chủ dữ liệu (BE). Đang dùng bộ dữ liệu dự phòng cục bộ.</span>
          <button type="button" onClick={() => syncCatalog()}>Thử lại</button>
        </div>
      )}
      {screen === 'mp-game' && mpSession ? (
        <MPGameScreen
          initialState={mpSession.state}
          onSolo={() => { setMpSession(null); setScreen('session') }}
          token={mpSession.token}
          onLeave={() => {
            setMpSession(null)
            setScreen('entry')
          }}
          onTheme={toggleTheme}
          onFont={toggleFont}
          largeFont={largeFont}
        />
      ) : screen === 'mp-lobby' ? (
        <MultiplayerLobby
          initialRoomCode={inviteCode}
          onBack={() => setScreen('entry')}
          onEnterGame={(state, token) => {
            setMpSession({ state, token })
            setScreen('mp-game')
          }}
          onTheme={toggleTheme}
          onFont={toggleFont}
          largeFont={largeFont}
        />
      ) : screen === 'entry' || !run ? (
        <EntryScreen
          onEnter={enter}
          onMultiplayer={() => setScreen('mp-lobby')}
          onTheme={toggleTheme}
          onFont={toggleFont}
          largeFont={largeFont}
        />
      ) : (
        <SessionScreen onRestart={restartToMenu} onTheme={toggleTheme} onFont={toggleFont} largeFont={largeFont} />
      )}
    </div>
  )
}
