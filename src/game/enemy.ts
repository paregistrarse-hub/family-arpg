import Phaser from 'phaser'
import { ENEMY_LIFE, ENEMY_RADIUS, clearPath, type Point } from './arena.ts'
import type { Navigation } from './navigation.ts'
import type { Player } from './player.ts'
import type { RoundState } from './save.ts'

export class Enemy {
  readonly body: Phaser.Physics.Arcade.Body
  readonly sprite: Phaser.GameObjects.Arc
  readonly visual: Phaser.GameObjects.Graphics
  life: number
  private flashUntil = 0

  constructor(scene: Phaser.Scene, initial: RoundState['enemies'][number]) {
    this.sprite = scene.add.circle(initial.x, initial.y, ENEMY_RADIUS).setVisible(false)
    scene.physics.add.existing(this.sprite)
    this.body = this.sprite.body as Phaser.Physics.Arcade.Body
    this.body.setCircle(ENEMY_RADIUS).setCollideWorldBounds()
    this.visual = scene.add.graphics().setDepth(3)
    this.life = initial.life
    if (!this.alive) this.body.enable = false
  }

  get alive(): boolean {
    return this.life > 0
  }

  get position(): Point {
    return this.body.center
  }

  chase(players: readonly Player[], navigation: Navigation, delta: number): void {
    if (!this.alive) return

    let closest: Point | undefined
    let range = Infinity
    for (const player of players) {
      const target = player.position
      const distance = Phaser.Math.Distance.BetweenPoints(this.position, target)
      if (distance < range) {
        range = distance
        closest = target
      }
    }
    const target = closest && clearPath(this.position, closest, ENEMY_RADIUS)
      ? closest
      : navigation.waypoint(this.position)
    if (!target) {
      this.body.stop()
      return
    }
    const dx = target.x - this.position.x
    const dy = target.y - this.position.y
    const distance = Math.hypot(dx, dy)
    if (distance < 1) {
      this.body.stop()
      return
    }

    const speed = Math.min(68, distance / (Math.max(1, delta) / 1000))
    this.body.setVelocity(dx * speed / distance, dy * speed / distance)
  }

  hit(damage: number, time: number): void {
    this.life = Math.max(0, this.life - damage)
    this.flashUntil = time + 130
    if (!this.alive) {
      this.body.stop()
      this.body.enable = false
    }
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

    const color = time < this.flashUntil ? 0xffffff : 0xff8a82
    g.fillStyle(0x050b10, 0.68).fillEllipse(0, 11, 30, 13)
    const outline = [{ x: 0, y: -15 }, { x: 15, y: 0 }, { x: 0, y: 15 }, { x: -15, y: 0 }]
    g.fillStyle(0x532c36).fillPoints(outline, true)
    g.lineStyle(2, color).strokePoints(outline, true)
    g.fillStyle(color).fillRect(-5, -2, 3, 4).fillRect(2, -2, 3, 4)
    if (this.life < ENEMY_LIFE) {
      g.fillStyle(0x192125).fillRect(-12, -23, 24, 3)
      g.fillStyle(color).fillRect(-12, -23, 24 * this.life / ENEMY_LIFE, 3)
    }
  }

  snapshot(): RoundState['enemies'][number] {
    return { x: this.position.x, y: this.position.y, life: this.life }
  }
}
