import type { ZoneId } from './mapVn'

export const AUDIO_PREF_KEY = 'prison_sim_2d_audio_v1'

export function readAudioPref(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(AUDIO_PREF_KEY) === '1'
  } catch {
    return false
  }
}

export function saveAudioPref(enabled: boolean): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(AUDIO_PREF_KEY, enabled ? '1' : '0')
  } catch {
    // ignore storage errors
  }
}

export type FeedbackSoundKind = 'hit' | 'perfect' | 'miss' | 'complete'

const ZONE_PROFILE: Record<ZoneId, { freq: number; gain: number; q: number; type: BiquadFilterType }> = {
  WORKSHOP: { freq: 520, gain: 0.032, q: 2.2, type: 'bandpass' },
  COURTYARD: { freq: 320, gain: 0.025, q: 0.8, type: 'lowpass' },
  SOLITARY: { freq: 110, gain: 0.028, q: 3.0, type: 'lowpass' },
  CANTEEN: { freq: 680, gain: 0.026, q: 1.2, type: 'bandpass' },
  WARD_NORTH: { freq: 200, gain: 0.016, q: 1.5, type: 'lowpass' },
  VISITATION: { freq: 380, gain: 0.018, q: 1.0, type: 'lowpass' },
  LIBRARY: { freq: 220, gain: 0.012, q: 1.5, type: 'lowpass' },
  CELL_BLOCK: { freq: 180, gain: 0.015, q: 1.8, type: 'lowpass' },
  INFIRMARY_ALLEY: { freq: 260, gain: 0.018, q: 2.0, type: 'bandpass' },
}

export class AmbientAudioEngine {
  private ctx: AudioContext | null = null
  private filter: BiquadFilterNode | null = null
  private masterGain: GainNode | null = null
  private noiseSource: AudioBufferSourceNode | null = null
  private enabled = false
  private paused = false
  private zone: ZoneId = 'CELL_BLOCK'
  private zoneTimer: number | undefined

  constructor(initialEnabled = readAudioPref()) {
    this.enabled = initialEnabled
  }

  private ensureGraph(): boolean {
    if (typeof window === 'undefined') return false
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return false
    if (this.ctx) return true
    try {
      const ctx = new AudioCtx()
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

      const src = ctx.createBufferSource()
      src.buffer = buf
      src.loop = true

      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()
      gain.gain.value = 0

      src.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      src.start()

      this.ctx = ctx
      this.noiseSource = src
      this.filter = filter
      this.masterGain = gain
      return true
    } catch {
      return false
    }
  }

  private applyTarget() {
    if (!this.ctx || !this.filter || !this.masterGain) return
    const now = this.ctx.currentTime
    const p = ZONE_PROFILE[this.zone]
    this.filter.type = p.type
    this.filter.frequency.setTargetAtTime(p.freq, now, 0.25)
    this.filter.Q.setTargetAtTime(p.q, now, 0.25)
    const targetGain = this.enabled && !this.paused ? p.gain : 0
    this.masterGain.gain.setTargetAtTime(targetGain, now, 0.25)
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled
    saveAudioPref(enabled)
    if (enabled && this.ensureGraph() && this.ctx?.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
    this.applyTarget()
  }

  setZone(zone: ZoneId) {
    if (this.zone === zone) return
    if (typeof window !== 'undefined' && this.zoneTimer !== undefined) {
      window.clearTimeout(this.zoneTimer)
    }
    if (typeof window === 'undefined') {
      this.zone = zone
      if (this.enabled) this.applyTarget()
      return
    }
    // Debounce 500ms so walking across doorways does not flutter ambient crossfades.
    this.zoneTimer = window.setTimeout(() => {
      this.zoneTimer = undefined
      this.zone = zone
      if (this.enabled) this.applyTarget()
    }, 500)
  }

  playFeedback(kind: boolean | FeedbackSoundKind, comboStep = 0) {
    if (!this.enabled || this.paused) return
    const created = !this.ctx
    if (!this.ensureGraph() || !this.ctx) return
    if (created) this.applyTarget()
    const resolved: FeedbackSoundKind = typeof kind === 'boolean' ? (kind ? 'hit' : 'miss') : kind
    try {
      const now = this.ctx.currentTime
      const playTone = (type: OscillatorType, freq: number, startOffset: number, dur: number, vol = 0.04) => {
        if (!this.ctx) return
        const osc = this.ctx.createOscillator()
        const gain = this.ctx.createGain()
        osc.type = type
        osc.frequency.setValueAtTime(freq, now + startOffset)
        gain.gain.setValueAtTime(vol, now + startOffset)
        gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur)
        osc.connect(gain)
        gain.connect(this.ctx.destination)
        osc.start(now + startOffset)
        osc.stop(now + startOffset + dur + 0.01)
      }
      if (resolved === 'hit') {
        playTone('triangle', 520 + Math.max(0, comboStep) * 90, 0, 0.08, 0.04)
      } else if (resolved === 'perfect' || resolved === 'complete') {
        playTone('triangle', 660, 0, 0.08, 0.045)
        playTone('triangle', 880, 0.06, 0.1, 0.045)
      } else {
        playTone('sawtooth', 180, 0, 0.09, 0.035)
      }
    } catch { /* ignore autoplay restriction */ }
  }

  unlock() {
    if (!this.enabled || this.paused) return
    if (this.ensureGraph() && this.ctx?.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
    this.applyTarget()
  }

  setPaused(paused: boolean) {
    this.paused = paused
    if (!paused && this.enabled && this.ctx?.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
    this.applyTarget()
  }

  isEnabled(): boolean {
    return this.enabled
  }

  dispose() {
    if (typeof window !== 'undefined' && this.zoneTimer !== undefined) {
      window.clearTimeout(this.zoneTimer)
      this.zoneTimer = undefined
    }
    try { this.noiseSource?.stop() } catch { /* already stopped */ }
    try { void this.ctx?.close() } catch { /* ignore */ }
    this.noiseSource = null
    this.filter = null
    this.masterGain = null
    this.ctx = null
  }
}
