import { SPECIES, type ClassId, type SpeciesId } from '../content/characters.ts'
import { isRecord } from '../storage.ts'
import { DIRECTIONS, POSES, type ClipPose, type Direction } from './animation.ts'

export const WEAPONS = { warrior: 'sword', archer: 'bow', mage: 'spellbook', summoner: 'scepter' } as const satisfies Record<ClassId, string>
export type Weapon = typeof WEAPONS[ClassId]
export const ANCHORS = ['armor', 'weapon', 'accessory', 'effect'] as const
export type Anchor = typeof ANCHORS[number]

export type Coordinates = [number, number]
export interface ArtworkFrame {
  id: string | number
  pivot?: Coordinates
  anchors: Partial<Record<Anchor, Coordinates>>
  events: string[]
}

export interface Clip {
  texture: string
  fps: number
  scale: number
  frames: ArtworkFrame[]
}

export type ClipSet = Partial<Record<ClipPose, Partial<Record<Direction | 'all', Clip>>>>

export type TextureSpec =
  | { kind: 'sheet'; image: string; width: number; height: number }
  | { kind: 'atlas'; image: string; data: string }

export interface GraphicsManifest {
  textures: Record<string, TextureSpec>
  combatVariants: Partial<Record<SpeciesId, Partial<Record<Weapon, ClipSet>>>>
  bodies: Partial<Record<SpeciesId, ClipSet>>
  weapons: Partial<Record<Weapon, ClipSet>>
  armor: Partial<Record<SpeciesId, ClipSet>>
  accessories: Partial<Record<SpeciesId, ClipSet>>
  effects: Record<string, Clip>
  skillEffects: Record<string, string>
}

const validId = (value: unknown): value is string => typeof value === 'string' && /^[a-z][a-z0-9_-]{0,63}$/.test(value)
const frameName = (value: unknown): value is string => typeof value === 'string' &&
  /^[a-zA-Z0-9_./-]{1,120}$/.test(value) && value !== '__BASE' && !Object.hasOwn(Object.prototype, value)
const validFile = (value: unknown): value is string => typeof value === 'string' &&
  /^[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(value) && !value.startsWith('/') && !value.includes('//')

function bounded(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function dictionary<T>(value: unknown, parse: (entry: unknown, key: string) => T | undefined): Record<string, T> {
  const result: Record<string, T> = Object.create(null)
  if (isRecord(value)) {
    for (const [key, entry] of Object.entries(value)) {
      if (!validId(key)) continue
      const parsed = parse(entry, key)
      if (parsed !== undefined) result[key] = parsed
    }
  }
  return result
}

function point(value: unknown): Coordinates | undefined {
  if (Array.isArray(value) && value.length === 2 && bounded(value[0], -2048, 4096) && bounded(value[1], -2048, 4096)) {
    return [value[0], value[1]]
  }
}

function artworkFrame(value: unknown): ArtworkFrame | undefined {
  if (!isRecord(value)) return
  const { id, pivot, events } = value
  if (!(bounded(id, 0, 65535) && Number.isInteger(id) ||
      frameName(id))) return
  const origin = point(pivot)
  if (pivot !== undefined && !origin) return
  return {
    id, pivot: origin,
    anchors: dictionary(value.anchors, (entry, key) => ANCHORS.some(anchor => anchor === key) ? point(entry) : undefined),
    events: Array.isArray(events) ? [...new Set(events.filter(validId))].slice(0, 8) : [],
  }
}

function readClip(value: unknown): Clip | undefined {
  if (!isRecord(value) || !validId(value.texture) || !bounded(value.fps, 1, 60) ||
      !Array.isArray(value.frames) || value.frames.length < 1 || value.frames.length > 120) return
  const frames = Array.from(value.frames, artworkFrame)
  if (!frames.every((frame): frame is ArtworkFrame => frame !== undefined)) return
  const scale = value.scale ?? 0.5
  if (!bounded(scale, 0.125, 4)) return
  return { texture: value.texture, fps: value.fps, frames, scale }
}

function readSet(value: unknown): ClipSet {
  return dictionary(value, (entry, pose) => POSES.some(name => name === pose && name !== 'downed')
    ? dictionary(entry, (clip, direction) => direction === 'all' || DIRECTIONS.some(name => name === direction)
      ? readClip(clip) : undefined)
    : undefined)
}

function readTexture(value: unknown): TextureSpec | undefined {
  if (!isRecord(value) || !validFile(value.image) || !/\.png$/i.test(value.image)) return
  if (value.kind === 'atlas' && validFile(value.data) && /\.json$/i.test(value.data)) {
    return { kind: 'atlas', image: value.image, data: value.data }
  }
  if (value.kind === 'sheet' && bounded(value.width, 1, 2048) && bounded(value.height, 1, 2048) &&
      Number.isInteger(value.width) && Number.isInteger(value.height)) {
    return { kind: 'sheet', image: value.image, width: value.width, height: value.height }
  }
}

export function readGraphicsManifest(input: unknown): GraphicsManifest | undefined {
  if (!isRecord(input) || input.version !== 1) return
  const speciesSet = (entry: unknown, key: string) => Object.hasOwn(SPECIES, key) ? readSet(entry) : undefined
  return {
    textures: dictionary(input.textures, readTexture),
    combatVariants: dictionary(input.combatVariants, (entry, key) => Object.hasOwn(SPECIES, key)
      ? dictionary(entry, (set, weapon) => Object.values(WEAPONS).some(id => id === weapon) ? readSet(set) : undefined)
      : undefined),
    bodies: dictionary(input.bodies, speciesSet),
    weapons: dictionary(input.weapons, (entry, key) => Object.values(WEAPONS).some(weapon => weapon === key) ? readSet(entry) : undefined),
    armor: dictionary(input.armor, speciesSet),
    accessories: dictionary(input.accessories, speciesSet),
    effects: dictionary(input.effects, readClip),
    skillEffects: dictionary(input.skillEffects, effect => validId(effect) ? effect : undefined),
  }
}

export function clipsFor(set: ClipSet | undefined, pose: ClipPose, direction: Direction): (Clip | undefined)[] {
  return [set?.[pose]?.[direction], set?.[pose]?.all]
}

export function readAtlas(input: unknown) {
  if (!isRecord(input)) return
  const frames = input.frames
  const entries = Array.isArray(frames)
    ? frames.map((frame: unknown) => [isRecord(frame) ? frame.filename : undefined, frame] as const)
    : isRecord(frames) ? Object.entries(frames) : []
  const names = new Set<string>()
  const accepted = []
  for (const [filename, value] of entries) {
    if (!frameName(filename) ||
        names.has(filename) || !isRecord(value) || value.rotated || value.trimmed || !isRecord(value.frame)) continue
    const { x, y, w, h } = value.frame
    if (!bounded(x, 0, 16384) || !bounded(y, 0, 16384) || !bounded(w, 1, 2048) || !bounded(h, 1, 2048) ||
        ![x, y, w, h].every(Number.isInteger)) continue
    names.add(filename)
    accepted.push({ filename, frame: { x, y, w, h } })
  }
  if (accepted.length) return { frames: accepted }
}
