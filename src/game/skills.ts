import { PlanetLegendaryCombat } from '../domain/planet-legendary.ts'
import { allyColor, allySegments, qa02Mark, qa02Sweep, qa02AreaBurst, qa02FallbackImpact, qa02BoltHit, qa02Burst, qa02Meteor } from '../graphics/qa02-art.ts'
import { PrehistoricLegendaryCombat, type PrehistoricCast } from '../domain/prehistoric-legendary.ts'
import { prehistoricBurst } from '../graphics/prehistoric-actors.ts'
import { CandyLegendaryCombat, candyPulseTargets, type CandyCast } from '../domain/candy-legendary.ts'
import { prehistoricSound, sound } from '../audio/game-audio.ts'
import Phaser from 'phaser'
import { LEGENDARY_RULES } from '../content/items.ts'
import { COMBAT, type AttackKind, type Skill } from '../content/combat.ts'
import { aim, distance, effectiveCast, leadProjectile, movingTraceFraction, outgoingDamage, payForSkill, traceFraction, type Cast } from '../domain/combat.ts'
import { ARENA_COLLISION, PLAYER_RADIUS, clearPath, clipPath, type Point } from './arena.ts'
import { Enemy, nearest } from './enemy.ts'
import { Navigation } from './navigation.ts'
import type { Player } from './player.ts'
import { candyBurst } from '../graphics/candy-vfx.ts'
import { desertImage } from '../graphics/campaign-art.ts'
import { waterImage } from '../graphics/water-art.ts'
import { boltImpact, projectileArt, type BoltStyle, type ProjectileArt } from '../graphics/projectile-art.ts'
import type { CharacterResources } from '../graphics/resources.ts'

const CANDY_LEGENDARY_VFX = {
  sugarblade: { id: 'sugarblade-fracture', size: 48 },
  'royal-licorice-bow': { id: 'royal-licorice-bow-mark', size: 44 },
  'abyssal-cocoa-grimoire': { id: 'abyssal-cocoa-grimoire-pulse', size: 86 },
  'nightmare-scepter': { id: 'nightmare-scepter-empower', size: 48 },
} as const

type Execution = Cast & CandyCast & PrehistoricCast & { player: Player; skill: Skill; damage: number; legendary?: NonNullable<Player['stats']>['legendary']; tideLegendary?: NonNullable<Player['stats']>['tideLegendary']; sun?: NonNullable<Player['stats']>['sunLegendary']; candy?: NonNullable<Player['stats']>['candyLegendary']; procUsed?: boolean; planetItem?: string; planetUsed?: boolean }
interface Projectile {
  cast: Execution
  position: Point
  direction: Point
  remaining: number
  hit: Set<Enemy>
  extraHit?: Enemy
  art: ProjectileArt
  style: BoltStyle
}
interface Area {
  cast: Execution
  position: Point
  at: number
  angle: number
  remaining: number
  art?: Phaser.GameObjects.Graphics
  meteor?: Phaser.GameObjects.Image
}
interface Ally {
  actor: Enemy
  cast: Execution
  readyAt: number
  summon: NonNullable<Skill['summon']>
  damageMultiplier: number
}

export function floatDamage(scene: Phaser.Scene, position: Point, amount: number, critical = false, friendly = false): void {
  if (amount <= 0) return
  floatText(scene, position, String(Math.round(amount)) + (critical ? '!' : ''),
    critical ? '#ffe19a' : friendly ? '#ffaaa3' : '#f6f7ff', critical ? '21px' : '15px')
}

export function floatText(scene: Phaser.Scene, position: Point, text: string, color: string, fontSize = '16px'): void {
  const label = scene.add.text(position.x, position.y - 20, text, {
    fontFamily: 'monospace', fontStyle: 'bold', fontSize, color, stroke: '#162331', strokeThickness: 3,
  }).setOrigin(0.5).setDepth(8)
  scene.tweens.add({ targets: label, y: label.y - 29, alpha: 0, duration: 620, onComplete: () => label.destroy() })
}

export class Skills {
  private projectiles: Projectile[] = []
  private areas: Area[] = []
  private allies: Ally[] = []
  private navigation: Navigation
  private solarReady = new Map<Player, number>()
  private candyCombat = new CandyLegendaryCombat<Player, Enemy>()
  private planetCombat = new PlanetLegendaryCombat<Player, Enemy>()
  private prehistoricCombat = new PrehistoricLegendaryCombat<Player, Enemy>()

  constructor(private scene: Phaser.Scene, private spawn: (near: Point, ally: boolean, life?: number, color?: number) => Enemy | undefined,
    private report: (event: string) => void, private forceCritical: () => boolean,
    private canLand: (player: Player, at: Point) => boolean, private resources?: CharacterResources,
    private onDamage?: (player: Player, amount: number) => void, private map = ARENA_COLLISION) {
    this.navigation = new Navigation(map)
  }

  get activeEntities(): number {
    return this.projectiles.length + this.areas.length + this.companions.length
  }

  get companions() { return this.allies.map(ally => ally.actor).filter(actor => actor.alive) }

  syncEquipment(player: Player): void {
    this.planetCombat.unequip(player,player.stats?.planetLegendaryItem)
    this.prehistoricCombat.sync(player, player.stats?.prehistoricLegendaryItem)
  }

  attack(player: Player, enemies: readonly Enemy[], kind: AttackKind, time: number): boolean {
    const skill = player.stats?.[kind]
    if (!skill || !player.alive) return false
    const balance = payForSkill(player.mana, skill.cost, time, player.nextAttack)
    if (balance === undefined) return false
    player.mana = balance
    player.nextAttack = time + Math.round(skill.cooldown * (1 - player.stats!.haste))
    player.recoveryAt = time + COMBAT.recoveryDelay
    const buff = kind === 'basic' && player.buff && player.buff.until > time ? player.buff.damage : 1
    const origin = { ...player.position }
    const cast: Execution = { planetItem: player.stats?.planetLegendaryItem, prehistoricItem: player.stats?.prehistoricLegendaryItem, prehistoricVariant: player.stats?.prehistoricLegendary, prehistoricOrigin: origin, prehistoricRange: skill.range, player, skill, kind, effective: false, legendary: player.stats!.legendary, tideLegendary: player.stats!.tideLegendary, sun: player.stats!.sunLegendary, candy: player.stats!.candyLegendary, damage: skill.damage * player.stats!.damage[kind] * buff }
    this.syncEquipment(player)
    const target = aim(origin, player.heading, skill.range, enemies, skill.halfAngle, this.map)
    let destination = target?.position
    if (target && skill.shape === 'bolt' && skill.speed) {
      const prediction = leadProjectile(origin, target.position, target.body.velocity, skill.speed, skill.range)
      if (clearPath(origin, prediction, 0, this.map)) destination = prediction
    }
    const angle = destination ? Phaser.Math.Angle.BetweenPoints(origin, destination) : player.heading
    player.signal({ kind, heading: angle, cooldown: player.nextAttack - time, skill: skill.id })
    this.report(`${skill.name} · ${skill.cost ? `−${skill.cost} maná` : 'básico'}`)

    if (skill.shape === 'summon') {
      const base = skill.summon ?? COMBAT.ally
      const tide = cast.tideLegendary
      const summon = tide?.id === 'current-scepter'
        ? { ...base, speed: base.speed * tide.speedMultiplier, interval: base.interval * tide.intervalMultiplier } : base
      const count = summon.count + Number(cast.legendary === 'scepter' && summon.count < LEGENDARY_RULES.summonCap)
      const damageMultiplier = cast.sun?.id === 'ra-scepter' ? 1.12 :
        cast.legendary === 'scepter' && summon.count >= LEGENDARY_RULES.summonCap ? LEGENDARY_RULES.summonCapDamage : 1
      const removePrior = () => {
        this.allies = this.allies.filter(ally => {
          if (ally.cast.player !== player) return true
          ally.actor.destroy()
          return false
        })
      }
      const atomic = cast.prehistoricVariant?.id === 'ancestral-brood-scepter'
      if (!atomic) removePrior()
      const spawned: Ally[] = []
      for (let index = 0; index < count; index++) {
        const offset = (index - (count - 1) / 2) * COMBAT.allySpacing
        const actor = this.spawn({ x: origin.x + offset, y: origin.y + COMBAT.allySpacing }, true, summon.life, skill.color)
        if (!actor) continue
        actor.expiresAt = time + summon.duration
        spawned.push({ actor, cast, readyAt: time, summon, damageMultiplier })
      }
      // Preserve the old group if this particular replacement cannot spawn
      // atomically; do not arm an awakening for a partial or failed summon.
      if (atomic && spawned.length !== count) {
        for (const ally of spawned) ally.actor.destroy()
      } else {
        if (atomic) removePrior()
        this.allies.push(...spawned)
        this.prehistoricCombat.summon(player, cast.prehistoricItem, cast, time, spawned.length > 0)
      }
      if (this.allies.some(ally => ally.cast === cast)) {
        if (skill.id === 'spirit-army') qa02Burst(this.scene, 'spirit-army-summon', origin, .60, 300)
        sound('summon', { group: `special:${player.number}`, cooldownMs: 250, priority: 2, gain: .53 })
      }
      this.report(`Aliados activos: ${this.companions.length}`)
    } else if (skill.shape === 'bolt') {
      const { count, spread } = skill.projectiles ?? { count: 1, spread: 0 }
      const style = player.loadout?.role === 'archer' ? 'arrow' : player.loadout?.role === 'summoner' ? 'spirit' : 'magic'
      // When a pair locks on, keep one shaft on the aim point and the other on the flank.
      const flank = Math.sin(angle - player.heading) > 0 ? -1 : 1
      for (let index = 0; index < count; index++) {
        const offset = count === 2 && target ? index * spread * flank : count > 1 ? spread * (index / (count - 1) - 0.5) : 0
        const heading = angle + offset
        const direction = { x: Math.cos(heading), y: Math.sin(heading) }
        const muzzle = clipPath(origin, { x: origin.x + direction.x * 10, y: origin.y + direction.y * 10 }, 0, this.map)
        const art = projectileArt(this.scene, this.resources, skill, muzzle, heading, time, style)
        this.projectiles.push({ cast, position: muzzle, direction, remaining: skill.range - distance(origin, muzzle), hit: new Set(), art, style })
      }
    } else if (skill.shape === 'chain') {
      this.chain(cast, origin, target, enemies, time)
    } else if (skill.shape === 'rain' || skill.shape === 'burst' || skill.shape === 'leap') {
      const fallback = { x: origin.x + Math.cos(angle) * skill.range * 0.65,
        y: origin.y + Math.sin(angle) * skill.range * 0.65 }
      const center = target ? { ...target.position } : fallback
      const position = clipPath(origin, center, skill.shape === 'leap' ? PLAYER_RADIUS : 0, this.map)
      const art = this.scene.add.graphics().setDepth(2)
      qa02Mark(art, position, skill)
      this.areas.push({ cast, position, art, angle, at: time + skill.delay!, remaining: skill.repeats?.count ?? 1 })
    } else {
      if (skill.buff) player.buff = { ...skill.buff, until: time + skill.buff.duration }
      this.sweep(cast, angle, enemies, time)
      if (skill.repeats) this.areas.push({
        cast, position: origin, angle, at: time + skill.repeats.interval, remaining: skill.repeats.count - 1,
      })
    }
    return true
  }

  update(enemies: readonly Enemy[], time: number, delta: number): void {
    this.projectiles = this.projectiles.filter(projectile => this.moveProjectile(projectile, enemies, time, delta))
    this.areas = this.areas.filter(area => {
      if (time < area.at) {
        if (area.cast.skill.id === 'meteor-shower') area.meteor = qa02Meteor(this.scene, area.position, area.at-time, area.meteor)
        return true
      }
      area.meteor?.destroy()
      area.meteor = undefined
      const { cast } = area
      const shape = cast.skill.shape
      if (shape === 'arc') {
        if (cast.player.alive) this.sweep(cast, area.angle, enemies, time)
      } else {
        let center = area.position
        if (shape === 'leap') {
          if (!cast.player.alive) {
            area.art?.destroy()
            return false
          }
          const landing = clipPath(cast.player.position, center, PLAYER_RADIUS, this.map)
          if (this.canLand(cast.player, landing)) cast.player.body.reset(landing.x, landing.y)
          center = { ...cast.player.position }
        }
        this.impact(cast, center, enemies, time)
      }
      area.remaining--
      if (area.remaining > 0) {
        area.at += cast.skill.repeats!.interval
        return true
      }
      area.art?.destroy()
      return false
    })
    this.allies = this.allies.filter(ally => {
      const { actor, cast } = ally
      if (!actor.alive || time >= actor.expiresAt) {
        actor.destroy()
        this.report(actor.alive ? 'Invocación aliada expirada' : 'Invocación aliada derrotada')
        return false
      }
      const inReach = enemies.filter(enemy => enemy.alive && distance(cast.player.position, enemy.position) <= cast.skill.range)
      const target = nearest(actor.position, inReach, true, this.map)
      if (target && distance(actor.position, target.position) <= ally.summon.range) {
        actor.body.stop()
        if (time >= ally.readyAt) {
          actor.anticipate(target.position, time, Math.min(280, ally.summon.interval))
          this.hit(cast, target, time, ally.damageMultiplier, enemies, true)
          ally.readyAt = time + ally.summon.interval
        }
      } else if (inReach.length) {
        this.navigation.update(inReach.map(enemy => enemy.position))
        actor.chase(inReach, this.navigation, delta, ally.summon.speed)
      } else if (distance(actor.position, cast.player.position) > COMBAT.allySpacing * 2) {
        this.navigation.update([cast.player.position])
        actor.chase([cast.player], this.navigation, delta, ally.summon.speed)
      } else actor.body.stop()
      const camera = this.scene.cameras.main
      const { x, y } = actor.position
      const visible = Math.abs(x - camera.scrollX - camera.width / 2) <= camera.width / (2 * camera.zoom) + 32 &&
        Math.abs(y - camera.scrollY - camera.height / 2) <= camera.height / (2 * camera.zoom) + 32
      actor.render(time, 0, visible)
      return true
    })
  }

  private sweep(cast: Execution, angle: number, enemies: readonly Enemy[], time: number): void {
    const { skill, player } = cast
    const origin = player.position
    const arc = skill.shape === 'arc'
    const halfAngle = skill.halfAngle ?? COMBAT.targetHalfAngle
    for (const enemy of enemies) {
      if (!enemy.alive || distance(origin, enemy.position) > skill.range + enemy.extraReach || !clearPath(origin, enemy.position, 0, this.map)) continue
      if (arc && !aim(origin, angle, skill.range, [enemy], halfAngle, this.map)) continue
      this.hit(cast, enemy, time, 1, enemies)
      this.waterProc(cast, enemy, enemies, time)
      if (cast.kind === 'basic' && cast.legendary === 'sword' && !cast.procUsed) {
        cast.procUsed = true
        if (enemy.alive && Math.random() < LEGENDARY_RULES.cutChance) this.hit(cast, enemy, time, LEGENDARY_RULES.bonusDamage)
      }
    }
    if (!qa02Sweep(this.scene, skill, origin, angle)) {
      const effect = this.scene.add.graphics().setPosition(origin.x, origin.y).setDepth(4.85)
      effect.lineStyle(3, allyColor(skill), .83)
      if (arc) effect.beginPath().arc(0, 0, skill.range, angle - halfAngle, angle + halfAngle).strokePath()
      else allySegments(effect, 0, 0, skill.range, allyColor(skill), 4, .75, 3)
      this.fade(effect, 245)
    }
  }

  private chain(cast: Execution, origin: Point, first: Enemy | undefined, enemies: readonly Enemy[], time: number): void {
    if (!first) return
    const jumps = cast.skill.jumps!
    const struck = new Set<Enemy>()
    const art = this.scene.add.graphics().setDepth(5).lineStyle(4, cast.skill.color, 0.9)
    let target: Enemy | undefined = first
    let from = origin
    for (let index = 0; index < jumps.count && target; index++) {
      const end: Point = { ...target.position }
      art.lineBetween(from.x, from.y, end.x, end.y)
      this.hit(cast, target, time, jumps.falloff ** index, enemies)
      this.waterProc(cast, target, enemies, time)
      struck.add(target)
      from = end
      target = nearest(end, enemies.filter(enemy => !struck.has(enemy) && distance(end, enemy.position) <= jumps.radius), true, this.map)
    }
    // A chain basic must not disable the Forest grimoire when the mage unlocks level 20.
    if (cast.kind === 'basic' && cast.legendary === 'spellbook' && struck.size) {
      const extra = nearest(from, enemies.filter(enemy => !struck.has(enemy)), true, this.map, LEGENDARY_RULES.jumpRadius)
      if (extra) {
        art.lineBetween(from.x, from.y, extra.position.x, extra.position.y)
        this.hit(cast, extra, time, LEGENDARY_RULES.bonusDamage)
      }
    }
    this.fade(art, 260)
  }

  private moveProjectile(projectile: Projectile, enemies: readonly Enemy[], time: number, delta: number): boolean {
    const { cast, position, direction, art } = projectile
    const travel = Math.min(projectile.remaining, cast.skill.speed! * delta / 1000)
    const wanted = { x: position.x + direction.x * travel, y: position.y + direction.y * travel }
    const end = clipPath(position, wanted, 0, this.map)
    const baseAllowance = (cast.skill.pierce ?? 0) + 1
    const allowance = baseAllowance + Number(cast.kind === 'basic' && cast.sun?.id === 'horizon-bow')
    const step = travel > 0 ? distance(position, end) / travel : 0
    const hits = []
    for (const enemy of enemies) {
      if (!enemy.alive || projectile.hit.has(enemy) || enemy === projectile.extraHit) continue
      const { center, position: bodyPosition, prevFrame } = enemy.body
      const dx = bodyPosition.x - prevFrame.x, dy = bodyPosition.y - prevFrame.y
      const previous = { x: center.x - dx, y: center.y - dy }
      const current = { x: previous.x + dx * step, y: previous.y + dy * step }
      const fraction = movingTraceFraction(position, end, previous, current, enemy.hitRadius + (cast.skill.projectileRadius ?? 3))
      if (fraction !== undefined && clearPath(position, {
        x: previous.x + dx * step * fraction, y: previous.y + dy * step * fraction,
      }, 0, this.map)) hits.push({ enemy, fraction })
    }
    hits.sort((left, right) => left.fraction - right.fraction)
    for (const { enemy, fraction } of hits) {
      if (!enemy.alive || enemy === projectile.extraHit) continue
      projectile.hit.add(enemy)
      const impactAt = { x: position.x + (end.x - position.x) * fraction, y: position.y + (end.y - position.y) * fraction }
      if (!qa02BoltHit(this.scene, cast.skill, impactAt)) boltImpact(this.scene, impactAt,
        Math.atan2(direction.y, direction.x), allyColor(cast.skill), projectile.style)
      this.hit(cast, enemy, time, projectile.hit.size > baseAllowance ? .45 : 1, enemies, false,
        { x: position.x + (end.x - position.x) * fraction, y: position.y + (end.y - position.y) * fraction })
      this.waterProc(cast, enemy, enemies, time, projectile)
      if (cast.skill.radius) this.impact(cast, enemy.position, enemies, time, enemy)
      if (cast.kind === 'basic' && !cast.procUsed) {
        if (cast.legendary === 'bow') {
          cast.procUsed = true
          if (enemy.alive) enemy.applySlow(LEGENDARY_RULES.slowFactor, time + LEGENDARY_RULES.slowDuration, time)
        } else if (cast.legendary === 'spellbook') {
          cast.procUsed = true
          const target = nearest(enemy.position, enemies.filter(other => other !== enemy && !projectile.hit.has(other)),
            true, this.map, LEGENDARY_RULES.jumpRadius)
          if (target) {
            this.hit(cast, target, time, LEGENDARY_RULES.bonusDamage)
            const art = this.scene.add.graphics().setDepth(5).lineStyle(3, cast.skill.color, 0.9)
            art.lineBetween(enemy.position.x, enemy.position.y, target.position.x, target.position.y)
            this.fade(art, 260)
          }
        }
      }
      if (projectile.hit.size >= allowance) break
    }
    if (projectile.hit.size >= allowance || distance(end, wanted) > 0.1 || travel >= projectile.remaining) {
      art.destroy()
      return false
    }
    projectile.remaining -= travel
    projectile.position = end
    art.move(end, time)
    return true
  }

  private waterProc(cast: Execution, primary: Enemy, enemies: readonly Enemy[], time: number, projectile?: Projectile): void {
    if (cast.kind === 'basic' && cast.sun?.id === 'solar-sword' && !cast.procUsed &&
        time >= (this.solarReady.get(cast.player) ?? 0)) {
      const target = nearest(primary.position, enemies.filter(enemy => enemy !== primary), true, this.map, 82)
      if (target) {
        this.solarReady.set(cast.player, time + 2500)
        cast.procUsed = true
        this.hit(cast, target, time, .20)
        const flash = desertImage(this.scene, target.position, 'legendary-impact', 54)?.setDepth(5)
        if (flash) this.scene.tweens.add({ targets: flash, alpha: 0, duration: 250, onComplete: () => flash.destroy() })
      }
    }
    const variant = cast.tideLegendary
    if (cast.kind !== 'basic' || cast.procUsed || !variant || variant.id === 'current-scepter') return
    if (variant.id === 'coral-bow' && !projectile) return
    cast.procUsed = true
    if (variant.id === 'tide-sword' && Math.random() >= variant.chance) return
    const origin = variant.id === 'tide-sword' ? cast.player.position : primary.position
    if (variant.id === 'coral-bow' && projectile) {
      const { direction, remaining, hit } = projectile
      const end = clipPath(origin, { x: origin.x + direction.x * remaining, y: origin.y + direction.y * remaining }, 0, this.map)
      const target = nearest(origin, enemies.filter(enemy => !hit.has(enemy) &&
        traceFraction(origin, end, enemy.position, enemy.hitRadius + 4) !== undefined), true, this.map)
      if (target) {
        this.hit(cast, target, time, variant.bonusDamage)
        projectile.extraHit = target
      }
      return
    }
    if (!('radius' in variant)) return
    for (const enemy of enemies) if (enemy.alive && (variant.id === 'tide-sword' || enemy !== primary) &&
        distance(origin, enemy.position) <= variant.radius && clearPath(origin, enemy.position, 0, this.map)) {
      this.hit(cast, enemy, time, variant.bonusDamage)
    }
    const effect = waterImage(this.scene, origin, variant.id === 'tide-sword' ? 'wave' : 'water-impact', variant.radius * 2)
    if (effect) {
      effect.setDepth(5)
      this.scene.tweens.add({ targets: effect, alpha: 0, duration: 270, onComplete: () => effect.destroy() })
    } else {
      this.fade(this.scene.add.graphics(origin).setDepth(5).lineStyle(3, 0x8be4ff).strokeCircle(0, 0, variant.radius), 270)
    }
  }

  private impact(cast: Execution, position: Point, enemies: readonly Enemy[], time: number, skip?: Enemy): void {
    const radius = cast.skill.radius!
    for (const enemy of enemies) {
      if (enemy !== skip && enemy.alive && distance(position, enemy.position) <= radius &&
          clearPath(position, enemy.position, 0, this.map)) this.hit(cast, enemy, time, 1, enemies)
    }
    if (!qa02AreaBurst(this.scene, cast.skill, position)) {
      const art = this.scene.add.graphics().setPosition(position.x, position.y).setDepth(4.85)
      qa02FallbackImpact(art, cast.skill)
      this.fade(art, 270)
    }
  }

  private hit(cast: Execution, enemy: Enemy, time: number, factor = 1,
    enemies?: readonly Enemy[], companion = false, impactPoint = enemy.position): void {
    const { player, skill } = cast
    if (!enemy.canBeTargeted) return
    const critical = this.forceCritical() || Math.random() < player.stats!.critical
    const ratio = enemy.life / enemy.maxLife
    const damage = outgoingDamage(cast.damage * factor, player.species, cast.kind, ratio, critical)
    const variant = cast.candy
    // All callers supplying impact context have already tested line of sight
    // from the real origin (bolt, landing, chain link or companion).
    const proc = enemies && variant && player.stats?.candyLegendary?.id === variant.id
      ? this.candyCombat.impact(player, cast, enemy, variant.id, companion ? 'companion' : cast.kind,
        time, damage, enemy.alive)
      : undefined
    const fossil = cast.prehistoricVariant
    const fossilBonus = enemies && fossil
      ? this.prehistoricCombat.impact(player, player.stats?.prehistoricLegendaryItem, cast, enemy,
        { kind: companion ? 'companion' : cast.kind, time, damage, alive: enemy.alive, visible: true, lifeRatio: ratio, at: impactPoint })
      : 0
    const space=player.stats?.planetLegendary
    const planet=space && cast.planetItem && cast.planetItem===player.stats?.planetLegendaryItem &&
      (companion||!cast.planetUsed) && enemy.alive && enemies
      ? this.planetCombat.impact(player,cast.planetItem,space,companion?'companion':cast.kind,enemy,time)
      : undefined
    if(space&&cast.planetItem&&!companion)cast.planetUsed=true
    const dealt = enemy.hit(damage * (1 + (proc?.bonusFactor ?? 0) + fossilBonus + (planet?.bonus??0)), time, player)
    if(planet&&space&&dealt>0){
      const nearby=(enemies??[]).filter(other=>other!==enemy&&other.alive&&other.canBeTargeted&&
        distance(enemy.position,other.position)<=75&&clearPath(enemy.position,other.position,0,this.map))
        .sort((a,b)=>distance(enemy.position,a.position)-distance(enemy.position,b.position)).slice(0,planet.max)
      for(const other of nearby){
        const extra=other.hit(damage*planet.pulse,time,player)
        this.onDamage?.(player,extra)
        floatDamage(this.scene,other.position,extra)
      }
      if(planet.bonus||nearby.length)floatText(this.scene,enemy.position,space.name,'#b4efff','13px')
    }
    if (fossil && fossilBonus > 0 && dealt > 0) {
      prehistoricBurst(this.scene, fossil.vfx, enemy.position, 70, 420)
      prehistoricSound(fossil.vfx, { group: `prehistoria-proc:${player.number}`, priority: 2, gain: .52 })
    }
    this.onDamage?.(player, dealt)
    if (dealt > 0 && proc && variant && proc.bonusFactor > 0) {
      const fx = CANDY_LEGENDARY_VFX[variant.id]
      candyBurst(this.scene, fx.id, enemy.position, fx.size, 360)
      if (variant.id === 'abyssal-cocoa-grimoire' && proc.extraTargets) {
        const targets = candyPulseTargets(enemy, enemies!, variant.radius, proc.extraTargets,
          (origin, destination) => clearPath(origin, destination, 0, this.map))
        for (const other of targets) {
          // Direct extra damage: never call hit() here (no recast, mana,
          // repeated status effects, critical reroll or proc recursion).
          const extra = other.hit(damage * proc.extraFactor, time, player)
          this.onDamage?.(player, extra)
          floatDamage(this.scene, other.position, extra, critical)
        }
      }
    }
    if (dealt > 0 && enemy.alive && !enemy.isBoss && cast.kind === 'basic' && cast.sun?.id === 'dune-grimoire') enemy.applySlow(.85, time + 1500, time)
    if (enemy.alive && skill.slow) enemy.applySlow(skill.slow.factor, time + skill.slow.duration, time)
    floatDamage(this.scene, enemy.position, dealt, critical)
    player.recoveryAt = time + COMBAT.recoveryDelay
    const bonus = effectiveCast(cast, player.species, player.effectiveBasics, player.maxMana)
    player.effectiveBasics = bonus.hits
    const before = player.mana
    if (player.alive) player.restoreMana(bonus.mana)
    const passive = player.species === 'tiger' && ratio < COMBAT.tigerThreshold ? ' · Instinto salvaje' :
      player.species === 'dragon' && cast.kind === 'special' ? ' · Furia ancestral' : ''
    const mana = player.mana > before ? ` · +${(player.mana - before).toFixed(1)} maná` : ''
    const effect = dealt > 0 && fossilBonus > 0 ? ` · ${fossil!.name}` :
      dealt > 0 && variant && (proc?.bonusFactor ?? 0) > 0 ? ` · ${variant.name}` : ''
    this.report(`${skill.name}: ${dealt.toFixed(1)} daño${critical ? ' crítico' : ''}${passive}${mana}${bonus.mana > COMBAT.manaPerEffectiveCast ? ' · Astucia' : ''}${effect}`)
  }

  private fade(graphics: Phaser.GameObjects.Graphics, duration: number): void {
    this.scene.tweens.add({ targets: graphics, alpha: 0, duration, onComplete: () => graphics.destroy() })
  }
}
