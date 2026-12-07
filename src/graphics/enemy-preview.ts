import type Phaser from 'phaser'
import type { ForestEffect, ForestEnemy, ForestPose } from '../content/forest-enemies.ts'
import { ENEMY_RADIUS, HEIGHT, WIDTH } from '../game/arena.ts'
import { EnemyEffects, EnemyView, type EnemyResources } from './enemy-art.ts'
import type { Direction } from './animation.ts'

export interface EnemyPreviewOptions {
  enemy: ForestEnemy
  pose: ForestPose
  direction: Direction
  effect?: ForestEffect
  overlay: boolean
}

export class EnemyPreview {
  private elapsed = 0
  private view: EnemyView
  private fallback: Phaser.GameObjects.Graphics
  private effects: EnemyEffects
  private center = { x: WIDTH / 2, y: HEIGHT / 2 }

  constructor(scene: Phaser.Scene, resources: EnemyResources, private options: EnemyPreviewOptions) {
    this.view = new EnemyView(scene, resources, options.enemy)
    this.effects = new EnemyEffects(scene, resources)
    const { x, y } = this.center
    this.fallback = scene.add.graphics({ x, y }).setDepth(3)
    this.fallback.fillStyle(0x532c36).fillCircle(0, 0, ENEMY_RADIUS).lineStyle(2, 0xff8a82).strokeCircle(0, 0, ENEMY_RADIUS)
    const west = options.direction === 'west'
    const line = options.effect === 'spider-web' || options.effect === 'guardian-beam' || options.effect === 'ent-charge'
    if (options.effect) this.effects.play(options.effect, this.center, 0, line ? { end: { x: x + (west ? -110 : 110), y } } : undefined)
    if (options.overlay) scene.add.graphics({ x, y }).setDepth(6)
      .lineStyle(1, 0x7dffed).strokeCircle(0, 0, ENEMY_RADIUS).lineBetween(-5, 0, 5, 0).lineBetween(0, -5, 0, 5)
  }

  update(delta: number): string {
    this.elapsed += delta
    this.effects.update(this.elapsed)
    const facing = this.options.direction === 'west' ? -1 : 1
    const visible = this.view.draw(this.center, this.options.pose, this.elapsed, facing, false)
    this.fallback.setVisible(!visible)
    return `${visible ? 'enemy' : 'enemy-fallback'}|${this.options.pose}|${this.view.frame ?? 0}|${this.view.facingWest ? 'oeste' : 'este'}`
  }
}
