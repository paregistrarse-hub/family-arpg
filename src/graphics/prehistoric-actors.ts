import Phaser from 'phaser'
import type { DungeonMap, Point } from '../content/maps/types.ts'
import { isHerd } from '../domain/prehistoric-hazards.ts'
import { isPrehistoricBoss, type PrehistoricBody } from '../content/prehistoric/bestiary.ts'
import actors from '../../art-reference/prehistoria-093/L04/manifest.json'
import vfx from '../../art-reference/prehistoria-093/L06/manifest.json'
import { actorDepth } from './animation.ts'
import { candidateFrame, candidatePhaseFrame, compileFrameTimeline } from './candidate-timing.ts'

const bodyPath = '/art-reference/prehistoria-093/L04/'
const fxPath = '/art-reference/prehistoria-093/L06/'
const urls = import.meta.glob<string>([
  '/art-reference/prehistoria-093/L04/*.{png,json}',
  '/art-reference/prehistoria-093/L06/{vfx,environment,icons}/*.{png,json}',
], { eager: true, import: 'default', query: '?url' })
const filtered = new WeakSet<Phaser.Textures.Texture>()
const bodyKey = (id: PrehistoricBody) => 'prehistoric-body-' + id
const fxKey = (id: string) => 'prehistoric-fx-' + id
function atlas(scene: Phaser.Scene, key: string, png: string, json: string) {
  const image = urls[png], data = urls[json]
  if (image && data && !scene.textures.exists(key)) scene.load.atlas(key, image, data)
}
export function prehistoricArenaArt(map: DungeonMap) {
  const hazards = map.prehistoricHazards ?? []
  const hasHerd = hazards.some(isHerd)
  const hasLava = hazards.some(placement => placement.kind === 'lava-river')
  const bosses = new Set(map.encounters.flatMap(encounter => encounter.boss ? [encounter.boss.appearance] : []))
  const majorBoss = [...bosses].some(isPrehistoricBoss)
  return {
    actors: Object.keys(actors.enemies).filter(id =>
      (id !== 'mini-gallimimus' || hasHerd) && (!isPrehistoricBoss(id) || bosses.has(id))) as PrehistoricBody[],
    effects: vfx.atlases.filter(({ id }) =>
      // Menu icons use equipment-32; nest badges use their dedicated challenge loader.
      id !== 'icons/equipment-64' && id !== 'environment/nest-status' &&
      (id !== 'environment/lava-flow' || hasLava) && (id !== 'vfx/combat-b' || majorBoss)),
  }
}

export function preloadPrehistoricActors(scene: Phaser.Scene, map: DungeonMap) {
  const art = prehistoricArenaArt(map)
  for (const id of art.actors) {
    const source = actors.enemies[id]
    atlas(scene, bodyKey(id), bodyPath + source.image, bodyPath + source.data)
  }
  for (const source of art.effects) atlas(scene, fxKey(source.id), fxPath + source.image, fxPath + source.data)
}
function texture(scene: Phaser.Scene, key: string, frame: string) {
  if (!scene.textures.exists(key)) return
  const result = scene.textures.get(key)
  if (!result.has(frame)) return
  if (!filtered.has(result)) {
    result.setFilter(Phaser.Textures.FilterMode.NEAREST)
    filtered.add(result)
  }
  return result
}
type SourceClip = { frames: string[]; frameMs: number[]; loop: boolean }
function compile(clip: SourceClip) {
  return { ...clip, timeline: compileFrameTimeline(clip.frameMs) }
}
const bodyClips = new Map(Object.entries(actors.enemies).map(([id, source]) =>
  [id, new Map(Object.entries(source.clips).map(([name, clip]) => [name, compile(clip)]))]))
const clips = new Map(Object.entries(vfx.clips).map(([id, clip]) => [id, compile(clip) as ReturnType<typeof compile> & {atlas:string}]))
export type PrehistoricPose = 'idle'|'move'|'run'|'hurt'|'death'|'attack'|'charge'|'call'|'slam'|'roar'|'tail'|'phase-two'
export type PrehistoricPoseSlice = 'warning'|'active'|'recovery'
const slices = { warning:[0,2], active:[2,4], recovery:[4,6] } as const
export class PrehistoricView {
  private image?: Phaser.GameObjects.Image
  constructor(private scene: Phaser.Scene, private id: PrehistoricBody, private sizeScale = 1) {}
  draw(at: Point, pose: PrehistoricPose, elapsed: number, facing: number, duration?: number, slice?: PrehistoricPoseSlice): boolean {
    const source = actors.enemies[this.id], states = bodyClips.get(this.id)!
    const clip = states.get(pose) ?? states.get('attack') ?? states.get('run')
    if (!clip) return false
    const n = slice && duration && clip.frames.length === 6
      ? candidatePhaseFrame(clip.timeline, elapsed, duration, slices[slice][0], slices[slice][1])
      : candidateFrame(clip.timeline, elapsed * (duration && !clip.loop ? clip.timeline.duration / duration : 1), clip.loop)
    const frame = clip.frames[n]!, tex = texture(this.scene, bodyKey(this.id), frame)
    if (!tex) { this.hide(); return false }
    this.image ??= this.scene.add.image(at.x, at.y, tex.key, frame)
    if (this.image.frame.name !== frame) this.image.setFrame(frame)
    const depth = actorDepth(at.y)
    if (this.image.depth !== depth) this.image.setDepth(depth)
    const size = source.displayWidth * this.sizeScale
    this.image.setDisplaySize(size, size)
      .setOrigin(source.pivot[0]!/source.cell, source.pivot[1]!/source.cell)
      .setPosition(at.x, at.y).setFlipX(facing < 0 && source.mirrorWest).setVisible(true)
    return true
  }
  hide() { this.image?.setVisible(false) }
  destroy() { this.image?.destroy() }
}

export function prehistoricImage(scene: Phaser.Scene, id: string, frame: string, point: Point, size: number) {
  const t = texture(scene, fxKey(id), frame)
  if (!t) return
  const image = scene.add.image(point.x, point.y, t.key, frame)
  return image.setDisplaySize(size, size * image.height / image.width).setDepth(3.2)
}
export function prehistoricLoop(scene: Phaser.Scene, id: string, point: Point, size = 100) {
  const clip = clips.get(id)
  if (!clip) return
  const image = prehistoricImage(scene, clip.atlas, clip.frames[0]!, point, size)
  if (!image) return
  return { image, setTime(elapsed: number) {
    const frame = clip.frames[candidateFrame(clip.timeline, elapsed, clip.loop)]!
    if (image.frame.name !== frame) image.setFrame(frame)
  } }
}
export function prehistoricBurst(scene: Phaser.Scene, id: string, point: Point, size = 100, duration = 540) {
  const clip = clips.get(id)
  if (!clip || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return
  const effect = prehistoricLoop(scene, id, point, size)
  if (!effect) return
  scene.tweens.addCounter({ from: 0, to: clip.timeline.duration - .001, duration,
    onUpdate: tween => { if (effect.image.scene) effect.setTime(tween.getValue() ?? 0) },
    onComplete: () => effect.image.destroy(),
  })
}

export function releasePrehistoricActors(scene: Phaser.Scene) {
  const keys = [...Object.keys(actors.enemies).map(id => bodyKey(id as PrehistoricBody)), ...vfx.atlases.map(a => fxKey(a.id))]
  for (const key of keys) if (scene.textures.exists(key)) scene.textures.remove(key)
}
