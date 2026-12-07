import type Phaser from 'phaser'
import { COMBAT, ENEMY_TUNING } from '../content/combat.ts'
import { distance, traceFraction } from '../domain/combat.ts'
import { ARENA_COLLISION, ENEMY_RADIUS, clearPath, clipPath, type Point } from './arena.ts'
import { Enemy, nearest } from './enemy.ts'
import { Navigation } from './navigation.ts'
import type { Player } from './player.ts'
import { floatDamage } from './skills.ts'

type Target = Player | Enemy
interface Intent {
  kind: 'strike' | 'beam' | 'area' | 'charge' | 'heal' | 'summon' | 'explode'
  position: Point
  target?: Enemy
  ends: number
}
interface State {
  ready: number
  intent?: Intent
  dash?: { goal: Point; previous: Point; until: number; hit: Set<Target> }
}

export class EnemyAI {
  private states = new WeakMap<Enemy, State>()
  private temporary: Enemy[] = []
  private navigation: Navigation
  private healingNavigation: Navigation
  private warning: Phaser.GameObjects.Graphics

  constructor(private scene: Phaser.Scene, private spawn: (near: Point, ally: boolean) => Enemy | undefined,
    private scale: number | ((enemy: Enemy) => number), private report: (message: string) => void,
    private map = ARENA_COLLISION) {
    this.navigation = new Navigation(map)
    this.healingNavigation = new Navigation(map)
    this.warning = this.scene.add.graphics().setDepth(2)
  }

  get reinforcements(): readonly Enemy[] { return this.temporary }

  update(enemies: readonly Enemy[], players: readonly Player[], allies: readonly Enemy[], time: number, delta: number): void {
    this.warning.clear()
    this.temporary = this.temporary.filter(enemy => {
      if (enemy.alive && time < enemy.expiresAt) return true
      enemy.destroy()
      return false
    })
    const targets = [...players, ...allies].filter(actor => actor.alive)
    if (!enemies.some(enemy => enemy.alive) && !this.temporary.length) return
    this.navigation.update(targets.map(actor => actor.position))
    const wounded = enemies.filter(enemy => enemy.alive && enemy.life < enemy.maxLife * 0.8)

    for (const enemy of [...enemies, ...this.temporary]) {
      if (!enemy.alive || !enemy.definition) continue
      enemy.updateSlow(time)
      const state = this.states.get(enemy) ?? { ready: 0 }
      this.states.set(enemy, state)
      if (state.dash) {
        this.advanceDash(enemy, state, targets, time, delta)
        continue
      }
      const intent = state.intent
      if (intent) {
        if (time < intent.ends) this.warn(enemy, intent)
        else {
          state.intent = undefined
          state.ready = time + enemy.definition.cooldown
          this.resolve(enemy, intent, state, targets, time)
        }
        continue
      }

      const support = enemy.archetype === 'healer' ? nearest(enemy.position, wounded.filter(ally => ally !== enemy)) : undefined
      const decoys = allies.filter(ally => ally.alive && distance(ally.position, enemy.position) <= COMBAT.ally.notice)
      const target = nearest(enemy.position, decoys, true, this.map) ?? nearest(enemy.position, targets, true, this.map)
      const inRange = (actor: Target, radius: number) => distance(enemy.position, actor.position) <= radius &&
        clearPath(enemy.position, actor.position, 0, this.map)
      if (time >= state.ready) {
        const ends = time + enemy.definition.windup
        if (support && inRange(support, enemy.definition.range)) state.intent = {
          kind: 'heal', position: { ...support.position }, target: support, ends,
        }
        else if (!support && target && inRange(target, enemy.definition.range)) {
          const kind = ({
            shooter: 'beam', tank: 'area', charger: 'charge', explosive: 'explode',
            caller: this.temporary.length < COMBAT.enemySummon.limit ? 'summon' : 'beam',
          } as const)[enemy.archetype as 'shooter' | 'tank' | 'charger' | 'explosive' | 'caller'] ?? 'strike'
          if (enemy.archetype !== 'healer' || inRange(target, ENEMY_TUNING.supportReach)) {
            const position = kind === 'charge' ? clipPath(enemy.position, target.position, ENEMY_RADIUS, this.map) : { ...target.position }
            state.intent = { kind, position, ends }
          }
        }
      }
      if (state.intent) {
        enemy.body.stop()
        this.warn(enemy, state.intent)
      } else if (support && !inRange(support, enemy.definition.range * 0.8)) {
        this.healingNavigation.update([support.position])
        enemy.chase([support], this.healingNavigation, delta)
      }
      else if ((support && inRange(support, enemy.definition.range * 0.8)) ||
          (target && inRange(target, enemy.archetype === 'healer' ? ENEMY_TUNING.supportReach : enemy.definition.range * 0.78))) enemy.body.stop()
      else enemy.chase(targets, this.navigation, delta)
    }
    for (const enemy of this.temporary) enemy.render(time)
  }

  private warn(enemy: Enemy, intent: Intent): void {
    const origin = enemy.position
    const color = intent.kind === 'heal' ? 0x7dff99 : 0xff795b
    const g = this.warning
    if (intent.kind === 'beam' || intent.kind === 'charge' || intent.kind === 'heal') {
      g.lineStyle(intent.kind === 'charge' ? 17 : 10, color, 0.26)
        .lineBetween(origin.x, origin.y, intent.position.x, intent.position.y)
      g.lineStyle(2, color, 0.95).lineBetween(origin.x, origin.y, intent.position.x, intent.position.y)
    } else {
      const radius = intent.kind === 'strike' && enemy.archetype === 'healer' ? ENEMY_TUNING.supportReach : enemy.definition!.range
      g.fillStyle(color, 0.19).fillCircle(origin.x, origin.y, radius)
      g.lineStyle(2, color, 0.95).strokeCircle(origin.x, origin.y, radius)
    }
  }

  private resolve(enemy: Enemy, intent: Intent, state: State, targets: readonly Target[], time: number): void {
    const origin = enemy.position
    if (intent.kind === 'heal') {
      const target = intent.target
      if (target?.alive && distance(origin, target.position) <= enemy.definition!.range && clearPath(origin, target.position, 0, this.map)) {
        target.life = Math.min(target.maxLife, target.life + ENEMY_TUNING.heal * this.damageScale(enemy))
        this.report('Sanador: curación enemiga')
      }
      return
    }
    if (intent.kind === 'summon') {
      if (this.temporary.length >= COMBAT.enemySummon.limit) return
      const summon = this.spawn({ x: origin.x + 28, y: origin.y + 14 }, false)
      if (summon) {
        summon.expiresAt = time + COMBAT.enemySummon.duration
        this.temporary.push(summon)
        this.report('Invocador enemigo: refuerzo temporal')
      }
      return
    }
    if (intent.kind === 'charge') {
      state.dash = { goal: intent.position, previous: { ...origin }, until: time + 650, hit: new Set() }
      return
    }
    const beam = intent.kind === 'beam'
    const range = enemy.archetype === 'healer' ? ENEMY_TUNING.supportReach : enemy.definition!.range
    for (const target of targets) {
      if (beam
        ? traceFraction(origin, intent.position, target.position, ENEMY_TUNING.shooterWidth) !== undefined
        : distance(origin, target.position) <= range) this.damage(enemy, target, time)
    }
    if (intent.kind === 'explode') enemy.hit(enemy.life, time)
  }

  private advanceDash(enemy: Enemy, state: State, targets: readonly Target[], time: number, delta: number): void {
    const dash = state.dash!
    for (const target of targets) {
      if (!dash.hit.has(target) && traceFraction(dash.previous, enemy.position, target.position, ENEMY_TUNING.chargeWidth) !== undefined) {
        dash.hit.add(target)
        this.damage(enemy, target, time)
      }
    }
    if (time >= dash.until || distance(enemy.position, dash.goal) < 3) {
      state.dash = undefined
      enemy.body.stop()
    } else {
      dash.previous = { ...enemy.position }
      enemy.moveToward(dash.goal, ENEMY_TUNING.chargeSpeed, delta)
    }
  }

  private damageScale(enemy: Enemy): number {
    return typeof this.scale === 'number' ? this.scale : this.scale(enemy)
  }

  private damage(enemy: Enemy, target: Target, time: number): void {
    if (!target.alive || !clearPath(enemy.position, target.position, 0, this.map)) return
    const amount = enemy.definition!.damage * this.damageScale(enemy)
    const dealt = target instanceof Enemy ? target.hit(amount, time) : target.hurt(amount, time)
    floatDamage(this.scene, target.position, dealt, false, true)
    if (dealt > 0) this.report(`${enemy.definition!.name}: ${dealt.toFixed(1)} daño recibido${!(target instanceof Enemy) && target.species === 'panda' ? ' · Fortaleza' : ''}`)
  }
}
