// Playback contract for the verified L07 assets. Keep public file names identical to the source package.
import routes from './prehistoric-routes.json' with { type: 'json' }

export const prehistoricTracks = {
  'prehistoria-valle-helechos': { gain: 0.64, loop: true },
  'prehistoria-pantano-ambar': { gain: 0.64, loop: true },
  'prehistoria-canon-meteoro': { gain: 0.64, loop: true },
  'prehistoria-rio-magmatico': { gain: 0.64, loop: true },
  'prehistoria-trono-prehistoria': { gain: 0.64, loop: true },
  'prehistoria-dimetrodon-alfa': { gain: 0.64, loop: true },
  'prehistoria-anquilosaurio-igneo': { gain: 0.64, loop: true },
  'prehistoria-rey-prehistoria': { gain: 0.64, loop: true },
  'prehistoria-victoria-prehistoria': { gain: 0.64, loop: false },
} as const

export const prehistoricAmbiences = {
  'prehistoria-amb-valle': { gain: 0.32, loop: true },
  'prehistoria-amb-pantano': { gain: 0.32, loop: true },
  'prehistoria-amb-canon': { gain: 0.32, loop: true },
  'prehistoria-amb-caldera': { gain: 0.32, loop: true },
  'prehistoria-amb-santuario': { gain: 0.32, loop: true },
} as const

export const prehistoricSounds = {
  'prehistoria-raptor-call': { gain: 0.55, priority: 1 },
  'prehistoria-raptor-bite': { gain: 0.55, priority: 1 },
  'prehistoria-raptor-step': { gain: 0.55, priority: 1 },
  'prehistoria-dilo-warning': { gain: 0.75, priority: 4 },
  'prehistoria-dilo-spit': { gain: 0.55, priority: 1 },
  'prehistoria-dilo-impact': { gain: 0.75, priority: 2 },
  'prehistoria-pteranodon-call': { gain: 0.55, priority: 1 },
  'prehistoria-pteranodon-wing': { gain: 0.55, priority: 1 },
  'prehistoria-nest-heal': { gain: 0.55, priority: 1 },
  'prehistoria-nest-hatch': { gain: 0.55, priority: 1 },
  'prehistoria-triceratops-warning': { gain: 0.75, priority: 4 },
  'prehistoria-triceratops-charge': { gain: 0.55, priority: 1 },
  'prehistoria-triceratops-impact': { gain: 0.75, priority: 2 },
  'prehistoria-dimetrodon-roar-warning': { gain: 0.75, priority: 4 },
  'prehistoria-dimetrodon-bite': { gain: 0.75, priority: 2 },
  'prehistoria-dimetrodon-roar': { gain: 0.75, priority: 2 },
  'prehistoria-ankylo-warning': { gain: 0.75, priority: 4 },
  'prehistoria-ankylo-tail': { gain: 0.75, priority: 2 },
  'prehistoria-ankylo-magma': { gain: 0.75, priority: 2 },
  'prehistoria-rex-roar': { gain: 0.75, priority: 4 },
  'prehistoria-rex-bite': { gain: 0.75, priority: 2 },
  'prehistoria-rex-tail': { gain: 0.75, priority: 2 },
  'prehistoria-rex-quake': { gain: 0.75, priority: 2 },
  'prehistoria-rex-phase-two': { gain: 0.75, priority: 5 },
  'prehistoria-herd-warning': { gain: 0.75, priority: 4 },
  'prehistoria-herd-steps': { gain: 0.45, priority: 3 },
  'prehistoria-herd-impact': { gain: 0.75, priority: 2 },
  'prehistoria-meteor-warning': { gain: 0.75, priority: 4 },
  'prehistoria-meteor-fall': { gain: 0.55, priority: 1 },
  'prehistoria-meteor-impact': { gain: 0.75, priority: 4 },
  'prehistoria-falling-rocks-warning': { gain: 0.75, priority: 4 },
  'prehistoria-falling-rocks-impact': { gain: 0.75, priority: 2 },
  'prehistoria-lava-contact': { gain: 0.55, priority: 1 },
  'prehistoria-lava-splash': { gain: 0.55, priority: 1 },
  'prehistoria-magma-geyser-warning': { gain: 0.75, priority: 4 },
  'prehistoria-magma-geyser-impact': { gain: 0.75, priority: 2 },
  'prehistoria-amber-resin': { gain: 0.55, priority: 1 },
  'prehistoria-mud-burst-warning': { gain: 0.75, priority: 4 },
  'prehistoria-mud-burst-impact': { gain: 0.75, priority: 2 },
  'prehistoria-lava-cracks-warning': { gain: 0.75, priority: 4 },
  'prehistoria-lava-cracks-impact': { gain: 0.75, priority: 2 },
  'prehistoria-obsidian-execute': { gain: 0.55, priority: 1 },
  'prehistoria-titan-long-shot': { gain: 0.55, priority: 1 },
  'prehistoria-cataclysm-resonance': { gain: 0.55, priority: 1 },
  'prehistoria-brood-awakening': { gain: 0.55, priority: 1 },
  'prehistoria-checkpoint': { gain: 0.55, priority: 1 },
  'prehistoria-chest-open': { gain: 0.55, priority: 1 },
  'prehistoria-portal-open': { gain: 0.55, priority: 1 },
  'prehistoria-legendary-pickup': { gain: 0.55, priority: 3 },
  'prehistoria-mastery-earned': { gain: 0.55, priority: 3 },
  'prehistoria-nest-damage': { gain: 0.55, priority: 1 },
  'prehistoria-nest-wave': { gain: 0.55, priority: 1 },
  'prehistoria-boss-defeat': { gain: 0.55, priority: 3 },
  'prehistoria-heavy-step': { gain: 0.55, priority: 1 },
} as const

export type PrehistoricMusic = keyof typeof prehistoricTracks
export type PrehistoricAmbience = keyof typeof prehistoricAmbiences
export type PrehistoricSfx = keyof typeof prehistoricSounds
export type PrehistoricSoundEvent = 'warning' | 'active' | 'hit' | 'fall' | 'contact'

const get = <T>(table: Readonly<Record<string, T>>, key: string): T | undefined =>
  Object.hasOwn(table, key) ? table[key] : undefined

function phaseRoute(mapId: string) {
  // A separate challenge reuses the throne layout, but may fight each miniboss.
  const phase = mapId === 'prehistoria-reto-dominio'
    ? 'prehistoria-fase-5'
    : /^(prehistoria-fase-[1-5])(?:-veteran|-heroic|-legendary)?$/.exec(mapId)?.[1]
  return phase ? get(routes.phaseRoutes, phase) : undefined
}

export const PREHISTORIC_VICTORY_MUSIC = 'prehistoria-victoria-prehistoria' satisfies PrehistoricMusic

export function prehistoricMusic(mapId: string, boss: boolean | string): PrehistoricMusic | undefined {
  const phase = phaseRoute(mapId)
  const encounter = typeof boss === 'string' ? get(routes.bossMusic, boss) : undefined
  return phase ? `prehistoria-${encounter ?? (boss && phase.bossMusic || phase.music)}` as PrehistoricMusic : undefined
}

export function prehistoricAmbienceFor(mapId?: string): PrehistoricAmbience | undefined {
  const phase = mapId && phaseRoute(mapId)
  return phase ? `prehistoria-${phase.ambience}` as PrehistoricAmbience : undefined
}

export function prehistoricCue(cue: string): PrehistoricSfx | undefined {
  const id = `prehistoria-${cue}`
  return Object.hasOwn(prehistoricSounds, id) ? id as PrehistoricSfx : undefined
}

export function prehistoricCueFor(
  kind: 'hazards' | 'bossPatterns', id: string, event: PrehistoricSoundEvent,
): string | undefined {
  const route = get<Readonly<Partial<Record<PrehistoricSoundEvent, string>>>>(routes[kind], id)
  return route?.[event]
}

export function prehistoricAudioFile(path: string): string | undefined {
  const match = /^(music|ambience|sfx)\/(prehistoria-[a-z0-9-]+)\.ogg$/.exec(path)
  if (!match) return
  const [, kind, id] = match
  const catalog = kind === 'music' ? prehistoricTracks : kind === 'ambience' ? prehistoricAmbiences : prehistoricSounds
  if (Object.hasOwn(catalog, id!)) return `prehistoria/${kind}/${id!.slice('prehistoria-'.length)}.ogg`
}

/** Explicit layers: danger cues can replace impact voices, never the reverse. */
export const PREHISTORIC_PATTERN_MIX = {
  warning: { priority: 5, gain: .84 },
  fall: { priority: 2, gain: .48 },
  active: { priority: 3, gain: .39 },
} as const

export function prehistoricCueMix(id: PrehistoricSfx, options: { priority?: number; gain?: number } = {}) {
  const cue = prehistoricSounds[id]
  const warning = id.endsWith('-warning') || id === 'prehistoria-rex-roar' || id === 'prehistoria-rex-phase-two'
  return warning
    ? { gain: Math.max(cue.gain, options.gain ?? 0), priority: Math.max(cue.priority, options.priority ?? 0) }
    : { gain: options.gain ?? cue.gain, priority: options.priority ?? cue.priority }
}
