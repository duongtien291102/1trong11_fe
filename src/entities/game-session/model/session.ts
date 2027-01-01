import { createStore } from 'zustand/vanilla'
import type { ActorRelationships, AutoCanteenSettings, CountryId, Meta, Purchase, ReflectionMilestone, Run, Stance, Stats, World2DState } from './types.ts'
import { advance, autoSpeed, buy, choose } from './engine.ts'
import { clamp, defaultAutoCanteen } from './rules.ts'
import { defaultMeta, formatCastText, spawn } from './spawn.ts'
import { loadAutoCanteenPref, loadHistory, loadSession, metaKey, saveAutoCanteenPref, saveHistory, saveKey } from './storage.ts'
import { migrateSaveGame_v2_3_to_v2_4 } from './storage.ts'
import type { MpRoomStateResponse } from '../api/multiplayerApi.ts'
import { consequenceTagDefinitions } from './tag-engine.ts'
import { phaseOf } from './rules.ts'
import { npcStep } from './simulation.ts'
import { country, crime, eventById } from './catalog.ts'

export const speeds = [1, 2, 4, 16] as const
export type Speed = (typeof speeds)[number]
export type ClockOwner = 'classic' | 'pixel2d'
export const baseMonthMs = 5000
const fastEventsKey = 'prison_sim_fast_events_v1'

export interface LastChoiceOutcome {
  month: number
  title: string
  choiceText: string
  outcomeText: string
  deltas: Partial<Stats>
  relDeltas: Partial<ActorRelationships>
  cause?: string
  tip?: string
}

const ONBOARDING_TIPS: Record<number, string> = {
  1: 'Chỉ dẫn Tháng 1: Giữ Sức khỏe trên 0 để sống sót. Cải tạo cao giúp tăng cơ hội xét giảm án mỗi 12 tháng; tích lũy 2 vi phạm (Strikes) sẽ bị biệt giam.',
  2: 'Chỉ dẫn Tháng 2: Nhãn quan hệ với 3 người trong buồng mở/khóa lựa chọn và tác động trực tiếp lên tỉ lệ giảm án, bắt nạt. Đổi Chế độ sinh hoạt bất cứ lúc nào để thích ứng.',
  3: 'Chỉ dẫn Tháng 3: Hết giai đoạn làm quen! Dùng Tiền lưu ký ở Canteen để mua thuốc hạ mầm bệnh hoặc đồ giải tỏa căng thẳng trước khi biến cố lớn nổ ra.',
}

function readFastEvents(storage?: Storage): boolean {
  try {
    return storage?.getItem(fastEventsKey) === '1'
  } catch {
    return false
  }
}

interface GameSession {
  month:number; status:'ready'|'running'|'paused'; speed:Speed; clockOwner:ClockOwner; run:Run|null; history:Run[]; meta:Meta; error:string
  lastOutcome: LastChoiceOutcome | null
  fastEvents: boolean
  onboardingSeen: boolean
  continueFromRoom: (state: MpRoomStateResponse) => void
  start:(name?:string,requested?:CountryId,seed?:string,options?:{forceCountry?:boolean}) => void
  nextRun:() => void; abandonRun:() => void; play:() => void; pause:() => void; advanceMonth:() => void; stepMonth:(stance:Stance) => void; setSpeed:(s:Speed) => void
  setClockOwner:(owner:ClockOwner) => void
  syncWorld2D:(world2d:World2DState) => void
  setStance:(s:Stance) => void; buy:(action:Purchase) => void; choose:(id:string,index:number,month:number) => void
  dismissOutcome: () => void
  setFastEvents: (enabled: boolean) => void
  dismissOnboarding: () => void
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
    const isNewbie = () => {
      const s = get()
      return Boolean(s.run && !s.run.meta.hasCompletedRun && s.history.length === 0)
    }
    function update(action: (r:Run) => void | boolean, mode?: 'pause' | 'tick' | 'resume') {
      const state = get()
      if (!state.run) return
      const run = structuredClone(state.run)
      if (action(run) === false) return
      const hasStop = Boolean(run.pauseReason || run.pending || run.pendingReflection || run.ending)
      const nextStatus = mode === 'pause' ? 'paused'
        : mode === 'resume' ? (hasStop || state.clockOwner !== 'classic' ? 'paused' : 'running')
        : (mode === 'tick' && hasStop) ? 'paused' : state.status
      const history = run.ending ? upsertHistory(state.history, run) : state.history
      const newbie = Boolean(!run.meta.hasCompletedRun && history.length === 0)
      set({run,history,month:run.currentMonth,meta:run.meta,speed:autoSpeed(run,state.speed,newbie),status:nextStatus})
    }
    return {run:initial.run,history:initialHistory,month:initial.run?.currentMonth ?? 0,meta:initial.meta,status:initial.run ? 'paused' : 'ready',speed:initial.speed,clockOwner:'classic',error:initial.error,
      lastOutcome: null,
      fastEvents: readFastEvents(storage),
      onboardingSeen: false,
      start(name,requested,seed,options) {
        if (get().run) return
        const run = spawn(seed ?? crypto.randomUUID(),get().meta,requested,name,options)
        const savedAuto = loadAutoCanteenPref(storage)
        if (savedAuto) run.settings.autoCanteen = { ...defaultAutoCanteen(), ...savedAuto }
        set({run,month:0,status:'paused',meta:run.meta,lastOutcome:null,onboardingSeen:false})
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
        if (!run || run.pending || run.pendingReflection || run.ending || get().lastOutcome) return
        set({run:{...run,pauseReason:''},status:'running',speed:autoSpeed(run,get().speed,isNewbie())})
      },
      pause() { if (get().status === 'running') update(r => {r.pauseReason='Bạn đã tạm dừng.'},'pause') },
      advanceMonth() { if (get().status === 'running' && get().clockOwner === 'classic') update(advance,'tick') },
      stepMonth(stance) {
        update(r => {
          if (r.ending || r.pending || r.pendingReflection) return false
          if (r.player.flags.solitaryMonths === 0) r.currentStance = stance
          advance(r)
        }, 'pause')
      },
      setSpeed(speed) { set({speed:get().run ? autoSpeed(get().run!,speed,isNewbie()) : speed}) },
      setClockOwner(owner) {
        if (owner === 'pixel2d' && get().status === 'running') set({ clockOwner: owner, status: 'paused' })
        else set({ clockOwner: owner })
      },
      syncWorld2D(world2d) {
        const state = get()
        if (!state.run) return
        set({ run: { ...state.run, world2d } })
      },
      setStance(stance) { update(r => {
        if (r.ending || (r.player.status !== 'IN_PRISON' && r.player.status !== 'RELEASED') || r.player.flags.solitaryMonths > 0) return false
        r.currentStance = stance
      }) },
      buy(action) { update(r => buy(r,action),'tick') },
      choose(id,index,month) {
        const beforeState = get()
        const prevRun = beforeState.run
        if (!prevRun) return
        const prevStats = { ...prevRun.player.stats }
        const prevRel = { ...(prevRun.player.relationships ?? { cellBoss: 0, cellmate: 0, guard: 0 }) }
        const ev = eventById(id)
        const choiceSpec = ev?.choices[index]
        const causeNote = prevRun.pendingCause
          ? `Hệ quả từ Tháng ${prevRun.pendingCause.originMonth}: ${prevRun.pendingCause.causeText}`
          : undefined
        const newbieNow = isNewbie()
        const showOutcome = !beforeState.fastEvents && Boolean(storage)

        update(r => choose(r,id,index,month), showOutcome ? 'pause' : 'resume')

        if (!showOutcome) return
        const afterRun = get().run
        if (!afterRun || afterRun.ending || afterRun.pending === id) return
        const deltas: Partial<Stats> = {}
        for (const k of ['health', 'sanity', 'rehab', 'respect', 'funds'] as const) {
          const diff = Math.round((afterRun.player.stats[k] - prevStats[k]) * 10) / 10
          if (diff !== 0) deltas[k] = diff
        }
        const relDeltas: Partial<ActorRelationships> = {}
        const afterRel = afterRun.player.relationships ?? { cellBoss: 0, cellmate: 0, guard: 0 }
        for (const role of ['cellBoss', 'cellmate', 'guard'] as const) {
          const diff = afterRel[role] - prevRel[role]
          if (diff !== 0) relDeltas[role] = diff
        }
        const entry = [...afterRun.eventLog].reverse().find(e => e.month === month && e.eventId === id)
        set({
          lastOutcome: {
            month,
            title: ev ? formatCastText(ev.title, afterRun.player) : 'Kết quả',
            choiceText: choiceSpec ? formatCastText(choiceSpec.text, afterRun.player) : '',
            outcomeText: entry?.text ?? '',
            deltas,
            relDeltas,
            cause: causeNote,
            tip: newbieNow ? ONBOARDING_TIPS[month] : undefined,
          },
        })
      },
      dismissOutcome() {
        const s = get()
        if (!s.lastOutcome) return
        set({ lastOutcome: null })
        const r = get().run
        if (r && !r.ending && !r.pending && !r.pendingReflection && (!r.pauseReason || r.pauseReason === 'Bạn đã tạm dừng.')) {
          const nextStatus = get().clockOwner === 'classic' ? 'running' : 'paused'
          set({ run: { ...r, pauseReason: '' }, status: nextStatus, speed: autoSpeed(r, get().speed, isNewbie()) })
        }
      },
      setFastEvents(enabled) {
        try {
          if (enabled) storage?.setItem(fastEventsKey, '1')
          else storage?.removeItem(fastEventsKey)
        } catch {
          // ignore quota error
        }
        set({ fastEvents: enabled })
      },
      dismissOnboarding() {
        set({ onboardingSeen: true })
      },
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
