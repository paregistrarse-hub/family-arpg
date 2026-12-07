import Phaser from 'phaser'
import { portraitPixels, type ClassId, type SpeciesId } from '../content/characters.ts'
import type { ClipPose, Direction } from './animation.ts'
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
const textureKey = (id: string) => `wildverse-art-${id}`

// ArenaScene and the graphic laboratory share the cache for the lifetime of one Phaser.Game.
export class CharacterResources {
  private manifest?: GraphicsManifest
  private queued = false
  private prepared = new WeakMap<Clip, LoadedClip | null>()

  constructor(private scene: Phaser.Scene) {}

  preload(): void {
    if (this.queued) return
    this.queued = true
    const load = this.scene.load
    load.maxRetries = 0
    const base = new URL(ROOT, document.baseURI)
    const pending: (() => void)[] = []
    function json(key: string, url: string, receive: (data: unknown) => void): void {
      const event = `filecomplete-json-${key}`
      const complete = (_key: string, _type: string, data: unknown) => receive(data)
      load.once(event, complete)
      pending.push(() => load.off(event, complete))
      load.json({ key, url, xhrSettings: jsonXhr })
    }
    load.once(Phaser.Loader.Events.COMPLETE, () => {
      for (const remove of pending) remove()
    })
    json(MANIFEST, new URL('manifest.json', base).href, data => {
      this.manifest = readGraphicsManifest(data)
      for (const [id, entry] of Object.entries(this.manifest?.textures ?? {})) {
        const key = textureKey(id)
        const image = new URL(entry.image, base).href
        if (entry.kind === 'sheet') {
          load.spritesheet({ key, url: image, frameConfig: { frameWidth: entry.width, frameHeight: entry.height }, xhrSettings: imageXhr })
        } else {
          json(`${key}-atlas-data`, new URL(entry.data, base).href, raw => {
            const atlas = readAtlas(raw)
            if (atlas) load.atlas(key, image, atlas, imageXhr)
          })
        }
      }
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

  resolve(outfit: Outfit, pose: ClipPose, direction: Direction) {
    const data = this.manifest
    const layer = (set: ClipSet | undefined) => {
      const [facing, shared] = clipsFor(set, pose, direction)
      return this.clip(facing) ?? this.clip(shared)
    }
    const body = layer(data?.bodies[outfit.species])
    if (!body) return
    return {
      body,
      armor: layer(data?.armor[outfit.species]),
      weapon: layer(data?.weapons[WEAPONS[outfit.role]]),
      accessory: layer(data?.accessories[outfit.species]),
    }
  }

  effect(skill: string): LoadedClip | undefined {
    const id = this.manifest?.skillEffects[skill]
    return id ? this.clip(this.manifest?.effects[id]) : undefined
  }

  private clip(clip: Clip | undefined): LoadedClip | undefined {
    if (!clip) return
    const entry = this.prepared.get(clip)
    if (entry !== undefined) return entry ?? undefined
    const key = textureKey(clip.texture)
    const manager = this.scene.textures
    const texture = manager.exists(key) ? manager.get(key) : undefined
    const loaded = texture && clip.frames.every(({ id }) => {
      if (!texture.has(String(id))) return false
      const frame = texture.get(String(id))
      return frame.cutX + frame.cutWidth <= frame.source.width && frame.cutY + frame.cutHeight <= frame.source.height
    })
      ? { ...clip, key, duration: clip.frames.length * 1000 / clip.fps } : undefined
    if (loaded) texture?.setFilter(Phaser.Textures.FilterMode.NEAREST)
    this.prepared.set(clip, loaded ?? null)
    return loaded
  }
}
