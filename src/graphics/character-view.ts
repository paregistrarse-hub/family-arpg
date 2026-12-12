import type Phaser from 'phaser'
import type { Character } from '../domain/roster.ts'
import type { PlayerSignal } from '../domain/player-signal.ts'
import { PLAYER_RADIUS, type Point } from '../game/arena.ts'
import { actorDepth, CharacterAnimation, directionOf, frameStep, loops, provisionalDuration, type ClipPose, type Direction } from './animation.ts'
import { ANCHORS, type Anchor, type ArtworkFrame } from './manifest.ts'
import { type CharacterResources, type GraphicsMode, type LoadedClip } from './resources.ts'
import { equipmentLook } from './equipment-look.ts'

type Outfit = Pick<Character, 'species' | 'role' | 'color'>
interface ActorView {
  position: Point
  heading: number
  moving: boolean
  alive: boolean
  flash: boolean
  buffed: boolean
  reviveRatio: number
}

const LAYERS = ['armor', 'weapon', 'accessory'] as const

export class CharacterView {
  readonly animation: CharacterAnimation
  private readonly ground: Phaser.GameObjects.Graphics
  private readonly body?: Phaser.GameObjects.Image
  private fallback?: string
  private layers: Partial<Record<typeof LAYERS[number] | 'effect', Phaser.GameObjects.Image>> = {}
  private debug?: Phaser.GameObjects.Graphics
  private effect?: { clip: LoadedClip; elapsed: number }
  private drawKey?: string
  private artwork?: ReturnType<CharacterResources['resolve']>
  private pose?: ClipPose
  private direction?: Direction
  private cueRevision = -1
  private lastCue = -1
  private frameLabel: string | number = '—'
  private gear: ReturnType<typeof equipmentLook> = []
  private readonly duration = (pose: ClipPose, direction: Direction) =>
    this.resolve(pose, direction)?.body.duration ?? provisionalDuration[pose]

  get source(): GraphicsMode { return this.artwork ? 'final' : 'provisional' }
  get variant(): string {
    return this.artwork?.fallback ? 'chibi-fallback' : this.artwork?.composed ? 'reference' : this.artwork?.modular ? 'modular' : this.source
  }
  get frame(): string | number { return this.frameLabel }

  constructor(private scene: Phaser.Scene, private resources: CharacterResources, private mode: GraphicsMode,
    private outfit: Outfit | undefined, private color: number, private number: number, heading: number, alive: boolean, private reference = false) {
    this.animation = new CharacterAnimation(directionOf(heading), alive)
    this.ground = scene.add.graphics().setDepth(2.9)
    if (outfit) {
      if (mode === 'provisional') this.fallback = resources.fallback(outfit.species, outfit.color)
      this.body = scene.add.image(0, 0, this.fallback ?? '__WHITE').setVisible(false).setDepth(4.01)
    }
  }

  signal(signal: PlayerSignal): void {
    if (!this.animation.signal(signal)) return
    if (this.mode === 'final') {
      const clip = 'skill' in signal && signal.skill ? this.resources.effect(signal.skill) : this.resources.actionEffect(signal.kind)
      if (clip) this.effect = { clip, elapsed: 0 }
    }
    if (signal.kind === 'fall') this.effect = undefined
  }

  setEquipment(character: Character): void {
    this.gear = equipmentLook(character)
    this.drawKey = undefined
  }

  previewEffect(id: string): void {
    const clip = this.resources.namedEffect(id)
    if (clip) this.effect = { clip, elapsed: 0 }
  }

  render(actor: ActorView, delta: number, speed = 1, overlay = false): void {
    const { x, y } = actor.position
    this.ground.setPosition(x, y)
    this.drawGround(actor)
    if (!this.body) return
    const depth = actorDepth(y)
    if (this.body.depth !== depth) this.body.setDepth(depth)
    this.animation.advance(delta, directionOf(actor.heading), actor.moving, speed, this.duration)
    const { pose, elapsed, direction } = this.animation
    const clipPose = pose === 'downed' ? 'fall' : pose
    const artwork = this.resolve(clipPose, direction)
    let metadata: ArtworkFrame | undefined
    if (artwork) {
      const { body } = artwork
      const step = frameStep(elapsed, body.duration, body.frames.length, loops(pose))
      metadata = this.place(this.body, body, step % body.frames.length, actor.position)
      this.body.setFlipX(artwork.mirror)
      this.frameLabel = metadata.id
      if (Number.isFinite(elapsed)) this.cues(body, step)
    } else {
      const step = frameStep(elapsed, provisionalDuration[clipPose], 8, loops(pose))
      this.frameLabel = step % 8
      if (this.outfit) {
        this.fallback ??= this.resources.fallback(this.outfit.species, this.outfit.color)
        this.drawProvisional(actor, clipPose, elapsed, direction)
      }
    }

    for (const layer of LAYERS) {
      const clip = artwork?.[layer]
      if (!artwork || !clip || !metadata?.anchors[layer]) {
        this.layers[layer]?.setVisible(false)
        continue
      }
      const index = frameStep(elapsed, artwork.body.duration, clip.frames.length, loops(pose)) % clip.frames.length
      const image = this.layer(layer)
      const layered = depth + 0.0002 * (LAYERS.indexOf(layer) + 1)
      if (layered !== image.depth) image.setDepth(layered)
      this.place(image, clip, index, this.worldAnchor(metadata, layer))
    }

    if (this.effect && !artwork?.composed) {
      const { clip } = this.effect
      const index = frameStep(this.effect.elapsed, clip.duration, clip.frames.length, false)
      this.place(this.layer('effect'), clip, index, metadata?.anchors.effect ? this.worldAnchor(metadata, 'effect') : actor.position)
      this.effect.elapsed += delta * speed
      if (this.effect.elapsed >= clip.duration) this.effect = undefined
    } else this.layers.effect?.setVisible(false)

    if (overlay) this.drawDebug(actor.position, metadata)
    else this.debug?.setVisible(false)
  }

  private resolve(pose: ClipPose, direction: Direction) {
    if (pose !== this.pose || direction !== this.direction) {
      this.pose = pose
      this.direction = direction
      this.artwork = this.outfit && this.mode === 'final' ? this.resources.resolve(this.outfit, pose, direction, this.reference) : undefined
    }
    return this.artwork
  }

  private layer(name: typeof LAYERS[number] | 'effect'): Phaser.GameObjects.Image {
    return this.layers[name] ??= this.scene.add.image(0, 0, '__WHITE').setDepth(4.02 + [...LAYERS, 'effect'].indexOf(name) / 100)
  }

  private place(image: Phaser.GameObjects.Image, clip: LoadedClip, index: number, position: Point): ArtworkFrame {
    const frame = clip.frames[index]!
    if (image.texture.key !== clip.key || String(image.frame.name) !== String(frame.id)) image.setTexture(clip.key, String(frame.id))
    const [x, y] = frame.pivot ?? [image.width / 2, image.height / 2]
    image.setVisible(true).setPosition(position.x, position.y)
      .setOrigin(x / image.width, y / image.height).setScale(clip.scale).setAngle(0)
    return frame
  }

  private worldAnchor(frame: ArtworkFrame, anchor: Anchor): Point {
    const image = this.body!
    const point = frame.anchors[anchor]
    if (!point) return { x: image.x, y: image.y }
    const horizontal = image.flipX ? image.width - point[0] - image.displayOriginX : point[0] - image.displayOriginX
    return { x: image.x + horizontal * image.scaleX,
      y: image.y + (point[1] - image.displayOriginY) * image.scaleY }
  }

  private cues(clip: LoadedClip, step: number): void {
    const { revision } = this.animation
    if (this.cueRevision !== revision) {
      this.lastCue = -1
      this.cueRevision = revision
    }
    for (let cursor = this.lastCue + 1; cursor <= step; cursor++) {
      const frame = clip.frames[cursor % clip.frames.length]!
      for (const cue of frame.events) this.scene.events.emit('character-visual-cue', cue, this.number, frame.id)
    }
    this.lastCue = step
  }

  private drawProvisional(actor: ActorView, pose: ClipPose, elapsed: number, direction: Direction): void {
    const body = this.body!
    if (body.texture.key !== this.fallback) body.setTexture(this.fallback!)
    const whole = elapsed / provisionalDuration[pose]
    const t = loops(pose) ? whole % 1 : Math.min(1, whole)
    const bounce = Math.sin(t * Math.PI)
    const axis = direction === 'north' || direction === 'south' ? 'y' : 'x'
    const sign = direction === 'east' || direction === 'south' ? 1 : -1
    const position = actor.position
    let x = position.x
    let y = position.y
    let scaleY = 1
    let angle = 0
    if (pose === 'idle') scaleY -= bounce * 0.1
    if (pose === 'move' || pose === 'celebrate') y -= bounce * (pose === 'move' ? 3 : 7)
    if (pose === 'basic' || pose === 'special' || pose === 'hurt') {
      const step = sign * bounce * (pose === 'hurt' ? -3 : pose === 'basic' ? 4 : 7)
      if (axis === 'x') x += step
      else y += step
    }
    if (pose === 'fall' || pose === 'revive') {
      const fallen = pose === 'fall' ? t : 1 - t
      angle = sign * 65 * fallen
      scaleY -= 0.34 * fallen
      y += 6 * fallen
    }
    body.setVisible(true).setPosition(Math.round(x), Math.round(y)).setScale(1, scaleY).setAngle(angle).setOrigin(0.5)
  }

  private drawGround(actor: ActorView): void {
    const key = actor.alive ? `${actor.heading}/${actor.flash}/${actor.buffed}` : `fallen/${actor.reviveRatio}`
    if (key === this.drawKey) return
    this.drawKey = key
    const g = this.ground.clear()
    if (!actor.alive) {
      g.lineStyle(2, this.color, 0.32).strokeCircle(0, 0, 12)
      g.lineBetween(-4, -4, 4, 4).lineBetween(-4, 4, 4, -4)
      if (actor.reviveRatio > 0) g.lineStyle(3, 0x7dffd0).beginPath().arc(0, 0, 18, -Math.PI / 2,
        -Math.PI / 2 + actor.reviveRatio * Math.PI * 2).strokePath()
      return
    }
    const color = actor.flash ? 0xf8fafc : this.color
    g.fillStyle(0x040a0f, 0.75).fillEllipse(1, 11, 38, 17)
    g.lineStyle(1, color, 0.34).strokeCircle(0, 0, 22)
    if (actor.buffed) {
      g.lineStyle(2, 0x9bd5f7, .8)
      for (let i=0;i<3;i++) g.beginPath().arc(0,0,26,i*Math.PI*2/3+.15,(i+.65)*Math.PI*2/3).strokePath()
    }
    g.fillStyle(0x12252b).fillCircle(0, 0, 16)
    g.lineStyle(2, color, 0.93).strokeCircle(0, 0, 16)
    if (!this.outfit) g.fillStyle(color).fillCircle(0, 0, 9)
    for (const [index, layer] of this.gear.entries()) {
      const angle = Math.PI * (0.25 + 0.5 * (index + 1) / (this.gear.length + 1))
      g.fillStyle(layer.color, 0.92).fillCircle(Math.cos(angle) * 22, Math.sin(angle) * 22, 1.65)
    }
    g.fillStyle(this.outfit ? color : 0x15252e)
    for (let index = 0; index < this.number; index++) {
      g.fillCircle((index - (this.number - 1) / 2) * 4.5, this.outfit ? 13 : 0, 1.5)
    }
    const dx = Math.cos(actor.heading)
    const dy = Math.sin(actor.heading)
    g.fillStyle(color).fillTriangle(dx * 24, dy * 24, dx * 17 - dy * 4, dy * 17 + dx * 4,
      dx * 17 + dy * 4, dy * 17 - dx * 4)
  }

  private drawDebug(position: Point, frame?: ArtworkFrame): void {
    const debug = (this.debug ??= this.scene.add.graphics().setDepth(8)).setVisible(true).clear()
    const { x, y, width, height } = this.body!.getBounds()
    debug.lineStyle(1, 0x64e4ff).strokeCircle(position.x, position.y, PLAYER_RADIUS)
      .lineStyle(1, 0xffda73).strokeRect(x, y, width, height)
    const colors = [0xffaf68, 0xff80a1, 0xc3a3ff, 0x86ff9e]
    for (const [index, anchor] of ANCHORS.entries()) {
      if (frame && !frame.anchors[anchor]) continue
      const point = frame ? this.worldAnchor(frame, anchor) : position
      debug.lineStyle(1, colors[index]!).strokeCircle(point.x, point.y, 3 + (frame ? 0 : index * 3))
    }
    debug.fillStyle(0xffffff).fillCircle(position.x, position.y, 2)
  }
}
