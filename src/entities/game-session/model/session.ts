import { createStore } from 'zustand/vanilla'
import type { AutoCanteenSettings, CountryId, Meta, Purchase, ReflectionMilestone, Run, Stance } from './types.ts'
import { advance, autoSpeed, buy, choose } from './engine.ts'
import { clamp, defaultAutoCanteen } from './rules.ts'
import { defaultMeta, spawn } from './spawn.ts'
import { loadAutoCanteenPref, loadHistory, loadSession, metaKey, saveAutoCanteenPref, saveHistory, saveKey } from './storage.ts'
import { migrateSaveGame_v2_3_to_v2_4 } from './storage.ts'
import type { MpRoomStateResponse } from '../api/multiplayerApi.ts'
import { consequenceTagDefinitions } from './tag-engine.ts'
import { phaseOf } from './rules.ts'
import { npcStep } from './simulation.ts'
import { country, crime } from './catalog.ts'

export const speeds = [1, 2, 4, 16] as const
export type Speed = (typeof speeds)[number]
export const baseMonthMs = 5000
interface GameSession {
  month:number; status:'ready'|'running'|'paused'; speed:Speed; run:Run|null; history:Run[]; meta:Meta; error:string
  continueFromRoom: (state: MpRoomStateResponse) => void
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
        const savedAuto = loadAutoCanteenPref(storage)
        if (savedAuto) run.settings.autoCanteen = { ...defaultAutoCanteen(), ...savedAuto }
        set({run,month:0,status:'paused',meta:run.meta})
      },
      continueFromRoom(state) {
        const solo = state.soloState
        if (!solo || solo.player.id !== state.myPrivate.id || state.room.status !== 'finished') throw new Error('Thiếu hồ sơ chuyển ván.')
        const seed = `mp:${state.room.id}:${solo.player.id}`
        if (get().run?.seed === seed) return
        const meta = get().meta
        const p = solo.player
        const run = spawn(seed, { ...meta, unlockedCountries: [p.countryId] }, p.countryId, p.name)
        run.meta = structuredClone(meta)
        for (const actor of [run.player, ...run.npcs]) {
          actor.crimeId = p.crimeId
          actor.stats = { ...state.room.initialStats }
          actor.sentenceTotal = state.room.sentenceTotal
          actor.sentenceRemaining = state.room.sentenceTotal
        }
        Object.assign(run.player, { stats: { ...p.stats }, flags: { ...p.flags }, served: p.served, postMonth: p.postMonth,
          cleanMonths: p.cleanMonths, sentenceRemaining: p.sentenceRemaining, sentenceTotal: p.sentenceTotal,
          rng: solo.rngState.seed, rngState: { ...solo.rngState } })
        run.player.tags = consequenceTagDefinitions.filter(tag => p.consequenceTags.includes(tag.id)).map(tag => ({
          id: tag.id, sourceEvent: 'MP', sourceChoice: '', createdAt: solo.currentMonth, expiresAt: null, intensity: 1,
        }))
        run.currentMonth = run.lastResolvedMonth = run.comparisonMonth = solo.currentMonth
        for (const npc of run.npcs) {
          const rules = country(npc.countryId).gameplayTuning.features
          npc.flags.familySupport = rules.allowFamilyVisit ? state.room.familySupport : 0
          npc.flags.gangTier = rules.hasGangs ? crime(p.crimeId)?.defaultGangTierIfHasGangs ?? 0 : 0
          npc.flags.isWrongful = p.flags.isWrongful
          for (let month = 1; month <= solo.currentMonth; month++) npcStep(npc, month, meta.isFirstRun)
        }
        run.phase = phaseOf(run.player)
        run.rngState = { ...solo.rngState }
        run.currentStance = state.myPrivate.committedStance ?? state.myPrivate.intendedStance ?? solo.currentStance ?? 'LAY_LOW'
        run.comparison = structuredClone([run.player, ...run.npcs])
        run.pauseReason = 'Bạn là người cuối phòng. Tiếp tục ở chế độ chơi đơn.'
        run.eventLog = [...solo.eventLog, { month: solo.currentMonth, title: 'Chuyển sang chơi đơn', text: run.pauseReason }]
        run.pendingEffects = solo.pendingEffects.map((e, i) => ({ id: `mp-${i}`, sourceEventId: 'MP',
          triggerMonth: e.triggerMonth, effects: { stats: e.stats } }))
        const raw = JSON.stringify({ ...run, speed: 1 })
        const checked = migrateSaveGame_v2_3_to_v2_4(raw, storage)
        if (!checked.data) throw new Error('Không đọc được hồ sơ chuyển ván.')
        if (storage) {
          const previous = storage.getItem(saveKey)
          if (previous) storage.setItem(`${saveKey}_before_${seed}`, previous)
          storage.setItem(saveKey, raw)
        }
        set({run: checked.data, month: run.currentMonth, meta, status: 'paused', speed: 1})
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
        if (r.ending || (r.player.status !== 'IN_PRISON' && r.player.status !== 'RELEASED') || r.player.flags.solitaryMonths > 0) return false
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
        saveAutoCanteenPref(storage, next)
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
