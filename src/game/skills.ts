import Phaser from 'phaser'
import { COMBAT, type AttackKind, type CombatClass } from '../content/combat.ts'
import { aim, distance, effectiveCast, outgoingDamage, payForSkill, traceFraction, type Cast } from '../domain/combat.ts'
import { HEIGHT, WIDTH, ENEMY_RADIUS, clearPath, type Point } from './arena.ts'
import { Enemy, nearest } from './enemy.ts'
import { Navigation } from './navigation.ts'
import type { Player } from './player.ts'

type Skill = CombatClass[AttackKind]
type Execution = Cast & { player: Player; skill: Skill }
interface Projectile {
  cast: Execution
  position: Point
  direction: Point
  remaining: number
  art: Phaser.GameObjects.Graphics
}
interface Area {
  cast: Execution
  position: Point
  at: number
  art: Phaser.GameObjects.Graphics
}
interface Ally {
  actor: Enemy
  cast: Execution
  readyAt: number
}

export function clipPath(from: Point, to: Point, padding = 0): Point {
  const valid = (end: Point) => end.x >= padding && end.x <= WIDTH - padding &&
    end.y >= padding && end.y <= HEIGHT - padding && clearPath(from, end, padding)
  if (valid(to)) return to
  let low = 0
  let high = 1
  for (let step = 0; step < 12; step++) {
    const middle = (low + high) / 2
    if (valid(interpolate(from, to, middle))) low = middle
    else high = middle
  }
  return interpolate(from, to, low)
}

const interpolate = (from: Point, to: Point, fraction: number): Point => ({
  x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction,
})

export function floatDamage(scene: Phaser.Scene, position: Point, amount: number, critical = false, friendly = false): void {
  if (amount <= 0) return
  const label = scene.add.text(position.x, position.y - 20, String(Math.round(amount)) + (critical ? '!' : ''), {
    fontFamily: 'monospace', fontStyle: 'bold', fontSize: critical ? '21px' : '15px',
    color: critical ? '#ffe19a' : friendly ? '#ffaaa3' : '#f6f7ff', stroke: '#162331', strokeThickness: 3,
  }).setOrigin(0.5).setDepth(8)
  scene.tweens.add({ targets: label, y: label.y - 29, alpha: 0, duration: 620, onComplete: () => label.destroy() })
}

export class Skills {
  private projectiles: Projectile[] = []
  private areas: Area[] = []
  private allies: Ally[] = []
  private navigation = new Navigation()

  constructor(private scene: Phaser.Scene, private spawn: (near: Point, ally: boolean) => Enemy | undefined,
    private report: (event: string) => void, private forceCritical: () => boolean) {}

  get active() { return this.areas.length + this.projectiles.length > 0 }
  get companions() { return this.allies.map(ally => ally.actor).filter(actor => actor.alive) }

  attack(player: Player, enemies: readonly Enemy[], kind: AttackKind, time: number): boolean {
    const skill = player.stats?.[kind]
    if (!skill || !player.alive) return false
    const balance = payForSkill(player.mana, skill.cost, time, player.nextAttack)
    if (balance === undefined) return false
    player.mana = balance
    player.nextAttack = time + skill.cooldown
    player.recoveryAt = time + COMBAT.recoveryDelay
    const cast: Execution = { player, skill, kind, effective: false }
    const origin = { ...player.position }
    const target = aim(origin, player.heading, skill.range, enemies)
    const angle = target ? Phaser.Math.Angle.BetweenPoints(origin, target.position) : player.heading
    this.report(`${skill.name} · ${skill.cost ? `−${skill.cost} maná` : 'básico'}`)

    if (skill.shape === 'summon') {
      this.allies = this.allies.filter(ally => {
        if (ally.cast.player !== player) return true
        ally.actor.destroy()
        return false
      })
      for (let i = 0; i < COMBAT.ally.count; i++) {
        const actor = this.spawn({ x: origin.x + (i ? 24 : -24), y: origin.y + 24 }, true)
        if (!actor) continue
        actor.expiresAt = time + COMBAT.ally.duration
        this.allies.push({ actor, cast, readyAt: time })
      }
      this.report(`Aliados activos: ${this.companions.length}`)
    } else if (skill.shape === 'bolt') {
      this.projectiles.push({ cast, position: origin, direction: { x: Math.cos(angle), y: Math.sin(angle) },
        remaining: skill.range, art: this.scene.add.graphics().setDepth(5) })
    } else if (skill.shape === 'rain' || skill.shape === 'burst') {
      const fallback = { x: origin.x + Math.cos(angle) * skill.range * 0.65,
        y: origin.y + Math.sin(angle) * skill.range * 0.65 }
      const position = target ? { ...target.position } : clipPath(origin, fallback)
      const art = this.scene.add.graphics().setDepth(2)
      art.fillStyle(skill.color, 0.12).fillCircle(position.x, position.y, skill.radius!)
      art.lineStyle(2, skill.color, 0.75).strokeCircle(position.x, position.y, skill.radius!)
      this.areas.push({ cast, position, art, at: time + skill.delay! })
    } else {
      const arc = skill.shape === 'arc'
      const halfAngle = COMBAT.targetHalfAngle
      for (const enemy of enemies) {
        if (!enemy.alive || distance(origin, enemy.position) > skill.range || !clearPath(origin, enemy.position)) continue
        if (!arc || aim(origin, angle, skill.range, [enemy], halfAngle)) this.hit(cast, enemy, time)
      }
      const effect = this.scene.add.graphics().setPosition(origin.x, origin.y).setDepth(5)
      effect.lineStyle(4, skill.color, 0.9)
      if (arc) effect.beginPath().arc(0, 0, skill.range, angle - halfAngle, angle + halfAngle).strokePath()
      else effect.strokeCircle(0, 0, skill.range).strokeCircle(0, 0, skill.range - 11)
      this.fade(effect, 245)
    }
    return true
  }

  update(enemies: readonly Enemy[], time: number, delta: number): void {
    this.projectiles = this.projectiles.filter(projectile => this.moveProjectile(projectile, enemies, time, delta))
    this.areas = this.areas.filter(area => {
      if (time < area.at) return true
      area.art.destroy()
      this.impact(area.cast, area.position, enemies, time)
      return false
    })
    this.navigation.update(enemies.filter(enemy => enemy.alive).map(enemy => enemy.position))
    this.allies = this.allies.filter(ally => {
      const { actor, cast } = ally
      if (!actor.alive || time >= actor.expiresAt) {
        actor.destroy()
        this.report(actor.alive ? 'Invocación aliada expirada' : 'Invocación aliada derrotada')
        return false
      }
      const target = nearest(actor.position, enemies, true)
      if (target && distance(actor.position, target.position) <= COMBAT.ally.range) {
        actor.body.stop()
        if (time >= ally.readyAt) {
          this.hit(cast, target, time)
          ally.readyAt = time + COMBAT.ally.interval
        }
      } else actor.chase(enemies, this.navigation, delta, COMBAT.ally.speed)
      actor.render(time)
      return true
    })
  }

  private moveProjectile(projectile: Projectile, enemies: readonly Enemy[], time: number, delta: number): boolean {
    const { cast, position, direction, art } = projectile
    const travel = Math.min(projectile.remaining, cast.skill.speed! * delta / 1000)
    const wanted = { x: position.x + direction.x * travel, y: position.y + direction.y * travel }
    const end = clipPath(position, wanted)
    let target: Enemy | undefined
    let fraction = Infinity
    for (const enemy of enemies) {
      if (!enemy.alive || !clearPath(position, enemy.position)) continue
      const hit = traceFraction(position, end, enemy.position, ENEMY_RADIUS + 3)
      if (hit !== undefined && hit < fraction) {
        target = enemy
        fraction = hit
      }
    }
    if (target || distance(end, wanted) > 0.1 || travel >= projectile.remaining) {
      art.destroy()
      if (target) {
        this.hit(cast, target, time)
        if (cast.skill.radius) this.impact(cast, target.position, enemies, time, target)
      }
      return false
    }
    projectile.remaining -= travel
    projectile.position = end
    art.clear().lineStyle(cast.skill.id === 'quick-arrow' ? 2 : 5, cast.skill.color, 0.95)
      .lineBetween(end.x - direction.x * 17, end.y - direction.y * 17, end.x, end.y)
    if (cast.skill.id !== 'quick-arrow') art.fillStyle(cast.skill.color).fillCircle(end.x, end.y, 5)
    return true
  }

  private impact(cast: Execution, position: Point, enemies: readonly Enemy[], time: number, skip?: Enemy): void {
    const radius = cast.skill.radius!
    for (const enemy of enemies) {
      if (enemy !== skip && enemy.alive && distance(position, enemy.position) <= radius &&
          clearPath(position, enemy.position)) this.hit(cast, enemy, time)
    }
    const art = this.scene.add.graphics().setPosition(position.x, position.y).setDepth(5)
    art.fillStyle(cast.skill.color, 0.24).fillCircle(0, 0, radius)
    art.lineStyle(3, cast.skill.color, 0.9).strokeCircle(0, 0, radius)
    if (cast.skill.shape === 'rain') {
      for (let index = 0; index < 8; index++) {
        const angle = index * Math.PI / 4
        const x = Math.cos(angle) * radius * 0.68
        const y = Math.sin(angle) * radius * 0.68
        art.lineBetween(x - 9, y - 18, x + 3, y + 4)
      }
    } else art.strokeCircle(0, 0, radius * 0.65).strokeCircle(0, 0, radius * 0.35)
    this.fade(art, 355)
  }

  private hit(cast: Execution, enemy: Enemy, time: number): void {
    const { player, skill } = cast
    const critical = this.forceCritical() || Math.random() < player.stats!.critical
    const ratio = enemy.life / enemy.maxLife
    const damage = outgoingDamage(skill.damage, player.species, cast.kind, ratio, critical)
    const dealt = enemy.hit(damage, time)
    floatDamage(this.scene, enemy.position, dealt, critical)
    player.recoveryAt = time + COMBAT.recoveryDelay
    const bonus = effectiveCast(cast, player.species, player.effectiveBasics, player.maxMana)
    player.effectiveBasics = bonus.hits
    const before = player.mana
    if (player.alive) player.restoreMana(bonus.mana)
    const passive = player.species === 'tiger' && ratio < COMBAT.tigerThreshold ? ' · Instinto salvaje' :
      player.species === 'dragon' && cast.kind === 'special' ? ' · Furia ancestral' : ''
    const mana = player.mana > before ? ` · +${(player.mana - before).toFixed(1)} maná` : ''
    this.report(`${skill.name}: ${dealt.toFixed(1)} daño${critical ? ' crítico' : ''}${passive}${mana}${bonus.mana > COMBAT.manaPerEffectiveCast ? ' · Astucia' : ''}`)
  }

  private fade(graphics: Phaser.GameObjects.Graphics, duration: number): void {
    this.scene.tweens.add({ targets: graphics, alpha: 0, duration, onComplete: () => graphics.destroy() })
  }
}
