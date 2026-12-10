import Phaser from 'phaser'
import type { PlayerSignal } from '../domain/player-signal.ts'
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
  life: number
  mana: number
  heading: number
  nextAttack = 0
  private safeUntil = 0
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

  constructor(scene: Phaser.Scene, initial: RoundState['players'][number],
    readonly color: number, readonly number: number, private character?: Character,
    readonly signal: (event: PlayerSignal) => void = () => {},
    private onHurt?: (amount: number, fell: boolean) => void,
  ) {
    this.sprite = scene.add.circle(initial.x, initial.y, PLAYER_RADIUS, color).setVisible(false)
    scene.physics.add.existing(this.sprite)
    this.body = this.sprite.body as Phaser.Physics.Arcade.Body
    this.body.setCircle(PLAYER_RADIUS).setCollideWorldBounds()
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

  setEquipment(character: Character): void {
    if (!this.character || this.character.id !== character.id) return
    this.character = { ...this.character, equipment: character.equipment, items: character.items }
    this.stats = deriveStats(this.character)
    this.life = Math.min(this.life, this.maxLife)
    this.mana = Math.min(this.mana, this.maxMana)
  }

  get alive(): boolean {
    return this.life > 0
  }

  get position(): Point {
    return this.body.center
  }

  move(command: Command, delta: number, time: number): void {
    if (!this.alive) return
    this.restoreMana(COMBAT.manaPerSecond * (this.stats?.manaRegen ?? 1) * delta / 1000)
    if (this.stats && time >= this.recoveryAt) {
      this.life = Math.min(this.maxLife, this.life + this.stats.recovery * delta / 1000)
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

  protectedAt(time: number): boolean { return time < this.safeUntil }

  restoreMana(mana: number): void {
    this.mana = Math.min(this.maxMana, this.mana + mana)
  }

  hurt(damage: number, time: number, source: 'combat' | 'environment' = 'combat'): number {
    if (!this.alive || time < this.safeUntil) return 0
    const incoming = source === 'environment' ? damage * (this.stats?.primeval.environmentDamage ?? 1) : damage
    const amount = Math.min(this.life, incomingDamage(incoming, (this.stats?.defense ?? 0) + (this.buff && this.buff.until > time ? this.buff.defense : 0), this.species))
    this.life = Math.max(0, this.life - amount)
    this.safeUntil = time + (this.stats ? COMBAT.hurtCooldown : LEGACY_HURT_COOLDOWN)
    this.hurtAt = time
    this.recoveryAt = time + COMBAT.recoveryDelay
    if (!this.alive) {
      this.body.stop()
      this.body.enable = false
    }
    this.signal({ kind: this.alive ? 'hurt' : 'fall' })
    this.onHurt?.(amount, !this.alive)
    return amount
  }

  revive(time: number): void {
    this.life = this.maxLife * COMBAT.reviveLife
    this.body.enable = true
    this.safeUntil = time + COMBAT.hurtCooldown
    this.recoveryAt = time + COMBAT.recoveryDelay
    this.reviveRatio = 0
    this.signal({ kind: 'revive' })
  }

  snapshot(): RoundState['players'][number] {
    return { x: this.position.x, y: this.position.y, life: Math.min(MAX_LIFE, this.life / this.maxLife * MAX_LIFE), mana: Math.min(MAX_MANA, this.mana / this.maxMana * MAX_MANA), heading: this.heading }
  }
}
