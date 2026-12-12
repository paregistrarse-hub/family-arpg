import type { WorldId } from '../content/maps/types.ts'
import type { EnemyArtwork } from '../content/water/bestiary.ts'
import { actorDepth } from './animation.ts'
import Phaser from 'phaser'
import { FOREST_EFFECTS, type ForestEffect, type ForestEnemy, type ForestPose } from '../content/forest-enemies.ts'
import type { Point } from '../game/arena.ts'
import { readEnemyManifest, type EffectSheet, type EnemyClip } from './enemy-manifest.ts'
import { repairWaterSheet } from './water-enemy-quality.ts'
import { enemyDefeatKind, paintEnemyDefeat } from './enemy-defeat.ts'
import { pharaohSheet } from './pharaoh-art.ts'

const forestEffectKey = (id: ForestEffect) => `forest-enemy-${id}`
const jsonXhr = { timeout: 5000, responseType: 'text' } as const
const imageXhr = { timeout: 5000, responseType: 'blob' } as const

function addCanvasSheet(manager: Phaser.Textures.TextureManager, key: string, canvas: HTMLCanvasElement,
  sheet: { width: number; height: number }) {
  const columns = canvas.width / sheet.width
  const rows = canvas.height / sheet.height
  if (!Number.isInteger(columns) || !Number.isInteger(rows) || columns * rows !== 24) return
  const texture = manager.addCanvas(key, canvas)
  if (texture) for (let i = 0; i < 24; i++) texture.add(i, 0,
    i % columns * sheet.width, Math.floor(i / columns) * sheet.height, sheet.width, sheet.height)
  return texture
}

export class EnemyResources {
  private manifest?: ReturnType<typeof readEnemyManifest>
  private requested = false
  private base?: URL
  private pending = new Set<string>()

  constructor(private scene: Phaser.Scene, private world: WorldId = 'forest') {}

  private keyOf(id: EnemyArtwork | ForestEffect): string { return `${this.world}-enemy-${id}` }

  // One shared set per game. The lab selects a single enemy. The Forest warms bosses as their zones approach.
  preload(ids: readonly EnemyArtwork[], preview = false): void {
    const load = this.scene.load
    const desired = new Set<string>()
    for (const id of ids) {
      desired.add(this.keyOf(id))
      for (const effect of FOREST_EFFECTS[id as ForestEnemy] ?? []) if (preview || effect !== 'spider-web') desired.add(this.keyOf(effect))
    }
    for (const key of this.scene.textures.getTextureKeys()) {
      if (key.startsWith(`${this.world}-enemy-`) && !desired.has(key)) this.scene.textures.remove(key)
    }
    if (!ids.length) return
    this.base ??= new URL(`art/enemies/${this.world}/`, document.baseURI)
    if (this.manifest) {
      for (const id of ids) this.queue(id, preview)
    } else if (!this.requested) {
      this.requested = true
      const manifestKey = `wildverse-${this.world}-enemies`
      const event = `filecomplete-json-${manifestKey}`
      const receive = (_key: string, _type: string, value: unknown) => {
        this.manifest = readEnemyManifest(value, this.world)
        this.scene.cache.json.remove(manifestKey)
        for (const id of ids) this.queue(id, preview)
      }
      const clean = () => {
        load.off(event, receive)
        if (!this.manifest) this.requested = false
        this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, clean)
        load.off(Phaser.Loader.Events.COMPLETE, clean)
      }
      this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, clean)
      load.once(event, receive)
      load.once(Phaser.Loader.Events.COMPLETE, clean)
      load.json({ key: manifestKey, url: new URL('manifest.json', this.base).href, xhrSettings: jsonXhr })
    }
  }

  warm(id: EnemyArtwork): void {
    if (this.scene.textures.exists(this.keyOf(id))) return
    this.queue(id, false)
    if (this.pending.size && !this.scene.load.isLoading()) this.scene.load.start()
  }

  private queue(id: EnemyArtwork, preview: boolean): void {
    const sheet = this.manifest?.enemies.get(id)
    if (sheet) this.queueSheet(id, `${id}.png`, sheet)
    for (const effect of FOREST_EFFECTS[id as ForestEnemy] ?? []) {
      if (!preview && effect === 'spider-web') continue
      const sheet = this.manifest?.effects.get(effect)
      if (sheet) this.queueSheet(effect, `effects/${effect}.png`, sheet)
    }
  }

  private queueSheet(id: EnemyArtwork | ForestEffect, file: string, sheet: { width: number; height: number }): void {
    const key = this.keyOf(id)
    if (this.scene.textures.exists(key) || this.pending.has(key)) return
    const isPharaoh = this.world === 'desert' && id === 'eternal-pharaoh'
    this.pending.add(key)
    const load = this.scene.load
    const event = `filecomplete-spritesheet-${key}`
    const filter = () => {
      const manager=this.scene.textures
      const original=manager.get(key)
      const style=isPharaoh ? undefined : enemyDefeatKind(this.world,id)
      if(this.world==='water'||style){
        // Keep the original texture as a fallback if the repair cannot be built.
        try{
          const source=original.getSourceImage() as CanvasImageSource
          let canvas=this.world==='water'?repairWaterSheet(id,source,sheet.width,sheet.height):undefined
          if(style&&!canvas){
            canvas=document.createElement('canvas');canvas.width=sheet.width*6;canvas.height=sheet.height*4
            const ctx=canvas.getContext('2d',{willReadFrequently:true})
            if(!ctx)throw new Error('Enemy atlas canvas unavailable')
            ctx.drawImage(source,0,0)
          }
          if(canvas){
            const ctx=canvas.getContext('2d')
            if(ctx&&style&&this.world==='desert')paintEnemyDefeat(ctx,sheet.width,sheet.height,style)
            const repairedKey=key+'-repaired'
            const repaired=addCanvasSheet(manager,repairedKey,canvas,sheet)
            if(repaired&&Array.from({length:24},(_,i)=>i).every(i=>repaired.has(String(i)))){
              repaired.setFilter(Phaser.Textures.FilterMode.NEAREST)
              // Do not keep two decoded sheets for every enemy. The loader
              // only gives the original key to actors after this event.
              manager.remove(key)
              manager.renameTexture(repairedKey,key)
              return
            }else if(manager.exists(repairedKey))manager.remove(repairedKey)
          }
        }catch{/* Original remains available. */}
      }
      original.setFilter(Phaser.Textures.FilterMode.NEAREST)
    }
    // The approved Pharaoh poses ship as a regular PNG. If that request
    // fails, rebuild the identical atlas once instead of fighting invisible.
    const recoverPharaoh = (failed: Phaser.Loader.File) => {
      if (!isPharaoh || failed.key !== key || this.scene.textures.exists(key)) return
      try {
        const canvas = pharaohSheet()
        const style = enemyDefeatKind(this.world, id)
        if (style) paintEnemyDefeat(canvas.getContext('2d')!, sheet.width, sheet.height, style)
        const texture = addCanvasSheet(this.scene.textures, key, canvas, sheet)
        texture?.setFilter(Phaser.Textures.FilterMode.NEAREST)
      } catch { /* The combat renderer still draws a body without the atlas. */ }
    }
    const clean = () => {
      this.pending.delete(key)
      if (isPharaoh) load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, recoverPharaoh)
      load.off(event, filter)
      this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, clean)
      load.off(Phaser.Loader.Events.COMPLETE, clean)
    }
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, clean)
    load.once(event, filter)
    if (isPharaoh) load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, recoverPharaoh)
    load.once(Phaser.Loader.Events.COMPLETE, clean)
    load.spritesheet({ key, url: new URL(file, this.base).href,
      frameConfig: { frameWidth: sheet.width, frameHeight: sheet.height }, xhrSettings: imageXhr })
  }

  body(id: EnemyArtwork, pose: ForestPose) {
    const sheet = this.manifest?.enemies.get(id)
    const clip = sheet?.clips[pose]
    if (sheet && clip && this.valid(id, clip)) {
      return { ...clip, key: this.keyOf(id), scale: sheet.scale, width: sheet.width, height: sheet.height }
    }
  }

  effect(id: ForestEffect): EffectSheet | undefined {
    const clip = this.manifest?.effects.get(id)
    if (clip && this.valid(id, clip)) return clip
  }

  private valid(id: EnemyArtwork | ForestEffect, clip: EnemyClip): boolean {
    const key = this.keyOf(id)
    if (!this.scene.textures.exists(key)) return false
    const texture = this.scene.textures.get(key)
    return clip.frames.every(frame => texture.has(String(frame)))
  }
}

export class EnemyView {
  private image?: Phaser.GameObjects.Image
  private clips: Partial<Record<ForestPose, NonNullable<ReturnType<EnemyResources['body']>>>> = {}
  private pose?: ForestPose
  private selected?: number
  private mirrored = false

  constructor(private scene: Phaser.Scene, private resources: EnemyResources, readonly id: EnemyArtwork) {}

  draw(position: Point, pose: ForestPose, elapsed: number, facing: number, flash: boolean, duration?: number): boolean {
    const clip = this.clips[pose] ??= this.resources.body(this.id, pose)
    if (!clip) {
      this.image?.setVisible(false)
      return false
    }
    if (Math.abs(facing) > 0.01) this.mirrored = facing < 0
    const index = Math.floor(Math.max(0, elapsed) / (duration ?? clip.duration) * clip.frames.length)
    const frame = clip.frames[pose === 'idle' || pose === 'move' ? index % clip.frames.length : Math.min(index, clip.frames.length - 1)]!
    const image = this.image ??= this.scene.add.image(position.x, position.y, clip.key, frame).setDepth(3)
    if (this.pose !== pose || this.mirrored !== image.flipX) {
      image.setFlipX(this.mirrored).setScale(clip.scale)
        .setOrigin((this.mirrored ? clip.width - clip.pivot[0] : clip.pivot[0]) / clip.width, clip.pivot[1] / clip.height)
    }
    if (frame !== this.selected) image.setFrame(frame)
    this.pose = pose
    this.selected = frame
    const depth = actorDepth(position.y + (this.id === 'kraken' ? 27 : 0))
    if (image.depth !== depth) image.setDepth(depth)
    image.setVisible(true).setPosition(position.x, position.y + (this.id === 'kraken' ? 31 : 10))
    if (flash) image.setTintFill(0xffddd8)
    else if (image.isTinted) image.clearTint()
    return true
  }

  get frame(): number | undefined { return this.selected }
  get facingWest(): boolean { return this.mirrored }
  hide(): void { this.image?.setVisible(false) }
  destroy(): void { this.image?.destroy() }
}

interface ActiveEffect {
  clip: EffectSheet
  image: Phaser.GameObjects.Image
  start: number
  duration: number
}

export class EnemyEffects {
  private active: ActiveEffect[] = []
  private pool: Phaser.GameObjects.Image[] = []

  constructor(private scene: Phaser.Scene, private resources: EnemyResources) {}

  play(id: ForestEffect, at: Point, time: number, options?: { end?: Point; radius?: number; duration?: number }): boolean {
    const clip = this.resources.effect(id)
    if (!clip) {
      const color = id === 'shaman-heal' ? 0x7dff99 : 0xe9a475
      const flash = this.scene.add.graphics().setDepth(4).lineStyle(3, color, 0.9)
      if (options?.end) flash.lineBetween(at.x, at.y, options.end.x, options.end.y)
      else flash.strokeCircle(at.x, at.y, options?.radius ?? 19)
      this.scene.tweens.add({ targets: flash, alpha: 0, duration: 220, onComplete: () => flash.destroy() })
      return false
    }
    const image = this.pool.pop() ?? this.scene.add.image(0, 0, forestEffectKey(id)).setDepth(4)
    const radius = options?.radius
    const end = options?.end
    const scale = radius ? 2 * radius / clip.width : 0.55
    const dx = end ? end.x - at.x : 0
    const dy = end ? end.y - at.y : 0
    image.setTexture(forestEffectKey(id), clip.frames[0]).setPosition(at.x, at.y)
      .setOrigin(clip.pivot[0] / clip.width, clip.pivot[1] / clip.height)
      .setRotation(Math.atan2(dy, dx)).setScale(end ? Math.hypot(dx, dy) / (clip.width - clip.pivot[0]) : scale, scale)
      .setVisible(true)
    this.active.push({ clip, image, start: time, duration: options?.duration ?? clip.duration })
    return true
  }

  update(time: number): void {
    for (let index = this.active.length - 1; index >= 0; index--) {
      const { clip, image, start, duration } = this.active[index]!
      const progress = (time - start) / duration
      if (progress >= 1) {
        this.active.splice(index, 1)
        if (this.pool.length < 12) this.pool.push(image.setVisible(false))
        else image.destroy()
      } else image.setFrame(clip.frames[Math.floor(Math.max(0, progress) * clip.frames.length)]!)
    }
  }
}
