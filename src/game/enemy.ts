import Phaser from 'phaser'
import { ENEMIES, type EnemyId } from '../content/combat.ts'
import { distance } from '../domain/combat.ts'
import { ENEMY_LIFE, ENEMY_RADIUS, clearPath, type Point } from './arena.ts'
import type { Navigation } from './navigation.ts'
import type { RoundState } from './save.ts'

export interface BodyTarget {
  readonly position: Point
  readonly alive: boolean
}

export function nearest<T extends BodyTarget>(origin: Point, actors: readonly T[], visible = false): T | undefined {
  let target: T | undefined
  let best = Infinity
  for (const actor of actors) {
    if (!actor.alive) continue
    const range = distance(origin, actor.position)
    if (range < best && (!visible || clearPath(origin, actor.position))) {
      best = range
      target = actor
    }
  }
  return target
}

export class Enemy {
  readonly body: Phaser.Physics.Arcade.Body
  readonly sprite: Phaser.GameObjects.Arc
  readonly visual: Phaser.GameObjects.Graphics
  life: number
  readonly maxLife: number
  readonly archetype?: EnemyId
  private flashUntil = 0
  expiresAt = Infinity
  private slows: { until: number; factor: number }[] = []
  movementFactor = 1

  applySlow(factor: number, until: number, time: number): void {
    this.slows = this.slows.filter(slow => slow.until > time && (slow.factor < factor || slow.until > until))
    this.slows.push({ factor, until })
    this.updateSlow(time)
  }

  updateSlow(time: number): void {
    this.slows = this.slows.filter(slow => slow.until > time)
    this.movementFactor = this.slows.reduce((factor, slow) => Math.min(factor, slow.factor), 1)
  }
  collider?: Phaser.Physics.Arcade.Collider

  constructor(scene: Phaser.Scene, initial: RoundState['enemies'][number], scale = 1, readonly ally = false, private tint?: number) {
    this.archetype = initial.archetype
    this.maxLife = (this.definition?.life ?? ENEMY_LIFE) * scale
    this.sprite = scene.add.circle(initial.x, initial.y, ENEMY_RADIUS).setVisible(false)
    scene.physics.add.existing(this.sprite)
    this.body = this.sprite.body as Phaser.Physics.Arcade.Body
    this.body.setCircle(ENEMY_RADIUS).setCollideWorldBounds()
    this.visual = scene.add.graphics().setDepth(3)
    this.life = initial.life / ENEMY_LIFE * this.maxLife
    if (!this.alive) this.body.enable = false
  }

  get definition() { return this.archetype ? ENEMIES[this.archetype] : undefined }
  get alive(): boolean { return this.life > 0 }
  get position(): Point { return this.body.center }

  chase(targets: readonly BodyTarget[], navigation: Navigation, delta: number, speed = this.definition?.speed ?? 68): void {
    const closest = nearest(this.position, targets)
    const target = closest && clearPath(this.position, closest.position, ENEMY_RADIUS)
      ? closest.position
      : navigation.waypoint(this.position)
    if (target) this.moveToward(target, speed, delta)
    else this.body.stop()
  }

  moveToward(target: Point, speed: number, delta: number): void {
    const dx = target.x - this.position.x
    const dy = target.y - this.position.y
    const length = Math.hypot(dx, dy)
    if (length < 1) {
      this.body.stop()
      return
    }
    const velocity = Math.min(speed * this.movementFactor, length / (Math.max(1, delta) / 1000))
    this.body.setVelocity(dx * velocity / length, dy * velocity / length)
  }

  hit(damage: number, time: number): number {
    const dealt = Math.min(this.life, damage)
    this.life -= dealt
    this.flashUntil = time + 130
    if (!this.alive) {
      this.body.stop()
      this.body.enable = false
    }
    return dealt
  }

  render(time: number): void {
    const { x, y } = this.position
    const g = this.visual.clear().setPosition(x, y)
    if (!this.alive) {
      g.lineStyle(1, 0xa6575b, 0.42).strokePoints([
        { x: 0, y: -7 }, { x: 7, y: 0 }, { x: 0, y: 7 }, { x: -7, y: 0 },
      ], true)
      return
    }

    const color = time < this.flashUntil ? 0xffffff : this.ally ? (this.tint ?? 0x64f3dc) : this.definition?.color ?? 0xff8a82
    g.fillStyle(0x050b10, 0.68).fillEllipse(0, 11, 30, 13)
    if (this.ally) {
      g.fillStyle(0x123c44).fillCircle(0, 0, 12)
      g.lineStyle(2, color).strokeCircle(0, 0, 12)
    } else {
      const outline = [{ x: 0, y: -15 }, { x: 15, y: 0 }, { x: 0, y: 15 }, { x: -15, y: 0 }]
      g.fillStyle(0x532c36).fillPoints(outline, true)
      g.lineStyle(this.archetype === 'tank' ? 4 : 2, color).strokePoints(outline, true)
    }
    g.fillStyle(color).fillRect(-5, -2, 3, 4).fillRect(2, -2, 3, 4)
    if (this.movementFactor < 1) g.lineStyle(1, 0xa2e9ff, 0.9).strokeCircle(0, 0, 19)
    if (this.life < this.maxLife) {
      g.fillStyle(0x192125).fillRect(-12, -23, 24, 3)
      g.fillStyle(color).fillRect(-12, -23, 24 * this.life / this.maxLife, 3)
    }
  }

  snapshot(): RoundState['enemies'][number] {
    return { x: this.position.x, y: this.position.y, life: Math.min(ENEMY_LIFE, this.life / this.maxLife * ENEMY_LIFE),
      ...(this.archetype ? { archetype: this.archetype } : {}) }
  }

  destroy(): void {
    this.collider?.destroy()
    this.sprite.destroy()
    this.visual.destroy()
  }
}
