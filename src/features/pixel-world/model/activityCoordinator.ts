import type { Run, Stance } from '../../../entities/game-session/model/types.ts'
import {
  computeQuizReward, computeTimingReward,
  createLayLowActivity, createQuizActivity, createSocializeActivity, createTimingActivity,
  getCellCheckReply, getLayLowReflection, getSocializeReply,
  hitTimingActivity, maybeGetHiddenSpotHint, shouldTriggerCellCheck,
  tickQuizActivity, tickTimingActivity, tryMatchQuizPair,
  type ActivitySession, type CellCheckChoice, type SocializeTopicId,
} from './activities.ts'
import type { DiscoverySpot } from './discoverySpots.ts'
import type { ZoneId } from './mapVn.ts'
import type { NpcId, NpcPlacement } from './npcMapping.ts'

export const ZONE_ACTIVITIES: Record<ZoneId, readonly Stance[]> = {
  WORKSHOP: ['HARD_LABOR'], LIBRARY: ['TRAIN_STUDY'], COURTYARD: ['SOCIALIZE'],
  CELL_BLOCK: ['LAY_LOW', 'SOCIALIZE'], SOLITARY: ['LAY_LOW'],
  WARD_NORTH: [], VISITATION: [], CANTEEN: [], INFIRMARY_ALLEY: [],
}

export interface FloatingFeedback {
  id: number; tx: number; ty: number; text: string; color: string; ageSec: number; durationSec: number
}
export interface MapSpeechBubble { npcId: NpcId; text: string; ageSec: number; durationSec: number }

export interface ActivityCompleteOpts {
  bonusSec?: number
  badgeText?: string
  napDim?: boolean
  noteToast?: string
}

/** Owns the 4 Phase 6 interactive activities and their short-lived juice effects. */
export class ActivityCoordinator {
  session: ActivitySession | null = null
  private quizAttempt = 0
  private laborAttempt = 0
  private socializeAttempt = 0
  private layLowAttempt = 0
  shakeSeq = 0
  private feedbackSeq = 0
  floatingFeedbacks: FloatingFeedback[] = []
  speechBubble: MapSpeechBubble | null = null
  napDimAgeSec: number | null = null

  clear() {
    this.session = null
  }

  open(stance: Stance, run: Run, zone: ZoneId, inSolitary: boolean, npcs: readonly NpcPlacement[] = [], playerX = 0, playerY = 0): boolean {
    if (this.session || (inSolitary && stance !== 'LAY_LOW') || !ZONE_ACTIVITIES[zone].includes(stance)) return false
    if (stance === 'HARD_LABOR') {
      this.session = createTimingActivity(run.seed, run.currentMonth, this.laborAttempt + 1)
    } else if (stance === 'TRAIN_STUDY') {
      this.session = createQuizActivity(run.seed, run.currentMonth, this.quizAttempt + 1)
    } else if (stance === 'SOCIALIZE') {
      const local = npcs
        .filter((n): n is NpcPlacement & { id: 'cellmate' | 'cellBoss' } => (n.id === 'cellmate' || n.id === 'cellBoss') && n.zone === zone)
        .sort((a, b) => Math.hypot(a.tx + 0.5 - playerX, a.ty + 0.5 - playerY) - Math.hypot(b.tx + 0.5 - playerX, b.ty + 0.5 - playerY))
      const npcId: 'cellmate' | 'cellBoss' = local[0]?.id ?? (zone === 'COURTYARD' ? 'cellBoss' : 'cellmate')
      this.session = createSocializeActivity(npcId, run.player.relationships?.[npcId] ?? 0)
    } else {
      this.session = createLayLowActivity(inSolitary)
    }
    return true
  }

  spawnFeedback(text: string, color: string, tx: number, ty: number, durationSec = 0.9) {
    this.feedbackSeq++
    this.floatingFeedbacks.push({ id: this.feedbackSeq, tx, ty, text, color, ageSec: 0, durationSec })
    if (this.floatingFeedbacks.length > 8) this.floatingFeedbacks.shift()
  }

  tickJuice(dt: number) {
    if (this.napDimAgeSec !== null) {
      this.napDimAgeSec += dt
      if (this.napDimAgeSec >= 0.5) this.napDimAgeSec = null
    }
    if (this.floatingFeedbacks.length > 0) {
      for (const fb of this.floatingFeedbacks) fb.ageSec += dt
      this.floatingFeedbacks = this.floatingFeedbacks.filter(fb => fb.ageSec < fb.durationSec)
    }
    if (this.speechBubble) {
      this.speechBubble.ageSec += dt
      if (this.speechBubble.ageSec >= this.speechBubble.durationSec) this.speechBubble = null
    }
  }

  tickSession(dt: number, tabHidden: boolean): { handled: boolean; completed?: { stance: Stance; opts: ActivityCompleteOpts } } {
    if (this.session?.kind === 'HARD_LABOR' && !tabHidden) {
      const res = tickTimingActivity(this.session, dt)
      this.session = res.state
      if (res.completed) {
        this.laborAttempt++
        return {
          handled: true,
          completed: { stance: 'HARD_LABOR', opts: { ...computeTimingReward(res.state), noteToast: 'Hoàn thành tự động do hết giờ.' } },
        }
      }
      return { handled: true }
    }
    if (this.session?.kind === 'TRAIN_STUDY' && !tabHidden) {
      this.session = tickQuizActivity(this.session, dt)
      return { handled: true }
    }
    return { handled: false }
  }

  hitWorkshopTiming(reducedMotion: boolean, playerX: number, playerY: number) {
    if (this.session?.kind !== 'HARD_LABOR') {
      return { hit: false, perfect: false, unjammed: false, completed: false, ignored: false, hits: 0, reward: undefined as ActivityCompleteOpts | undefined }
    }
    const res = hitTimingActivity(this.session, reducedMotion)
    if (res.ignored) {
      return { hit: false, perfect: false, unjammed: false, completed: false, ignored: true, hits: res.state.hits, reward: undefined as ActivityCompleteOpts | undefined }
    }
    this.session = res.state
    if (!res.hit) this.shakeSeq++
    if (res.completed) this.laborAttempt++
    else if (res.perfect) this.spawnFeedback('PERFECT!', '#fde047', playerX, playerY)
    return {
      hit: res.hit,
      perfect: res.perfect,
      unjammed: res.unjammed,
      completed: res.completed,
      ignored: false,
      hits: res.state.hits,
      reward: res.completed ? computeTimingReward(res.state) : undefined,
    }
  }

  selectQuizTerm(termId: string): boolean {
    if (this.session?.kind !== 'TRAIN_STUDY' || this.session.matchedIds.includes(termId)) return false
    this.session = { ...this.session, selectedTermId: termId, wrongFlash: false }
    return true
  }

  selectQuizDef(defId: string) {
    if (this.session?.kind !== 'TRAIN_STUDY' || !this.session.selectedTermId) {
      return { matched: false, completed: false, streak: 0, pairsCount: 0, reward: undefined as ActivityCompleteOpts | undefined }
    }
    const res = tryMatchQuizPair(this.session, this.session.selectedTermId, defId)
    this.session = res.state
    if (!res.matched) this.shakeSeq++
    if (res.completed) this.quizAttempt++
    return {
      matched: res.matched,
      completed: res.completed,
      streak: res.state.streak,
      pairsCount: res.state.pairs.length,
      reward: res.completed ? computeQuizReward(res.state) : undefined,
    }
  }

  chooseSocializeTopic(topicId: SocializeTopicId, run: Run | null, hiddenSpots: DiscoverySpot[]): boolean {
    if (this.session?.kind !== 'SOCIALIZE') return false
    const rel = run?.player.relationships?.[this.session.npcId] ?? 0
    let hintText: string | null = null
    if (run && topicId === 'rumors') {
      hintText = maybeGetHiddenSpotHint(run.seed, run.currentMonth, this.socializeAttempt + 1, rel, hiddenSpots)
    }
    this.session = {
      ...this.session,
      relScore: rel,
      selectedTopic: topicId,
      replyText: getSocializeReply(this.session.npcId, topicId, rel),
      hintText,
    }
    return true
  }

  finishSocialize(): boolean {
    if (this.session?.kind !== 'SOCIALIZE') return false
    this.socializeAttempt++
    const reply = this.session.replyText ?? ''
    const truncated = reply.length > 44 ? `${reply.slice(0, 41)}...` : reply
    if (truncated) {
      this.speechBubble = { npcId: this.session.npcId, text: truncated, ageSec: 0, durationSec: 1.5 }
    }
    return true
  }

  doInstantLayLow(run: Run | null, choice?: CellCheckChoice): { completed: boolean; changed: boolean; opts?: ActivityCompleteOpts } {
    if (this.session?.kind !== 'LAY_LOW') return { completed: false, changed: false }
    if (choice) {
      return { completed: true, changed: true, opts: { napDim: true, noteToast: getCellCheckReply(choice) } }
    }
    if (run && !this.session.inSolitary && !this.session.cellCheckActive) {
      this.layLowAttempt++
      if (shouldTriggerCellCheck(run.seed, run.currentMonth, this.layLowAttempt, false)) {
        this.session = { ...this.session, cellCheckActive: true }
        return { completed: false, changed: true }
      }
    } else {
      this.layLowAttempt++
    }
    const reflection = run ? getLayLowReflection(run.seed, run.currentMonth, this.layLowAttempt, this.session.inSolitary) : undefined
    return { completed: true, changed: true, opts: { napDim: true, noteToast: reflection } }
  }

  hudKey(): string {
    const s = this.session
    if (!s) return ''
    if (s.kind === 'HARD_LABOR') return `HL:${s.hits}:${s.perfectHits}:${s.isJammed ? 1 : 0}:${s.misses}:${s.missDelaySec > 0 ? 1 : 0}:${Math.floor(s.elapsedSec)}`
    if (s.kind === 'TRAIN_STUDY') return `TS:${s.matchedIds.length}:${s.selectedTermId ?? ''}:${s.wrongFlash ? 1 : 0}:${s.streak}:${Math.floor(s.elapsedSec * 10)}`
    if (s.kind === 'SOCIALIZE') return `SO:${s.selectedTopic ?? ''}:${s.hintText ? 1 : 0}`
    return `LL:${s.inSolitary ? 1 : 0}:${s.cellCheckActive ? 1 : 0}`
  }
}
