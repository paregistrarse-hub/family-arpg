import Phaser from 'phaser'
import { portraitPixels, type ClassId, type SpeciesId } from '../content/characters.ts'
import { provisionalDuration, type ClipPose, type Direction } from './animation.ts'
import type { PreviewOptions } from './preview.ts'
import { clipsFor, readAtlas, readGraphicsManifest, WEAPONS, type Clip, type ClipSet, type GraphicsManifest } from './manifest.ts'

export type GraphicsMode = 'provisional' | 'final'
type Outfit = { species: SpeciesId; role: ClassId }
export interface LoadedClip extends Clip {
  key: string
  duration: number
}

const ROOT = 'art/characters/'
const MANIFEST = 'wildverse-character-manifest'
const jsonXhr = { timeout: 5000, responseType: 'text' } as const
const imageXhr = { timeout: 5000, responseType: 'blob' } as const
export const projectileEffects: Readonly<Record<string, string>> = {
  'quick-arrow': 'basic-bow', 'magic-bolt': 'basic-spellbook', 'spirit-spell': 'basic-scepter',
}
const characterEffects: Readonly<Record<string, string>> = {
  hurt: 'hurt-impact', revive: 'revive-glow', celebrate: 'celebrate-stars',
}
const textureKey = (id: string) => `wildverse-art-${id}`

// ArenaScene and the graphic laboratory share the cache for the lifetime of one Phaser.Game.
export class CharacterResources {
  private manifest?: GraphicsManifest
  private requested = new Set<string>()
  private base?: URL
  private prepared = new WeakMap<Phaser.Textures.Texture, WeakMap<Clip, LoadedClip | null>>()

  constructor(private scene: Phaser.Scene) {}

  get effects(): string[] { return Object.keys(this.manifest?.effects ?? {}) }

  preload(outfits: readonly Outfit[], preview?: PreviewOptions, mode: GraphicsMode = 'final'): void {
    const load = this.scene.load
    load.maxRetries = 0
    this.base ??= new URL(ROOT, document.baseURI)
    const pending: (() => void)[] = []
    function json(key: string, url: string, receive: (data: unknown) => void): void {
      const event = `filecomplete-json-${key}`
      const complete = (_key: string, _type: string, data: unknown) => {
        try {
          receive(data)
        } finally {
          // Consumers keep normalized clip/atlas data. Release the loader's raw JSON copy.
          load.scene.cache.json.remove(key)
        }
      }
      load.once(event, complete)
      pending.push(() => load.off(event, complete))
      load.json({ key, url, xhrSettings: jsonXhr })
    }
    const queue = () => {
      const data = this.manifest
      if (!data) return
      const desired = new Set<string>()
      const add = (clip?: Clip) => { if (clip) desired.add(clip.texture) }
      if (mode === 'final') {
        for (const outfit of preview ? [...outfits, preview] : outfits) {
          const { species, role } = outfit
          const bodies = data.bodies[species]
          for (const directions of Object.values(bodies ?? {})) for (const clip of Object.values(directions)) add(clip)
          for (const set of [data.weapons[WEAPONS[role]], data.armor[species], data.accessories[species]]) {
            for (const directions of Object.values(set ?? {})) for (const clip of Object.values(directions)) add(clip)
          }
        }
        for (const id of [...Object.values(data.skillEffects), ...Object.values(projectileEffects), ...Object.values(characterEffects)]) {
          add(data.effects[id])
        }
        if (preview?.reference && (preview.pose === 'basic' || preview.pose === 'special')) {
          add(data.combatVariants[preview.species]?.[WEAPONS[preview.role]]?.[preview.pose]?.[preview.direction])
        }
        if (preview?.effect) add(data.effects[preview.effect])
      }
      for (const id of this.requested) {
        if (desired.has(id)) continue
        this.requested.delete(id)
        const key = textureKey(id)
        if (this.scene.textures.exists(key)) this.scene.textures.remove(key)
        this.scene.cache.json.remove(`${key}-atlas-data`)
      }
      for (const id of desired) {
        const entry = data.textures[id]
        const key = textureKey(id)
        if (!entry || this.requested.has(id)) continue
        this.requested.add(id)
        const image = new URL(entry.image, this.base).href
        if (entry.kind === 'sheet') {
          load.spritesheet({ key, url: image, frameConfig: { frameWidth: entry.width, frameHeight: entry.height }, xhrSettings: imageXhr })
        } else {
          json(`${key}-atlas-data`, new URL(entry.data, this.base).href, raw => {
            const atlas = readAtlas(raw)
            if (atlas) load.atlas(key, image, atlas, imageXhr)
          })
        }
      }
    }
    if (!this.manifest) {
      json(MANIFEST, new URL('manifest.json', this.base).href, data => {
        this.manifest = readGraphicsManifest(data)
        queue()
      })
    } else queue()
    load.once(Phaser.Loader.Events.COMPLETE, () => {
      for (const remove of pending) remove()
      // Only a loaded texture is reusable on restart. Failed requests can be queued again.
      for (const id of this.requested) if (!this.scene.textures.exists(textureKey(id))) this.requested.delete(id)
    })
  }

  fallback(species: SpeciesId, color: string): string {
    const key = `wildverse-portrait-${species}-${color}`
    if (this.scene.textures.exists(key)) return key
    const texture = this.scene.textures.createCanvas(key, 20, 20)
    if (!texture) return '__MISSING'
    const context = texture.getContext()
    portraitPixels(species, color, (x, y, fill) => {
      context.fillStyle = fill
      context.fillRect(x * 2, y * 2, 2, 2)
    })
    texture.refresh()
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
    return key
  }

  resolve(outfit: Outfit, pose: ClipPose, direction: Direction, reference = false) {
    const data = this.manifest
    const layer = (set: ClipSet | undefined) => {
      const [facing, shared] = clipsFor(set, pose, direction)
      return this.clip(facing) ?? this.clip(shared)
    }
    const variants = data?.combatVariants[outfit.species]?.[WEAPONS[outfit.role]]
    const composed = reference && this.clip(variants?.[pose]?.[direction])
    if (composed) return { body: composed, mirror: false, fallback: false, composed: true, modular: false, armor: undefined, weapon: undefined, accessory: undefined }
    const bodies = data?.bodies[outfit.species]
    const requested = layer(bodies)
    // If a standing strip failed to load, keep the same approved character on
    // screen. Prefer an idle facing, then hold a single frame of its walk.
    const fallback = requested ? undefined : this.clip(bodies?.idle?.[direction]) ?? this.clip(bodies?.idle?.all) ??
      this.clip(bodies?.idle?.east) ?? this.clip(bodies?.idle?.west) ??
      this.clip(bodies?.move?.[direction]) ?? this.clip(bodies?.move?.north) ?? this.clip(bodies?.move?.south)
    const body = requested ?? (fallback && { ...fallback, frames: [fallback.frames[0]!], duration: provisionalDuration[pose] })
    if (!body) return
    return {
      body, mirror: direction === 'west' && requested?.key === textureKey(bodies?.[pose]?.all?.texture ?? ''),
      fallback: !requested, composed: false, modular: Boolean(variants && (pose === 'basic' || pose === 'special')),
      armor: layer(data?.armor[outfit.species]),
      weapon: layer(data?.weapons[WEAPONS[outfit.role]]),
      accessory: layer(data?.accessories[outfit.species]),
    }
  }

  namedEffect(id: string): LoadedClip | undefined { return this.clip(this.manifest?.effects[id]) }

  actionEffect(action: string): LoadedClip | undefined {
    const id = characterEffects[action]
    return id ? this.namedEffect(id) : undefined
  }

  effect(skill: string): LoadedClip | undefined {
    const id = this.manifest?.skillEffects[skill]
    return id ? this.clip(this.manifest?.effects[id]) : undefined
  }

  private clip(clip: Clip | undefined): LoadedClip | undefined {
    if (!clip) return
    const key = textureKey(clip.texture)
    const manager = this.scene.textures
    if (!manager.exists(key)) return
    const texture = manager.get(key)
    let prepared = this.prepared.get(texture)
    if (!prepared) {
      prepared = new WeakMap()
      this.prepared.set(texture, prepared)
    }
    const entry = prepared.get(clip)
    if (entry !== undefined) return entry ?? undefined
    const loaded = clip.frames.every(({ id }) => {
      if (!texture.has(String(id))) return false
      const frame = texture.get(String(id))
      return frame.cutX + frame.cutWidth <= frame.source.width && frame.cutY + frame.cutHeight <= frame.source.height
    })
      ? { ...clip, key, duration: clip.frames.length * 1000 / clip.fps } : undefined
    if (loaded) texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
    prepared.set(clip, loaded ?? null)
    return loaded
  }
}
