import Phaser from 'phaser'
import type { Skill } from '../content/combat.ts'
import type { Point } from '../game/arena.ts'
import { frameStep } from './animation.ts'
import { projectileEffects, type CharacterResources } from './resources.ts'

export interface ProjectileArt {
  move(position: Point, time: number): void
  destroy(): void
}

export function projectileArt(scene: Phaser.Scene, resources: CharacterResources | undefined,
  skill: Skill, origin: Point, heading: number, direction: Point, started: number): ProjectileArt {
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
    }
    move(origin, started)
    return { move, destroy: () => image.destroy() }
  }
  const fast = skill.speed! >= 550
  const graphic = scene.add.graphics().setDepth(5).setPosition(origin.x, origin.y)
  graphic.lineStyle(skill.projectileRadius ?? (fast ? 2 : 5), skill.color, 0.95)
    .lineBetween(-direction.x * 17, -direction.y * 17, 0, 0)
  if (!fast) graphic.fillStyle(skill.color).fillCircle(0, 0, skill.projectileRadius ?? 5)
  return { move: position => { graphic.setPosition(position.x, position.y) }, destroy: () => graphic.destroy() }
}
