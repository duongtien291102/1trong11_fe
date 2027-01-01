import factsRaw from '../../../entities/game-session/data/facts.json' with { type: 'json' }
import { fnv1a32, mulberry32 } from './atmosphere.ts'

export const ACTIVITY_BONUS_SEC = 20
export const TIMING_TARGET_HITS = 3
export const TIMING_CYCLE_SEC = 1.6
export const TIMING_SOFT_TIMEOUT_SEC = 15
export const TIMING_GREEN_MIN = 0.35
export const TIMING_GREEN_MAX = 0.65
export const TIMING_MISS_DELAY_SEC = 0.8
export const QUIZ_POOL_MIN = 12

interface RawFact { id: string; countryId: string; text: string }
const vnFactText = (id: string, fallback: string) =>
  (factsRaw as RawFact[]).find(f => f.id === id && f.countryId === 'VN')?.text ?? fallback

export interface TimingState {
  kind: 'HARD_LABOR'
  pos: number
  dir: 1 | -1
  hits: number
  elapsedSec: number
  missDelaySec: number
  autoCompleted: boolean
}

export interface QuizPair { id: string; term: string; definition: string }

export interface QuizState {
  kind: 'TRAIN_STUDY'
  pairs: QuizPair[]
  shuffledDefs: { id: string; definition: string }[]
  matchedIds: string[]
  selectedTermId: string | null
  wrongFlash: boolean
}

export type SocializeTopicId = 'family' | 'rumors' | 'daily'

export interface SocializeState {
  kind: 'SOCIALIZE'
  npcId: 'cellmate' | 'cellBoss'
  selectedTopic: SocializeTopicId | null
  replyText: string | null
}

export interface LayLowState {
  kind: 'LAY_LOW'
  inSolitary: boolean
}

export type ActivitySession = TimingState | QuizState | SocializeState | LayLowState

export function createTimingActivity(): TimingState {
  return { kind: 'HARD_LABOR', pos: 0, dir: 1, hits: 0, elapsedSec: 0, missDelaySec: 0, autoCompleted: false }
}

/** Advances timing bar with clamped dt so backgrounding the tab never jumps the cursor. */
export function tickTimingActivity(state: TimingState, rawDt: number): { state: TimingState; completed: boolean } {
  const dt = Math.max(0, Math.min(0.05, rawDt))
  const elapsedSec = state.elapsedSec + dt
  if (elapsedSec >= TIMING_SOFT_TIMEOUT_SEC) {
    return { state: { ...state, elapsedSec, hits: TIMING_TARGET_HITS, autoCompleted: true }, completed: true }
  }
  if (state.missDelaySec > 0) {
    return { state: { ...state, elapsedSec, missDelaySec: Math.max(0, state.missDelaySec - dt) }, completed: false }
  }
  let pos = state.pos + state.dir * (dt / (TIMING_CYCLE_SEC / 2))
  let dir: 1 | -1 = state.dir
  if (pos >= 1) { pos = 1 - (pos - 1); dir = -1 }
  else if (pos <= 0) { pos = -pos; dir = 1 }
  return { state: { ...state, pos: Math.max(0, Math.min(1, pos)), dir, elapsedSec }, completed: false }
}

export function hitTimingActivity(
  state: TimingState,
  reducedMotion = false,
): { state: TimingState; hit: boolean; completed: boolean } {
  if (reducedMotion || (state.missDelaySec <= 0 && state.pos >= TIMING_GREEN_MIN && state.pos <= TIMING_GREEN_MAX)) {
    const hits = state.hits + 1
    return { state: { ...state, hits }, hit: true, completed: hits >= TIMING_TARGET_HITS }
  }
  return { state: { ...state, missDelaySec: TIMING_MISS_DELAY_SEC }, hit: false, completed: false }
}

export const QUIZ_POOL: readonly QuizPair[] = [
  { id: 'FACT_VN_POP_01', term: 'Quy mô 06/2022', definition: vnFactText('FACT_VN_POP_01', '133.986 người (135/100.000 dân).') },
  { id: 'FACT_VN_POP_02', term: 'Tỷ lệ phạm nhân nữ', definition: vnFactText('FACT_VN_POP_02', 'Chiếm 12,1% tổng số người bị giam (2019).') },
  { id: 'FACT_VN_POP_03', term: 'Tỷ lệ tạm giam', definition: vnFactText('FACT_VN_POP_03', 'Tạm giam chờ xét xử ở mức 11,5% (06/2022).') },
  { id: 'FACT_VN_LIFE_01', term: 'Điều 52 gặp thân nhân', definition: vnFactText('FACT_VN_LIFE_01', 'Gặp định kỳ 1 lần/tháng theo Luật THAHS 2019.') },
  { id: 'FACT_VN_LIFE_02', term: 'Tăng quyền lợi thăm gặp', definition: vnFactText('FACT_VN_LIFE_02', 'Cải tạo tốt có thể kéo dài thời gian gặp.') },
  { id: 'FACT_VN_LIFE_03', term: 'Xếp loại chấp hành án', definition: vnFactText('FACT_VN_LIFE_03', 'Định kỳ xếp loại Tốt, Khá, Trung bình, Kém.') },
  { id: 'FACT_VN_LEGAL_01', term: 'Giảm án vs Đặc xá', definition: vnFactText('FACT_VN_LEGAL_01', 'Phân định rạch ròi giữa giảm án và đặc xá.') },
  { id: 'FACT_VN_LEGAL_02', term: 'Điều 63 BLHS 2015', definition: vnFactText('FACT_VN_LEGAL_02', 'Điều kiện thời hạn tối thiểu để xét giảm án.') },
  { id: 'FACT_VN_LEGAL_03', term: 'Điều 43 kỷ luật', definition: vnFactText('FACT_VN_LEGAL_03', 'Quy định giam tại buồng kỷ luật.') },
  { id: 'FACT_VN_REINT_01', term: 'Chuẩn bị tái hòa nhập', definition: vnFactText('FACT_VN_REINT_01', 'Gắn giáo dục, lao động, học nghề trước mãn hạn.') },
  { id: 'FACT_VN_REINT_02', term: 'Quyết định 22/2023', definition: vnFactText('FACT_VN_REINT_02', 'Chính sách vay vốn ưu đãi qua NHCSXH.') },
  { id: 'FACT_VN_REINT_03', term: 'Điều 70 BLHS 2015', definition: vnFactText('FACT_VN_REINT_03', 'Đương nhiên xóa án tích khi đủ điều kiện.') },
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
  return { kind: 'TRAIN_STUDY', pairs, shuffledDefs, matchedIds: [], selectedTermId: null, wrongFlash: false }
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
      state: { ...state, matchedIds, selectedTermId: null, wrongFlash: false },
      matched: true,
      completed: matchedIds.length >= state.pairs.length,
    }
  }
  return { state: { ...state, selectedTermId: null, wrongFlash: true }, matched: false, completed: false }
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

export function createSocializeActivity(npcId: 'cellmate' | 'cellBoss'): SocializeState {
  return { kind: 'SOCIALIZE', npcId, selectedTopic: null, replyText: null }
}

export function createLayLowActivity(inSolitary: boolean): LayLowState {
  return { kind: 'LAY_LOW', inSolitary }
}
