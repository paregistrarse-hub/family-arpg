import Phaser from 'phaser'
import { portraitPixels } from '../content/characters.ts'
import type { Character } from '../domain/roster.ts'
import { COMBAT } from '../content/combat.ts'
import { deriveStats, grantXp } from '../domain/progression.ts'
import { incomingDamage } from '../domain/combat.ts'
import { MAX_LIFE, MAX_MANA, PLAYER_RADIUS, type Point } from './arena.ts'
import type { RoundState } from './save.ts'
import type { Command } from '../input/controls.ts'

const LEGACY_SPEED = 195
const LEGACY_HURT_COOLDOWN = 720

export class Player {
  readonly body: Phaser.Physics.Arcade.Body
  readonly sprite: Phaser.GameObjects.Arc
  readonly visual: Phaser.GameObjects.Graphics
  life: number
  mana: number
  heading: number
  nextAttack = 0
  private safeUntil = 0
  private readonly portrait: { x: number; y: number; color: number }[] = []
  recoveryAt = 0
  hurtAt = -1
  effectiveBasics = 0
  reviveRatio = 0

  stats?: ReturnType<typeof deriveStats>
  buff?: { until: number; damage: number; defense: number }
  get progression() { return this.character?.progression }
  get loadout() { return this.character }
  get species() { return this.character?.species }
  get maxLife() { return this.stats?.life ?? MAX_LIFE }
  get maxMana() { return this.stats?.mana ?? MAX_MANA }

  constructor(scene: Phaser.Scene, initial: RoundState['players'][number], readonly color: number, readonly number: number, private character?: Character) {
    this.sprite = scene.add.circle(initial.x, initial.y, PLAYER_RADIUS, color).setVisible(false)
    scene.physics.add.existing(this.sprite)
    this.body = this.sprite.body as Phaser.Physics.Arcade.Body
    this.body.setCircle(PLAYER_RADIUS).setCollideWorldBounds()
    this.visual = scene.add.graphics().setDepth(4)
    if (character) portraitPixels(character.species, character.color, (x, y, fill) => {
      this.portrait.push({ x: x * 2 - 10, y: y * 2 - 10, color: Number.parseInt(fill.slice(1), 16) })
    })
    this.stats = character ? deriveStats(character) : undefined
    this.life = initial.life * this.maxLife / MAX_LIFE
    this.mana = initial.mana * this.maxMana / MAX_MANA
    this.heading = initial.heading
    if (!this.alive) this.body.enable = false
  }

  gainXp(xp: number): void {
    if (!this.character) return
    const before = this.character.progression.level
    const life = this.life / this.maxLife
    const mana = this.mana / this.maxMana
    this.character = { ...this.character, progression: grantXp(this.character.progression, xp) }
    if (this.character.progression.level !== before) {
      this.stats = deriveStats(this.character)
      this.life = life * this.maxLife
      this.mana = mana * this.maxMana
    }
  }

  get alive(): boolean {
    return this.life > 0
  }

  get position(): Point {
    return this.body.center
  }

  move(command: Command, delta: number, time: number): void {
    if (!this.alive) return
    this.restoreMana(COMBAT.manaPerSecond * delta / 1000)
    if (this.stats && time >= this.recoveryAt) {
      this.life = Math.min(this.maxLife, this.life + COMBAT.healthPerSecond * delta / 1000)
    }
    const { x, y } = command
    const length = Math.hypot(x, y)
    if (length === 0) {
      this.body.stop()
      return
    }
    this.heading = Math.atan2(y, x)
    const speed = this.stats?.speed ?? LEGACY_SPEED
    this.body.setVelocity(speed * x / length, speed * y / length)
  }

  restoreMana(mana: number): void {
    this.mana = Math.min(this.maxMana, this.mana + mana)
  }

  hurt(damage: number, time: number): number {
    if (!this.alive || time < this.safeUntil) return 0
    const amount = Math.min(this.life, incomingDamage(damage, (this.stats?.defense ?? 0) + (this.buff && this.buff.until > time ? this.buff.defense : 0), this.species))
    this.life = Math.max(0, this.life - amount)
    this.safeUntil = time + (this.stats ? COMBAT.hurtCooldown : LEGACY_HURT_COOLDOWN)
    this.hurtAt = time
    this.recoveryAt = time + COMBAT.recoveryDelay
    if (!this.alive) {
      this.body.stop()
      this.body.enable = false
    }
    return amount
  }

  revive(time: number): void {
    this.life = this.maxLife * COMBAT.reviveLife
    this.body.enable = true
    this.safeUntil = time + COMBAT.hurtCooldown
    this.recoveryAt = time + COMBAT.recoveryDelay
    this.reviveRatio = 0
  }

  render(time: number): void {
    const { x, y } = this.position
    const g = this.visual.clear().setPosition(x, y)
    if (!this.alive) {
      g.lineStyle(2, this.color, 0.32).strokeCircle(0, 0, 12)
      g.lineBetween(-4, -4, 4, 4).lineBetween(-4, 4, 4, -4)
      if (this.reviveRatio > 0) {
        g.lineStyle(3, 0x7dffd0).beginPath().arc(0, 0, 18, -Math.PI / 2,
          -Math.PI / 2 + this.reviveRatio * Math.PI * 2).strokePath()
      }
      return
    }

    const color = this.safeUntil > time && Math.floor(time / 80) % 2 === 0 ? 0xf8fafc : this.color
    g.fillStyle(0x040a0f, 0.75).fillEllipse(1, 11, 38, 17)
    g.lineStyle(1, color, 0.34).strokeCircle(0, 0, 22)
    if (this.buff && this.buff.until > time) g.lineStyle(2, 0xffb073, 0.8).strokeCircle(0, 0, 26)
    g.fillStyle(0x12252b).fillCircle(0, 0, 16)
    g.lineStyle(2, color, 0.93).strokeCircle(0, 0, 16)
    if (this.character) {
      for (const pixel of this.portrait) g.fillStyle(pixel.color).fillRect(pixel.x, pixel.y, 2, 2)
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
    return { x: this.position.x, y: this.position.y, life: Math.min(MAX_LIFE, this.life / this.maxLife * MAX_LIFE), mana: Math.min(MAX_MANA, this.mana / this.maxMana * MAX_MANA), heading: this.heading }
  }
}
