import factsRaw from '../../../entities/game-session/data/facts.json' with { type: 'json' }
import { fnv1a32, mulberry32 } from './atmosphere.ts'

export const ACTIVITY_BONUS_SEC = 20
export const TIMING_TARGET_HITS = 3
export const TIMING_HIT_CYCLE_SECS: readonly [number, number, number] = [1.6, 1.3, 1.1]
export const TIMING_OVERTIME_MULT = 1.3
export const TIMING_SOFT_TIMEOUT_SEC = 15
export const TIMING_GREEN_MIN = 0.35
export const TIMING_GREEN_MAX = 0.65
export const TIMING_PERFECT_MIN = 0.46
export const TIMING_PERFECT_MAX = 0.54
export const TIMING_MISS_DELAY_SEC = 0.8
export const QUIZ_POOL_MIN = 12
export const QUIZ_SOFT_BONUS_SEC = 10
export const QUIZ_BONUS_FAST_SEC = 25

interface RawFact { id: string; countryId: string; text: string }
const vnFactText = (id: string, fallback: string) =>
  (factsRaw as RawFact[]).find(f => f.id === id && f.countryId === 'VN')?.text ?? fallback

const CELL_REFLECTIONS: readonly string[] = [
  'Bạn nằm yên nghe tiếng mưa rơi ngoài mái tôn, lòng dịu lại.',
  'Không khí ẩm thấp trong buồng giam phảng phất mùi xà phòng cũ.',
  'Nhìn lịch đếm ngược từng tháng còn lại, bạn tự nhủ cố giữ bình tĩnh.',
  'Bạn kéo chăn ngay ngắn, nhắm mắt nghỉ ngơi giữa buổi chiều yên ắng.',
  'Ngoài hành lang thỉnh thoảng vọng lại tiếng guốc lẹt xẹt rồi tắt hẳn.',
  'Nằm ngửa nhìn trần buồng giam, bạn nhớ lại một buổi sáng yên bình ở nhà.',
  'Ánh nắng xiên qua ô thoáng chiếu thành vệt dài trên sàn bê tông.',
  'Bạn hít thở chậm, để đầu óc lắng xuống khỏi chuyện ồn ào trong khu.',
]

const SOLITARY_REFLECTIONS: readonly string[] = [
  'Bạn cẩn thận gấp lại tờ đơn khiếu nại, đặt ngay ngắn bên mép giường.',
  'Trong buồng biệt giam tĩnh mịch, bạn đếm nhịp thở cho khỏi rối trí.',
  'Qua khe cửa nhỏ, ánh đèn hành lang hắt vào thành một vạch mờ.',
  'Bạn ngồi tựa lưng vào tường lạnh, tự nhắc mình giữ sức chờ ngày ra.',
]

export type TimingVariant = 'normal' | 'overtime' | 'jammed'

export interface TimingState {
  kind: 'HARD_LABOR'
  pos: number
  dir: 1 | -1
  hits: number
  perfectHits: number
  misses: number
  elapsedSec: number
  missDelaySec: number
  autoCompleted: boolean
  variant: TimingVariant
  isJammed: boolean
  jamCleared: boolean
  lastFeedback: 'perfect' | 'hit' | 'miss' | 'unjam' | null
}

export type QuizCategory = 'law' | 'vocational' | 'life'

export const QUIZ_CATEGORY_META: Record<QuizCategory, { badge: string; tone: QuizCategory }> = {
  law: { badge: '⚖️ Luật', tone: 'law' },
  vocational: { badge: '🛠️ Nghề & Cải tạo', tone: 'vocational' },
  life: { badge: '🏥 Đời sống & Quy mô', tone: 'life' },
}

export interface QuizPair { id: string; term: string; definition: string; category: QuizCategory }

export interface QuizState {
  kind: 'TRAIN_STUDY'
  pairs: QuizPair[]
  shuffledDefs: { id: string; definition: string }[]
  matchedIds: string[]
  selectedTermId: string | null
  wrongFlash: boolean
  streak: number
  mistakes: number
  elapsedSec: number
}

export type SocializeTopicId = 'family' | 'rumors' | 'daily'

export interface SocializeState {
  kind: 'SOCIALIZE'
  npcId: 'cellmate' | 'cellBoss'
  relScore: number
  selectedTopic: SocializeTopicId | null
  replyText: string | null
  hintText: string | null
}

export type CellCheckChoice = 'pretend' | 'listen'

export interface LayLowState {
  kind: 'LAY_LOW'
  inSolitary: boolean
  cellCheckActive: boolean
}

export type ActivitySession = TimingState | QuizState | SocializeState | LayLowState

export function pickTimingVariant(seed: string, month: number, attempt: number): TimingVariant {
  const roll = fnv1a32(`${seed}:labor:${month}:${attempt}`) % 100
  if (roll < 15) return 'overtime'
  if (roll < 25) return 'jammed'
  return 'normal'
}

export function createTimingActivity(seed?: string, month = 1, attempt = 1): TimingState {
  const variant: TimingVariant = seed ? pickTimingVariant(seed, month, attempt) : 'normal'
  return {
    kind: 'HARD_LABOR',
    pos: 0,
    dir: 1,
    hits: 0,
    perfectHits: 0,
    misses: 0,
    elapsedSec: 0,
    missDelaySec: 0,
    autoCompleted: false,
    variant,
    isJammed: false,
    jamCleared: false,
    lastFeedback: null,
  }
}

/** Advances timing bar with clamped dt so backgrounding the tab never jumps the cursor. */
export function tickTimingActivity(state: TimingState, rawDt: number): { state: TimingState; completed: boolean } {
  const dt = Math.max(0, Math.min(0.05, rawDt))
  const elapsedSec = state.elapsedSec + dt
  if (elapsedSec >= TIMING_SOFT_TIMEOUT_SEC) {
    return { state: { ...state, elapsedSec, hits: TIMING_TARGET_HITS, isJammed: false, autoCompleted: true }, completed: true }
  }
  if (state.isJammed) {
    return { state: { ...state, elapsedSec }, completed: false }
  }
  if (state.missDelaySec > 0) {
    return { state: { ...state, elapsedSec, missDelaySec: Math.max(0, state.missDelaySec - dt) }, completed: false }
  }
  const cycleSec = TIMING_HIT_CYCLE_SECS[Math.min(2, state.hits)]!
  const mult = state.variant === 'overtime' ? TIMING_OVERTIME_MULT : 1
  let pos = state.pos + state.dir * ((dt * mult) / (cycleSec / 2))
  let dir: 1 | -1 = state.dir
  if (pos >= 1) { pos = 1 - (pos - 1); dir = -1 }
  else if (pos <= 0) { pos = -pos; dir = 1 }
  return { state: { ...state, pos: Math.max(0, Math.min(1, pos)), dir, elapsedSec }, completed: false }
}

export function hitTimingActivity(
  state: TimingState,
  reducedMotion = false,
): { state: TimingState; hit: boolean; perfect: boolean; unjammed: boolean; completed: boolean; ignored?: boolean } {
  if (state.isJammed) {
    return {
      state: { ...state, isJammed: false, jamCleared: true, lastFeedback: 'unjam' },
      hit: true,
      perfect: false,
      unjammed: true,
      completed: false,
    }
  }
  if (!reducedMotion && state.missDelaySec > 0) {
    return { state, hit: false, perfect: false, unjammed: false, completed: false, ignored: true }
  }
  if (reducedMotion || (state.pos >= TIMING_GREEN_MIN && state.pos <= TIMING_GREEN_MAX)) {
    const perfect = !reducedMotion && state.pos >= TIMING_PERFECT_MIN && state.pos <= TIMING_PERFECT_MAX
    const hits = state.hits + 1
    const perfectHits = state.perfectHits + (perfect ? 1 : 0)
    const triggerJam = state.variant === 'jammed' && hits === 1 && !state.jamCleared
    return {
      state: {
        ...state,
        hits,
        perfectHits,
        isJammed: triggerJam,
        lastFeedback: perfect ? 'perfect' : 'hit',
      },
      hit: true,
      perfect,
      unjammed: false,
      completed: hits >= TIMING_TARGET_HITS,
    }
  }
  return {
    state: { ...state, misses: state.misses + 1, missDelaySec: TIMING_MISS_DELAY_SEC, lastFeedback: 'miss' },
    hit: false,
    perfect: false,
    unjammed: false,
    completed: false,
  }
}

/** Single-tier reward table (Phase 6.1): capped at +30s for overtime and +25s for normal/jammed. */
export function computeTimingReward(state: TimingState): { bonusSec: number; badgeText?: string } {
  if (state.autoCompleted) return { bonusSec: ACTIVITY_BONUS_SEC }
  if (state.variant === 'overtime') {
    if (state.misses > 0) return { bonusSec: 25 }
    return { bonusSec: 30, badgeText: state.perfectHits >= 2 ? 'PERFECT!' : 'TĂNG CA ĐẸP!' }
  }
  if (state.misses > 0) return { bonusSec: 15 }
  if (state.perfectHits >= 2) return { bonusSec: 25, badgeText: 'PERFECT!' }
  return { bonusSec: ACTIVITY_BONUS_SEC, badgeText: 'HOÀN THÀNH ĐẸP' }
}

export const QUIZ_POOL: readonly QuizPair[] = [
  { id: 'FACT_VN_POP_01', category: 'life', term: 'Quy mô 06/2022', definition: vnFactText('FACT_VN_POP_01', '133.986 người (135/100.000 dân).') },
  { id: 'FACT_VN_POP_02', category: 'life', term: 'Tỷ lệ phạm nhân nữ', definition: vnFactText('FACT_VN_POP_02', 'Chiếm 12,1% tổng số người bị giam (2019).') },
  { id: 'FACT_VN_POP_03', category: 'life', term: 'Tỷ lệ tạm giam', definition: vnFactText('FACT_VN_POP_03', 'Tạm giam chờ xét xử ở mức 11,5% (06/2022).') },
  { id: 'FACT_VN_LIFE_01', category: 'life', term: 'Điều 52 gặp thân nhân', definition: vnFactText('FACT_VN_LIFE_01', 'Gặp định kỳ 1 lần/tháng theo Luật THAHS 2019.') },
  { id: 'FACT_VN_LIFE_02', category: 'life', term: 'Tăng quyền lợi thăm gặp', definition: vnFactText('FACT_VN_LIFE_02', 'Cải tạo tốt có thể kéo dài thời gian gặp.') },
  { id: 'FACT_VN_LIFE_03', category: 'vocational', term: 'Xếp loại chấp hành án', definition: vnFactText('FACT_VN_LIFE_03', 'Định kỳ xếp loại Tốt, Khá, Trung bình, Kém.') },
  { id: 'FACT_VN_LEGAL_01', category: 'law', term: 'Giảm án vs Đặc xá', definition: vnFactText('FACT_VN_LEGAL_01', 'Phân định rạch ròi giữa giảm án và đặc xá.') },
  { id: 'FACT_VN_LEGAL_02', category: 'law', term: 'Điều 63 BLHS 2015', definition: vnFactText('FACT_VN_LEGAL_02', 'Điều kiện thời hạn tối thiểu để xét giảm án.') },
  { id: 'FACT_VN_LEGAL_03', category: 'law', term: 'Điều 43 kỷ luật', definition: vnFactText('FACT_VN_LEGAL_03', 'Quy định giam tại buồng kỷ luật.') },
  { id: 'FACT_VN_REINT_01', category: 'vocational', term: 'Chuẩn bị tái hòa nhập', definition: vnFactText('FACT_VN_REINT_01', 'Gắn giáo dục, lao động, học nghề trước mãn hạn.') },
  { id: 'FACT_VN_REINT_02', category: 'vocational', term: 'Quyết định 22/2023', definition: vnFactText('FACT_VN_REINT_02', 'Chính sách vay vốn ưu đãi qua NHCSXH.') },
  { id: 'FACT_VN_REINT_03', category: 'law', term: 'Điều 70 BLHS 2015', definition: vnFactText('FACT_VN_REINT_03', 'Đương nhiên xóa án tích khi đủ điều kiện.') },
]

export function createQuizActivity(seed: string, month: number, attempt: number): QuizState {
  const rng = mulberry32(fnv1a32(`${seed}:quiz:${month}:${attempt}`))
  const pool = [...QUIZ_POOL]
  const pairs: QuizPair[] = []
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    pairs.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]!)
  }
  const shuffledDefs = pairs.map(p => ({ id: p.id, definition: p.definition }))
  for (let i = shuffledDefs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = shuffledDefs[i]!
    shuffledDefs[i] = shuffledDefs[j]!
    shuffledDefs[j] = tmp
  }
  return {
    kind: 'TRAIN_STUDY',
    pairs,
    shuffledDefs,
    matchedIds: [],
    selectedTermId: null,
    wrongFlash: false,
    streak: 0,
    mistakes: 0,
    elapsedSec: 0,
  }
}

/** Soft 10s timer for Library bonus; never cancels the session on timeout. */
export function tickQuizActivity(state: QuizState, rawDt: number): QuizState {
  const dt = Math.max(0, Math.min(0.05, rawDt))
  return { ...state, elapsedSec: state.elapsedSec + dt }
}

export function tryMatchQuizPair(
  state: QuizState,
  termId: string,
  defId: string,
): { state: QuizState; matched: boolean; completed: boolean } {
  if (state.matchedIds.includes(termId)) return { state, matched: false, completed: state.matchedIds.length >= state.pairs.length }
  if (termId === defId) {
    const matchedIds = [...state.matchedIds, termId]
    return {
      state: { ...state, matchedIds, selectedTermId: null, wrongFlash: false, streak: state.streak + 1 },
      matched: true,
      completed: matchedIds.length >= state.pairs.length,
    }
  }
  return {
    state: { ...state, selectedTermId: null, wrongFlash: true, streak: 0, mistakes: state.mistakes + 1 },
    matched: false,
    completed: false,
  }
}

export function computeQuizReward(state: QuizState): { bonusSec: number; badgeText?: string } {
  if (state.mistakes === 0 && state.elapsedSec <= QUIZ_SOFT_BONUS_SEC) {
    return { bonusSec: QUIZ_BONUS_FAST_SEC, badgeText: 'COMBO x3!' }
  }
  return { bonusSec: ACTIVITY_BONUS_SEC }
}

export const SOCIALIZE_TOPICS: readonly { id: SocializeTopicId; label: string }[] = [
  { id: 'family', label: 'Hỏi thăm gia đình' },
  { id: 'rumors', label: 'Nghe tin khu giam' },
  { id: 'daily', label: 'Bàn chuyện sinh hoạt' },
]

// 3 topics x 3 relationship tiers (pos >=2, mid -1..1, neg <=-2) x 2 NPCs = 18 static replies.
export const SOCIALIZE_REPLIES: Record<'cellmate' | 'cellBoss', Record<SocializeTopicId, [string, string, string]>> = {
  cellmate: {
    family: [
      'Nhà tao cuối tuần rồi có gửi đồ, để tao chia mày ít lương khô.',
      'Ở trong này ai chả nhớ nhà, cố giữ sức chờ ngày thăm gặp thôi.',
      'Chuyện nhà tao mày hỏi làm gì cho thêm mệt.',
    ],
    rumors: [
      'Nghe bảo cuối tháng có đợt kiểm tra nội quy đột xuất, cất gọn đồ nhé.',
      'Trong khu dạo này cũng có vài tin đồn linh tinh, nghe một tai thôi.',
      'Tự đi mà nghe ngóng, tao không rảnh kể cho mày.',
    ],
    daily: [
      'Trưa nay cơm đỡ hơn hôm qua, chiều đến phiên thì tao phụ quét cùng.',
      'Cố giữ giờ giấc sinh hoạt đều đặn, đừng để dính kỷ luật.',
      'Việc ai nấy làm, đừng xía vào chỗ giường của tao.',
    ],
  },
  cellBoss: {
    family: [
      'Biết nghĩ cho gia đình là tốt. Trong này có chuyện gì cứ bảo anh em.',
      'Ngoài kia người nhà còn chờ thì ở trong đây phải biết giữ mình.',
      'Mày lo thân mày còn chưa xong, đừng nói chuyện ngoài đời với tao.',
    ],
    rumors: [
      'Tao báo trước cho mày thôi: dãy xưởng sắp đổi quản đốc, cẩn thận tay chân.',
      'Tin vỉa hè nhiều lắm, đừng tin thằng nào quá sớm.',
      'Biết nhiều không tốt cho sức khỏe của mày đâu.',
    ],
    daily: [
      'Mày chịu khó giữ trật tự, cả buồng đều dễ thở hơn.',
      'Sống chung thì biết trước biết sau, khỏi gây chuyện lặt vặt.',
      'Dạo này thái độ của mày làm tao chướng mắt lắm đấy.',
    ],
  },
}

export function getSocializeReply(npcId: 'cellmate' | 'cellBoss', topicId: SocializeTopicId, relScore: number): string {
  const [pos, mid, neg] = SOCIALIZE_REPLIES[npcId][topicId]
  return relScore >= 2 ? pos : relScore <= -2 ? neg : mid
}

export function getNpcMoodChip(relScore: number): { label: string; tone: 'good' | 'neutral' | 'bad' } {
  if (relScore >= 2) return { label: '😊 Thân thiện', tone: 'good' }
  if (relScore <= -2) return { label: '😠 Căng thẳng', tone: 'bad' }
  return { label: '😐 Dè chừng', tone: 'neutral' }
}

export function getHiddenSpotDirectionHint(spot: { tx: number; ty: number }): string {
  if (spot.ty <= 3) {
    if (spot.tx < 20) return 'phía sau tường Bắc gần Nhà quản giáo'
    if (spot.tx > 40) return 'phía sau tường Bắc gần Thư viện'
    return 'phía sau tường Bắc gần Phòng thăm gặp'
  }
  if (spot.ty >= 40) {
    if (spot.tx < 20) return 'phía sau tường Nam gần Khu biệt giam'
    if (spot.tx > 40) return 'phía sau tường Nam gần Bệnh xá'
    return 'phía sau tường Nam gần Căng-tin'
  }
  if (spot.tx <= 3) return 'dọc hành lang tường Tây sau dãy buồng giam'
  return 'dọc hành lang tường Đông sau xưởng may'
}

export function maybeGetHiddenSpotHint(
  seed: string,
  month: number,
  attempt: number,
  relScore: number,
  hiddenSpots: readonly { tx: number; ty: number }[],
): string | null {
  if (hiddenSpots.length === 0) return null
  const threshold = relScore >= 2 ? 65 : 40
  const roll = fnv1a32(`${seed}:hint:${month}:${attempt}`) % 100
  if (roll >= threshold) return null
  const spot = hiddenSpots[fnv1a32(`${seed}:hintpick:${month}:${attempt}`) % hiddenSpots.length]!
  return `Nghe bảo ${getHiddenSpotDirectionHint(spot)} có đồ ai đánh rơi...`
}

export function createSocializeActivity(npcId: 'cellmate' | 'cellBoss', relScore = 0): SocializeState {
  return { kind: 'SOCIALIZE', npcId, relScore, selectedTopic: null, replyText: null, hintText: null }
}

export function getLayLowReflection(seed: string, month: number, attempt: number, inSolitary = false): string {
  const pool = inSolitary ? SOLITARY_REFLECTIONS : CELL_REFLECTIONS
  return pool[fnv1a32(`${seed}:laylow:${inSolitary ? 'sol' : 'cell'}:${month}:${attempt}`) % pool.length]!
}

export function shouldTriggerCellCheck(seed: string, month: number, attempt: number, inSolitary: boolean): boolean {
  if (inSolitary) return false
  return fnv1a32(`${seed}:cellcheck:${month}:${attempt}`) % 100 < 20
}

export function getCellCheckReply(choice: CellCheckChoice): string {
  return choice === 'pretend'
    ? 'Bạn kéo chăn ngang ngực, thở đều như đang ngủ say. Bước chân dừng trước cửa rồi đi qua.'
    : 'Bạn nín thở lắng nghe tiếng chìa khóa lách cách ngoài hành lang rồi nhỏ dần về cuối dãy.'
}

export function createLayLowActivity(inSolitary: boolean): LayLowState {
  return { kind: 'LAY_LOW', inSolitary, cellCheckActive: false }
}
