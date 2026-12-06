import Phaser from 'phaser'
import { portraitPixels } from '../content/characters.ts'
import type { Character } from '../domain/roster.ts'
import { MAX_MANA, PLAYER_RADIUS, type Point } from './arena.ts'
import type { RoundState } from './save.ts'
import type { Command } from '../input/controls.ts'

const SPEED = 195
const MANA_PER_SECOND = 14
const HURT_COOLDOWN = 720

export class Player {
  readonly body: Phaser.Physics.Arcade.Body
  readonly sprite: Phaser.GameObjects.Arc
  readonly visual: Phaser.GameObjects.Graphics
  life: number
  mana: number
  heading: number
  nextAttack = 0
  private safeUntil = 0

  constructor(scene: Phaser.Scene, initial: RoundState['players'][number], readonly color: number, readonly number: number, private character?: Character) {
    this.sprite = scene.add.circle(initial.x, initial.y, PLAYER_RADIUS, color).setVisible(false)
    scene.physics.add.existing(this.sprite)
    this.body = this.sprite.body as Phaser.Physics.Arcade.Body
    this.body.setCircle(PLAYER_RADIUS).setCollideWorldBounds()
    this.visual = scene.add.graphics().setDepth(4)
    this.life = initial.life
    this.mana = initial.mana
    this.heading = initial.heading
    if (!this.alive) this.body.enable = false
  }

  get alive(): boolean {
    return this.life > 0
  }

  get position(): Point {
    return this.body.center
  }

  move(command: Command, delta: number): void {
    if (!this.alive) return
    this.mana = Math.min(MAX_MANA, this.mana + MANA_PER_SECOND * delta / 1000)
    const { x, y } = command
    const length = Math.hypot(x, y)
    if (length === 0) {
      this.body.stop()
      return
    }
    this.heading = Math.atan2(y, x)
    this.body.setVelocity(SPEED * x / length, SPEED * y / length)
  }

  hurt(damage: number, time: number): void {
    if (!this.alive || time < this.safeUntil) return
    this.life = Math.max(0, this.life - damage)
    this.safeUntil = time + HURT_COOLDOWN
    if (!this.alive) {
      this.body.stop()
      this.body.enable = false
    }
  }

  render(time: number): void {
    const { x, y } = this.position
    const g = this.visual.clear().setPosition(x, y)
    if (!this.alive) {
      g.lineStyle(2, this.color, 0.32).strokeCircle(0, 0, 12)
      g.lineBetween(-4, -4, 4, 4).lineBetween(-4, 4, 4, -4)
      return
    }

    const color = this.safeUntil > time && Math.floor(time / 80) % 2 === 0 ? 0xf8fafc : this.color
    g.fillStyle(0x040a0f, 0.75).fillEllipse(1, 11, 38, 17)
    g.lineStyle(1, color, 0.34).strokeCircle(0, 0, 22)
    g.fillStyle(0x12252b).fillCircle(0, 0, 16)
    g.lineStyle(2, color, 0.93).strokeCircle(0, 0, 16)
    if (this.character) {
      portraitPixels(this.character.species, this.character.color, (px, py, fill) => {
        g.fillStyle(Number.parseInt(fill.slice(1), 16)).fillRect(px * 2 - 10, py * 2 - 10, 2, 2)
      })
    } else g.fillStyle(color).fillCircle(0, 0, 9)
    g.fillStyle(this.character ? color : 0x15252e)
    for (let index = 0; index < this.number; index++) {
      g.fillCircle((index - (this.number - 1) / 2) * 4.5, this.character ? 13 : 0, 1.5)
    }
    const dx = Math.cos(this.heading)
    const dy = Math.sin(this.heading)
    g.fillStyle(color).fillTriangle(dx * 24, dy * 24, dx * 17 - dy * 4, dy * 17 + dx * 4,
      dx * 17 + dy * 4, dy * 17 - dx * 4)
  }

  snapshot(): RoundState['players'][number] {
    return { x: this.position.x, y: this.position.y, life: this.life, mana: this.mana, heading: this.heading }
  }
}
