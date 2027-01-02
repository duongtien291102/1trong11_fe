import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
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
import { EntryScreen, UI_MODE_KEY } from './EntryScreen'
import { InstructionModal } from './InstructionModal'
import { MPGameScreen } from './MPGameScreen'
import { MultiplayerLobby } from './MultiplayerLobby'
import { SessionScreen } from './SessionScreen'
import './game.css'

const LazyPixelWorldScreen = lazy(() =>
  import('./PixelWorldPage').then(mod => ({ default: mod.PixelWorldPage })),
)

function readSavedUiMode(): 'classic' | 'pixel2d' {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(UI_MODE_KEY) === 'pixel2d'
      ? 'pixel2d'
      : 'classic'
  } catch {
    return 'classic'
  }
}

function readMpInviteFromUrl(): string {
  if (typeof window === 'undefined') return ''
  return new URLSearchParams(window.location.search).get('mp')?.trim() ?? ''
}

export function GamePage() {
  useSessionClock()
  const run = useStore(gameSession, s => s.run)
  const [inviteCode] = useState<string>(() => readMpInviteFromUrl())
  const [mpSession, setMpSession] = useState<{ state: MpRoomStateResponse; token: string } | null>(null)
  const [screen, setScreen] = useState<'entry' | 'session' | 'pixel2d' | 'mp-lobby' | 'mp-game'>(() => {
    if (readMpInviteFromUrl() || loadCurrentMpRoomId()) return 'mp-lobby'
    const currentRun = gameSession.getState().run
    if (!currentRun) return 'entry'
    if (
      !currentRun.ending &&
      currentRun.player.countryId === 'VN' &&
      currentRun.player.status === 'IN_PRISON' &&
      readSavedUiMode() === 'pixel2d'
    ) {
      return 'pixel2d'
    }
    return 'session'
  })
  const [dark, setDark] = useState(true)
  const [largeFont, setLargeFont] = useState(false)
  const [apiState, setApiState] = useState<'loading' | 'ready' | 'offline'>('loading')
  const [globalToast, setGlobalToast] = useState('')
  const [showInstructions, setShowInstructions] = useState(false)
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
      const stateScreen = (event.state as { screen?: string } | null)?.screen
      const target = stateScreen === 'pixel2d' ? 'pixel2d' : stateScreen === 'session' ? 'session' : 'entry'
      const currentRun = gameSession.getState().run
      if ((target === 'session' || target === 'pixel2d') && !currentRun) {
        setScreen('entry')
        return
      }
      if (target === 'pixel2d' && currentRun && (currentRun.ending || currentRun.player.countryId !== 'VN' || currentRun.player.status !== 'IN_PRISON')) {
        setScreen('session')
        return
      }
      if (target === 'entry') gameSession.getState().pause()
      setScreen(target)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (!run && (screen === 'session' || screen === 'pixel2d')) setScreen('entry')
  }, [run, screen])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  function navigateScreen(next: 'entry' | 'session' | 'pixel2d') {
    if (next !== screen) {
      window.history.pushState({ screen: next }, '')
      setScreen(next)
    }
  }
  function enter() {
    setGlobalToast('')
    navigateScreen('session')
  }
  function enterPixel2d() {
    setGlobalToast('')
    navigateScreen('pixel2d')
  }
  function exitPixel2dToClassic(toastMessage?: string, persistClassic = false) {
    if (persistClassic) {
      try {
        if (typeof window !== 'undefined') window.localStorage.setItem(UI_MODE_KEY, 'classic')
      } catch {
        // Ignore storage quota/privacy mode errors
      }
    }
    if (toastMessage) setGlobalToast(toastMessage)
    navigateScreen('session')
  }
  function switchClassicToPixel2d() {
    const currentRun = gameSession.getState().run
    if (!currentRun || currentRun.ending || currentRun.player.countryId !== 'VN' || currentRun.player.status !== 'IN_PRISON') return
    gameSession.getState().pause()
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(UI_MODE_KEY, 'pixel2d')
    } catch {
      // Ignore storage quota/privacy mode errors
    }
    setGlobalToast('')
    navigateScreen('pixel2d')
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
      {globalToast && (
        <div className="api-banner" role="status">
          <span>{globalToast}</span>
          <button type="button" onClick={() => setGlobalToast('')}>Đóng</button>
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
          onEnterPixel2d={enterPixel2d}
          onMultiplayer={() => setScreen('mp-lobby')}
          onTheme={toggleTheme}
          onFont={toggleFont}
          largeFont={largeFont}
        />
      ) : screen === 'pixel2d' ? (
        <Suspense fallback={<main className="entry"><p>Đang tải bản đồ 2D Pixel…</p></main>}>
          <LazyPixelWorldScreen
            onRestart={restartToMenu}
            onExitToClassic={exitPixel2dToClassic}
            onOpenInstructions={() => setShowInstructions(true)}
            instructionsOpen={showInstructions}
            onTheme={toggleTheme}
            onFont={toggleFont}
            largeFont={largeFont}
          />
        </Suspense>
      ) : (
        <SessionScreen
          onRestart={restartToMenu}
          onSwitchToPixel2d={switchClassicToPixel2d}
          onTheme={toggleTheme}
          onFont={toggleFont}
          largeFont={largeFont}
        />
      )}
      <InstructionModal open={showInstructions} onClose={() => setShowInstructions(false)} />
    </div>
  )
}
