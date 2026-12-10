import { candyCue, candyMusic, candySfx } from './candy-audio.ts'
import type { waterMusicIds, waterSoundIds } from '../content/water/assets.ts'

/** Standalone Wildverse audio mixer. Connect to game events, never to raw held buttons. */
export type DesertMusic = `desert-${'dunes' | 'oasis' | 'necropolis' | 'hive' | 'temple' | 'boss'}`
export type DesertSfx = `desert-${'ant' | 'checkpoint' | 'chest' | 'dart' | 'guardian-strike' | 'guardian-warning' | 'mummy-heal' | 'mummy-summon' | 'pharaoh-storm' | 'pharaoh-warning' | 'poison-hit' | 'poison-shot' | 'portal' | 'queen-swarm' | 'queen-warning' | 'quicksand' | 'sandstorm-warning' | 'sandstorm' | 'scarab-charge' | 'spikes-warning' | 'spikes' | 'sun-strike'}`
export type Music = keyof typeof candyMusic | DesertMusic | 'village' | 'forest' | 'boss' | typeof waterMusicIds[number]
export type AudioBus = 'master' | 'music' | 'sfx'
export type Sfx = keyof typeof candySfx | DesertSfx | 'sword-1' | 'sword-2' | 'sword-special' | 'arrow-1' | 'arrow-2' | 'arrow-special' |
  'magic-1' | 'magic-2' | 'magic-special' | 'spirit-1' | 'spirit-2' | 'summon' |
  'hit-1' | 'hit-2' | 'hit-heavy' | 'hurt' | 'down' | 'revive' | 'wolf-attack' | 'plant-shot' |
  'shaman-heal' | 'ent-charge' | 'boss-warning' | 'boss-impact' | 'pickup' | 'rare-drop' | 'legendary-drop' |
  'chest' | 'checkpoint' | 'level-up' | 'victory' | 'defeat' | 'ui-focus' | 'ui-confirm' | 'ui-back' |
  'ui-denied' | 'equip' | 'trade' | 'destroy' | 'portal' | typeof waterSoundIds[number]
export type AudioSettings = Record<AudioBus, number> & { muted: boolean }
const DEFAULTS: AudioSettings = { master: .8, music: .32, sfx: .65, muted: false }
const KEY = 'wildverse.audio.v1'
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const MAX_VOICES = 14
const CACHE_LIMIT = 48
const COMMON: readonly Sfx[] = ['ui-confirm', 'ui-focus', 'ui-back', 'hurt', 'hit-1', 'hit-2',
  'sword-1', 'arrow-1', 'magic-1', 'spirit-1']
function readSettings(): AudioSettings {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    const result = { ...DEFAULTS }
    for (const bus of ['master', 'music', 'sfx'] as const) if (typeof stored[bus] === 'number' && Number.isFinite(stored[bus])) result[bus] = clamp(stored[bus])
    if (typeof stored.muted === 'boolean') result.muted = stored.muted
    return result
  } catch { return { ...DEFAULTS } }
}
interface Voice { source: AudioBufferSourceNode; gain: GainNode; pan?: StereoPannerNode; priority: number }
export interface SoundOptions { group?: string; cooldownMs?: number; gain?: number; pan?: number; priority?: number; varyPitch?: boolean }
export class WildverseAudio {
  private context?: AudioContext
  private master?: GainNode
  private musicBus?: GainNode
  private sfxBus?: GainNode
  private track?: { name: Music; source: AudioBufferSourceNode; gain: GainNode }
  private fading?: AudioBufferSourceNode
  private desired?: Music
  private musicGeneration = 0
  private sceneGeneration = 0
  private loading = new Map<string, Promise<AudioBuffer | undefined>>()
  private buffers = new Map<string, AudioBuffer>()
  private voices = new Set<Voice>()
  private cooldown = new Map<string, number>()
  private paused = false
  private hidden = false
  private disposed = false
  private warmed = false
  private settings = readSettings()
  private readonly base: URL
  constructor(base = new URL('audio/wildverse/', document.baseURI)) { this.base = base }
  get running(): boolean { return this.context?.state === 'running' && !this.hidden }
  get activeVoices(): number { return this.voices.size }
  get values(): Readonly<AudioSettings> { return { ...this.settings } }
  /** Invoke inside an actual keyboard, pointer, or supported browser activation gesture. */
  async unlock(): Promise<boolean> {
    if (this.disposed || this.hidden) return false
    try {
      if (!this.context) {
        const ctx = new AudioContext()
        this.context = ctx
        this.master = ctx.createGain(); this.musicBus = ctx.createGain(); this.sfxBus = ctx.createGain()
        const limiter = ctx.createDynamicsCompressor()
        limiter.threshold.value = -12; limiter.knee.value = 15; limiter.ratio.value = 4
        limiter.attack.value = .008; limiter.release.value = .16
        this.musicBus.connect(this.master); this.sfxBus.connect(this.master)
        this.master.connect(limiter); limiter.connect(ctx.destination)
        this.applyMix(true)
      }
      if (this.context.state !== 'running') await this.context.resume()
      if (this.context.state !== 'running') return false
      this.warmCommon()
      if (this.desired && this.track?.name !== this.desired) void this.playMusic(this.desired)
      return true
    } catch { return false } // Audio failures must never block the game.
  }
  setSettings(patch: Partial<AudioSettings>): void {
    const wasMuted = this.settings.muted
    const hadEffects = this.effectsAudible
    for (const bus of ['master','music','sfx'] as const) {
      const value = patch[bus]
      if (typeof value === 'number' && Number.isFinite(value)) this.settings[bus] = clamp(value)
    }
    if (typeof patch.muted === 'boolean') this.settings.muted = patch.muted
    try { localStorage.setItem(KEY, JSON.stringify(this.settings)) } catch { /* no storage permission */ }
    this.applyMix()
    if (hadEffects && !this.effectsAudible) {
      this.sceneGeneration++
      this.stopVoices()
    }
    if (this.settings.muted && !wasMuted) {
      const desired = this.desired
      this.stopMusic()
      this.desired = desired
    } else if (wasMuted && !this.settings.muted) {
      this.warmCommon()
      if (this.desired) void this.playMusic(this.desired)
    }
  }
  private applyMix(immediate = false): void {
    if (!this.context || !this.master || !this.musicBus || !this.sfxBus) return
    const time = this.context.currentTime
    for (const [node, value] of [[this.master, this.settings.muted ? 0 : this.settings.master], [this.musicBus, this.settings.music * (this.paused ? .35 : 1)], [this.sfxBus, this.settings.sfx]] as const) {
      node.gain.cancelScheduledValues(time)
      if (immediate) node.gain.setValueAtTime(value, time)
      else node.gain.setTargetAtTime(value, time, .035)
    }
  }
  private async getBuffer(path: string): Promise<AudioBuffer | undefined> {
    const cached = this.buffers.get(path)
    if (cached) return cached
    const prior = this.loading.get(path)
    if (prior) return prior
    const ctx = this.context
    if (!ctx || this.disposed) return
    const job = (async () => {
      try {
        const match = /^(music|sfx)\/(candy-[a-z0-9-]+)\.ogg$/.exec(path)
        const assets: Readonly<Record<string, string>> = match?.[1] === 'music' ? candyMusic : candySfx
        const response = await fetch((match && assets[match[2]!]) || new URL(path, this.base))
        if (!response.ok) return
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
        if (this.disposed) return
        if (path.startsWith('music/') && path !== `music/${this.desired}.ogg`) return
        if (path.startsWith('music/')) for (const key of this.buffers.keys()) if (key.startsWith('music/') && key !== path) this.buffers.delete(key)
        if (this.buffers.size >= CACHE_LIMIT) this.buffers.delete(this.buffers.keys().next().value!)
        this.buffers.set(path, buffer)
        return buffer
      } catch { return undefined } finally { this.loading.delete(path) }
    })()
    this.loading.set(path, job)
    return job
  }
  private warmCommon(): void {
    if (this.warmed || !this.running || this.settings.muted) return
    this.warmed = true
    void (async () => {
      for (let i = 0; i < COMMON.length && !this.disposed && !this.settings.muted; i += 3) {
        await Promise.all(COMMON.slice(i, i + 3).map(id => this.getBuffer(`sfx/${id}.ogg`)))
      }
    })()
  }
  async playMusic(name: Music): Promise<void> {
    this.desired = name
    const ctx = this.context
    if (!ctx || !this.running || this.disposed || !this.musicBus || this.settings.muted) return
    const revision = ++this.musicGeneration
    if (this.track?.name === name) return
    const buffer = await this.getBuffer(`music/${name}.ogg`)
    if (!buffer || this.disposed || revision !== this.musicGeneration || !this.running) return
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    source.buffer = buffer; source.loop = true; source.loopStart = 0; source.loopEnd = buffer.duration
    source.connect(gain); gain.connect(this.musicBus)
    const now = ctx.currentTime
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(1, now + .65)
    const previous = this.track
    this.track = { name, source, gain }
    source.onended = () => {
      if (this.fading === source) this.fading = undefined
      source.disconnect()
      gain.disconnect()
    }
    source.start()
    if (previous) {
      if (this.fading) try { this.fading.stop() } catch { /* already stopped */ }
      this.fading = previous.source
      previous.gain.gain.cancelScheduledValues(now)
      previous.gain.gain.setTargetAtTime(0, now, .15)
      try { previous.source.stop(now + .7) } catch { /* already stopped */ }
    }
  }
  stopMusic(): void {
    this.desired = undefined; this.musicGeneration++
    const track = this.track, ctx = this.context
    this.track = undefined
    if (!track || !ctx) return
    if (this.fading) try { this.fading.stop() } catch { /* already stopped */ }
    this.fading = track.source
    const now = ctx.currentTime
    track.gain.gain.cancelScheduledValues(now); track.gain.gain.setTargetAtTime(0, now, .06)
    try { track.source.stop(now + .3) } catch { /* already stopped */ }
  }
  setPaused(paused: boolean): void {
    if (this.paused === paused) return
    this.paused = paused
    if (paused) { this.sceneGeneration++; this.stopVoices() }
    this.applyMix()
  }
  async setHidden(hidden: boolean): Promise<void> {
    if (this.hidden === hidden) return
    this.hidden = hidden
    if (!this.context || this.disposed) return
    try {
      if (hidden) { this.sceneGeneration++; this.stopVoices(); await this.context.suspend() }
      else { await this.context.resume(); if (this.desired && this.track?.name !== this.desired) await this.playMusic(this.desired) }
    } catch { /* browser may require a new gesture */ }
  }
  private stopVoices(): void { for (const v of this.voices) { try { v.source.stop() } catch {} }; this.voices.clear() }
  private get effectsAudible(): boolean { return !this.settings.muted && this.settings.sfx > 0 && this.settings.master > 0 }
  /** Returns silently if audio is not enabled. No stale SFX are queued across scene changes. */
  async play(id: Sfx, options: SoundOptions = {}): Promise<void> {
    const balance=candyCue(id)
    if(balance)options={...options,...balance}
    const ctx = this.context
    if (!ctx || !this.running || !this.sfxBus || !this.effectsAudible || this.disposed) return
    const group = options.group ?? id, now = performance.now(), interval = options.cooldownMs ?? 90
    if (now < (this.cooldown.get(group) ?? 0)) return
    if (this.cooldown.size > 256) this.cooldown.clear()
    this.cooldown.set(group, now + interval)
    const generation = this.sceneGeneration
    const buffer = await this.getBuffer(`sfx/${id}.ogg`)
    if (generation !== this.sceneGeneration || !buffer || this.disposed || !this.running || !this.effectsAudible || performance.now() - now > ((options.priority ?? 1) >= 3 ? 850 : 250)) return
    const priority = options.priority ?? 1
    if (this.voices.size >= MAX_VOICES) {
      const low = [...this.voices].sort((a,b) => a.priority-b.priority)[0]
      if (!low || low.priority >= priority) return
      try { low.source.stop() } catch {}; this.voices.delete(low)
    }
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    const pan = typeof options.pan === 'number' ? ctx.createStereoPanner() : undefined
    source.buffer = buffer; source.playbackRate.value = options.varyPitch ? .95 + (now % 101) / 1010 : 1
    gain.gain.value = clamp(options.gain ?? .75)
    source.connect(gain)
    if (pan) { pan.pan.value = Math.max(-1,Math.min(1,options.pan!)); gain.connect(pan); pan.connect(this.sfxBus) }
    else gain.connect(this.sfxBus)
    const voice = { source, gain, pan, priority }; this.voices.add(voice)
    source.onended = () => { this.voices.delete(voice); source.disconnect(); gain.disconnect(); pan?.disconnect() }
    source.start()
  }
  /** Stop existing and in-flight sounds when switching scenes, without resetting preferences. */
  resetScene(): void { this.sceneGeneration++; this.stopVoices(); this.cooldown.clear() }
  dispose(): void { this.disposed = true; this.stopMusic(); this.stopVoices(); this.buffers.clear(); this.loading.clear(); void this.context?.close().catch(() => {}) }
}
