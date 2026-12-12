import { prehistoricAmbienceFor, prehistoricCue, prehistoricCueFor, prehistoricCueMix, PREHISTORIC_PATTERN_MIX, type PrehistoricSoundEvent } from './prehistoric-audio.ts'
import type { ClassId } from '../content/characters.ts'
import type { PlayerSignal } from '../domain/player-signal.ts'
import { WildverseAudio, type PlanetBiomeAudio, type Music, type Sfx, type SoundOptions } from './wildverse-audio.ts'

let mixer: WildverseAudio | undefined
let context: Music | undefined
let variant = 0

export function appAudio(): WildverseAudio {
  return mixer ??= new WildverseAudio()
}

export function music(next?: Music): void {
  if (next === context) return
  context = next
  if (next) void mixer?.playMusic(next)
  else mixer?.stopMusic()
}

export function resetSounds(): void { mixer?.resetScene() }
export function pauseSounds(paused: boolean): void { mixer?.setPaused(paused) }
export function sound(id: Sfx, options?: SoundOptions): void { void mixer?.play(id, options) }

const attacks: Record<ClassId, readonly [Sfx, Sfx, Sfx]> = {
  warrior: ['sword-1', 'sword-2', 'sword-special'],
  archer: ['arrow-1', 'arrow-2', 'arrow-special'],
  mage: ['magic-1', 'magic-2', 'magic-special'],
  summoner: ['spirit-1', 'spirit-2', 'spirit-2'],
}

export function playerSound(event: PlayerSignal, number: number, role: ClassId, summon: boolean): void {
  if (!mixer) return
  switch (event.kind) {
    case 'basic':
      sound(attacks[role][variant++ & 1]!, { group: `attack:${number}`, cooldownMs: 110, gain: .48 })
      break
    case 'special':
      if (!summon) sound(attacks[role][2], { group: `special:${number}`, cooldownMs: 180, gain: .52, priority: 2 })
      break
    case 'hurt':
    case 'fall':
    case 'revive':
      sound(event.kind === 'fall' ? 'down' : event.kind, { group: `${event.kind}:${number}`,
        cooldownMs: 220, gain: .6, priority: event.kind === 'hurt' ? 2 : 4 })
      break
  }
}

export function impactSound(heavy: boolean): void {
  if (!mixer) return
  sound(heavy ? 'hit-heavy' : variant++ & 1 ? 'hit-1' : 'hit-2', { group: 'impact', cooldownMs: 85, gain: .38 })
}

/** Only authoritative presentation events should call these helpers. */
export function prehistoricAmbience(mapId?: string): void {
  void mixer?.playAmbience(prehistoricAmbienceFor(mapId))
}

export function prehistoricSound(cue: string, options?: SoundOptions): void {
  const id = prehistoricCue(cue)
  if (id) sound(id, { ...options, ...prehistoricCueMix(id, options) })
}

export function prehistoricHazardSound(kind: string, event: PrehistoricSoundEvent, options?: SoundOptions): void {
  const cue = prehistoricCueFor('hazards', kind, event)
  if (cue) prehistoricSound(cue, { ...(event === 'contact' ? { cooldownMs: 900 } : {}), ...options })
}

export function prehistoricPatternSound(pattern: string, event: PrehistoricSoundEvent, options?: SoundOptions): void {
  const cue = prehistoricCueFor('bossPatterns', pattern, event)
  const mix = event === 'warning' || event === 'fall' || event === 'active' ? PREHISTORIC_PATTERN_MIX[event] : undefined
  if (cue) prehistoricSound(cue, { ...options, ...mix })
}

export function planetAmbience(biome?: string):void {
  void mixer?.playAmbience(biome ? `planet-ambience-${biome as PlanetBiomeAudio}` : undefined)
}
