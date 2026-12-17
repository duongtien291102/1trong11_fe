import { createStore } from 'zustand/vanilla'
import type { AutoCanteenSettings, CountryId, Meta, Purchase, ReflectionMilestone, Run, Stance } from './types.ts'
import { advance, autoSpeed, buy, choose } from './engine.ts'
import { clamp, defaultAutoCanteen } from './rules.ts'
import { defaultMeta, spawn } from './spawn.ts'
import { loadHistory, loadSession, metaKey, saveHistory, saveKey } from './storage.ts'

export const speeds = [1, 2, 4, 16] as const
export type Speed = (typeof speeds)[number]
export const baseMonthMs = 5000
interface GameSession {
  month:number; status:'ready'|'running'|'paused'; speed:Speed; run:Run|null; history:Run[]; meta:Meta; error:string
  start:(name?:string,requested?:CountryId,seed?:string) => void
  nextRun:() => void; abandonRun:() => void; play:() => void; pause:() => void; advanceMonth:() => void; setSpeed:(s:Speed) => void
  setStance:(s:Stance) => void; buy:(action:Purchase) => void; choose:(id:string,index:number,month:number) => void
  setFacts:(enabled:boolean) => void; setAutoCanteen:(patch:Partial<AutoCanteenSettings>) => void; note:(text:string) => void
  openReflection:(milestone:ReflectionMilestone) => void
  submitReflection:(text:string) => void
  setFinalReflection:(text:string) => void
}
function upsertHistory(history: Run[], run: Run): Run[] {
  if (!run.ending) return history
  const snapshot: Run = { ...structuredClone(run), microEventLog: [] }
  return [snapshot, ...history.filter(item => item.seed !== run.seed)].slice(0, 20)
}
export function createGameSession(storage?: Storage) {
  const initial = loadSession(storage)
  const initialHistory = initial.run?.ending
    ? upsertHistory(loadHistory(storage), initial.run)
    : loadHistory(storage)
  const store = createStore<GameSession>((set,get) => {
    function update(action: (r:Run) => void | boolean, mode?: 'pause' | 'tick' | 'resume') {
      const state = get()
      if (!state.run) return
      const run = structuredClone(state.run)
      if (action(run) === false) return
      const hasStop = Boolean(run.pauseReason || run.pending || run.pendingReflection || run.ending)
      const nextStatus = mode === 'pause' ? 'paused'
        : mode === 'resume' ? (hasStop ? 'paused' : 'running')
        : (mode === 'tick' && hasStop) ? 'paused' : state.status
      const history = run.ending ? upsertHistory(state.history, run) : state.history
      set({run,history,month:run.currentMonth,meta:run.meta,speed:autoSpeed(run,state.speed),status:nextStatus})
    }
    return {run:initial.run,history:initialHistory,month:initial.run?.currentMonth ?? 0,meta:initial.meta,status:initial.run ? 'paused' : 'ready',speed:initial.speed,error:initial.error,
      start(name,requested,seed) {
        if (get().run) return
        const run = spawn(seed ?? crypto.randomUUID(),get().meta,requested,name)
        set({run,month:0,status:'paused',meta:run.meta})
      },
      nextRun() {
        if (!get().run?.ending) return
        set({run:null,month:0,status:'ready',speed:1})
      },
      abandonRun() {
        if (!get().run) return
        set({run:null,month:0,status:'ready',speed:1,error:''})
      },
      play() {
        const run = get().run
        if (!run || run.pending || run.pendingReflection || run.ending) return
        set({run:{...run,pauseReason:''},status:'running',speed:autoSpeed(run,get().speed)})
      },
      pause() { if (get().status === 'running') update(r => {r.pauseReason='Bạn đã tạm dừng.'},'pause') },
      advanceMonth() { if (get().status === 'running') update(advance,'tick') },
      setSpeed(speed) { set({speed:get().run ? autoSpeed(get().run!,speed) : speed}) },
      setStance(stance) { update(r => {
        if (r.ending || r.player.status !== 'IN_PRISON' || r.player.flags.solitaryMonths > 0) return false
        r.currentStance = stance
      }) },
      buy(action) { update(r => buy(r,action),'tick') },
      choose(id,index,month) { update(r => choose(r,id,index,month),'resume') },
      setFacts(enabled) { update(r => { r.settings.showRealWorldFacts = enabled }) },
      setAutoCanteen(patch) { update(r => {
        if (r.ending) return false
        const current = r.settings.autoCanteen ?? defaultAutoCanteen()
        const next: AutoCanteenSettings = { ...current, ...patch }
        next.medicineBelow = Math.round(clamp(next.medicineBelow, 10, 95))
        r.settings.autoCanteen = next
      }) },
      note(text) { update(r => {
        if (r.ending || !text.trim()) return false
        r.eventLog.push({month:r.currentMonth,title:'Ghi chú',text:text.trim().slice(0,800),kind:'note'})
      }) },
      openReflection(milestone) { update(r => {
        if (r.ending || r.pending || (r.completedReflections ?? []).includes(milestone)) return false
        r.pendingReflection = milestone
      }, 'pause') },
      submitReflection(text) { update(r => {
        const milestone = r.pendingReflection
        if (!milestone) return false
        const trimmed = text.trim().slice(0, 200)
        if (trimmed) {
          const title = milestone === 'INTAKE' ? 'Cảm nhận nhập trại' : milestone === 'MONTH_3' ? 'Cảm nhận sau 3 tháng' : 'Cảm nhận ngày mãn hạn'
          r.eventLog.push({ month: r.currentMonth, title, text: trimmed, kind: 'note' })
        }
        const done = r.completedReflections ?? []
        if (!done.includes(milestone)) r.completedReflections = [...done, milestone]
        r.pendingReflection = null
        if (milestone === 'INTAKE') r.pauseReason = ''
      }, 'resume') },
      setFinalReflection(text) { update(r => {
        if (!r.ending) return false
        r.finalReflection = text.slice(0, 160)
      }) },
    }
  })
  if (storage && !initial.error) store.subscribe((state,previous) => {
    if (state.run === previous.run && state.speed === previous.speed && state.history === previous.history) return
    try {
      if (state.run) storage.setItem(saveKey,JSON.stringify({...state.run,speed:state.speed}))
      if (state.history !== previous.history) saveHistory(storage, state.history)
      storage.setItem(metaKey,JSON.stringify(state.meta ?? defaultMeta()))
      if (!state.run && previous.run?.ending) {
        // A finished run remains recoverable until the next intake replaces it.
      }
      if (state.error) store.setState({error:''})
    } catch { if (!state.error) store.setState({error:'Trình duyệt chưa lưu được thay đổi. Hãy giữ tab mở.'}) }
  })
  return store
}
function browserStorage() {
  try { return typeof window === 'undefined' ? undefined : window.localStorage } catch { return undefined }
}
export const gameSession = createGameSession(browserStorage())
