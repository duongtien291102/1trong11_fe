import { useEffect } from 'react'
import { baseMonthMs, gameSession } from '../../../entities/game-session'

export function useSessionClock() {
  useEffect(() => {
    let timer: number | undefined
    function schedule() {
      window.clearInterval(timer)
      const state = gameSession.getState()
      if (state.status === 'running' && state.clockOwner === 'classic') {
        timer = window.setInterval(state.advanceMonth, baseMonthMs / state.speed)
      }
    }

    schedule()
    const unsubscribe = gameSession.subscribe((next, previous) => {
      if (next.status !== previous.status || next.speed !== previous.speed || next.clockOwner !== previous.clockOwner) schedule()
    })
    return () => {
      window.clearInterval(timer)
      unsubscribe()
    }
  }, [])
}
