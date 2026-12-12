import { signatureFlight } from './combat-magic.ts'
import Phaser from 'phaser'
import type { Skill } from '../content/combat.ts'
import type { Point } from '../game/arena.ts'
import { frameStep } from './animation.ts'
import { qa02Flight } from './qa02-art.ts'
import { projectileEffects, type CharacterResources } from './resources.ts'

export interface ProjectileArt {
  move(position: Point, time: number): void
  destroy(): void
}

export type BoltStyle = 'arrow' | 'magic' | 'spirit' | 'water' | 'seed' | 'poison'

function boltSheet(scene: Phaser.Scene, position: Point, heading: number, style: BoltStyle, frame: number) {
  const name = style === 'magic' ? 'arcane' : style
  const key = 'polish-091-bolt-' + name
  if (!scene.textures.exists(key)) return
  return scene.add.image(position.x, position.y, key, frame).setScale(.40).setDepth(5)
    .setOrigin(frame < 6 ? 108 / 128 : .5, .5).setRotation(heading)
}

export function polishFlight(scene: Phaser.Scene, position: Point, heading: number, style: BoltStyle, started: number): ProjectileArt | undefined {
  const image = boltSheet(scene, position, heading, style, 0)
  if (!image) return
  return {
    move(at, time) {
      image.setPosition(at.x, at.y)
      const frame = Math.floor(Math.max(0, time - started) * .012) % 6
      if (String(image.frame.name) !== String(frame)) image.setFrame(frame)
    },
    destroy: () => image.destroy(),
  }
}

export function boltTrail(scene: Phaser.Scene, position: Point, heading: number, style: BoltStyle, color: number) {
  const narrow = style === 'arrow' || style === 'seed'
  const length = style === 'arrow' ? 32 : style === 'spirit' ? 24 : 20
  const width = narrow ? 3 : 6
  const graphic = scene.add.graphics().setPosition(position.x, position.y).setRotation(heading).setDepth(4.99)
  graphic.fillStyle(color, .28).fillPoints([
    { x: -length, y: 0 }, { x: -5, y: -width }, { x: 5, y: 0 }, { x: -5, y: width },
  ], true)
  graphic.fillStyle(color, .78).fillEllipse(-3, 0, narrow ? 16 : 21, width * 1.15)
  graphic.fillStyle(0xfff3d9, .88).fillEllipse(narrow ? 2 : 1, 0, narrow ? 8 : 10, narrow ? 2 : 6)
  if (!narrow) {
    graphic.fillStyle(color, .72).fillCircle(-13, width, 1.5).fillCircle(-18, -width * .5, 1)
  }
  return graphic
}

export function boltImpact(scene: Phaser.Scene, point: Point, heading: number, color: number, style: BoltStyle): void {
  const sprite = boltSheet(scene, point, heading, style, 6)
  if (sprite) {
    scene.tweens.addCounter({ from: 6, to: 11.99, duration: 235, onUpdate: tween => {
      const frame = Math.floor(tween.getValue()!)
      if (String(sprite.frame.name) !== String(frame)) sprite.setFrame(frame)
    }, onComplete: () => sprite.destroy() })
    return
  }
  const effect = scene.add.graphics().setPosition(point.x, point.y).setRotation(heading).setDepth(5.1)
  const wide = style !== 'arrow' && style !== 'seed'
  effect.fillStyle(color, .75).fillEllipse(0, 0, wide ? 23 : 15, wide ? 18 : 8)
  effect.fillStyle(0xfff4df, .93).fillEllipse(2, 0, 10, wide ? 10 : 4)
  for (const [x, y, radius] of [[11, -7, 2], [-10, 4, 2.5], [4, 11, 1.5], [-4, -10, 1.5]]) {
    effect.fillStyle(color, .85).fillCircle(x!, y!, radius!)
  }
  scene.tweens.add({ targets: effect, alpha: 0, scale: wide ? 1.5 : 1.15, duration: wide ? 190 : 125,
    onComplete: () => effect.destroy() })
}

export function projectileArt(scene: Phaser.Scene, resources: CharacterResources | undefined,
  skill: Skill, origin: Point, heading: number, started: number, style: BoltStyle): ProjectileArt {
  const specific = qa02Flight(scene, skill, origin, heading, started)
  if (specific) return specific
  const signature = signatureFlight(scene,skill,origin,heading)
  if (signature) return signature
  const polished = polishFlight(scene, origin, heading, style, started)
  if (polished) return polished
  const trail = boltTrail(scene, origin, heading, style, skill.color)
  const clip = resources?.namedEffect(projectileEffects[skill.id] ?? '')
  if (clip) {
    const image = scene.add.image(origin.x, origin.y, clip.key, String(clip.frames[0]!.id))
      .setRotation(heading).setDepth(5).setScale(clip.scale)
    let selected = -1
    const move = (position: Point, time: number) => {
      const index = frameStep(time - started, clip.duration, clip.frames.length, true) % clip.frames.length
      if (selected !== index) {
        const frame = clip.frames[index]!
        image.setFrame(String(frame.id))
        if (frame.pivot) image.setOrigin(frame.pivot[0] / image.width, frame.pivot[1] / image.height)
        selected = index
      }
      image.setPosition(position.x, position.y)
      trail.setPosition(position.x, position.y)
    }
    move(origin, started)
    return { move, destroy: () => { image.destroy(); trail.destroy() } }
  }
  return { move: position => { trail.setPosition(position.x, position.y) }, destroy: () => trail.destroy() }
}
