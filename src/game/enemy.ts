import { PLANET_DESIGN, PLANET_GRUNT, planetEnemyPattern } from '../content/planet/catalog.ts'
import { PlanetEnemyView } from '../graphics/planet-pilot.ts'
import type { PlanetPatrolMember } from '../content/maps/types.ts'
import { PREHISTORIC_BOSS_RADIUS, isPrehistoricBody, isPrehistoricBoss, PREHISTORIC_ELITE } from '../content/prehistoric/bestiary.ts'
import { PrehistoricView, type PrehistoricPose, type PrehistoricPoseSlice } from '../graphics/prehistoric-actors.ts'
import { CANDY_BODIES, candyBossRadius, isCandyBoss, type CandyBody } from '../content/candy/bestiary.ts'
import { CandyView, type CandyPoseSlice } from '../graphics/candy-art.ts'
import { DESERT_BOSS_RADIUS, isDesertBoss } from '../content/desert/bestiary.ts'
import { impactSound } from '../audio/game-audio.ts'
import { actorDepth } from '../graphics/animation.ts'
import Phaser from 'phaser'
import { ENEMIES, type EnemyId, type EnemyDefinition } from '../content/combat.ts'
import type { BossAppearance } from '../content/maps/types.ts'
import type { EnemyProfile } from '../content/water/bestiary.ts'
import type { ForestPose } from '../content/forest-enemies.ts'
import { RabbitView } from '../graphics/rabbit-art.ts'
import { EnemyView, type EnemyResources } from '../graphics/enemy-art.ts'
import { ARENA_COLLISION, ENEMY_LIFE, ENEMY_RADIUS, clearPath, type Point } from './arena.ts'
import { drawForestBoss } from './forest-art.ts'
import type { Navigation } from './navigation.ts'
import type { Player } from './player.ts'
import type { RoundState } from './save.ts'

export interface BodyTarget {
  readonly position: Point
  readonly alive: boolean
}

const outline = [{ x: 0, y: -15 }, { x: 15, y: 0 }, { x: 0, y: 15 }, { x: -15, y: 0 }]
const fallenOutline = [{ x: 0, y: -7 }, { x: 7, y: 0 }, { x: 0, y: 7 }, { x: -7, y: 0 }]
const DEATH_HOLD = 1360

export function nearest<T extends BodyTarget>(origin: Point, actors: readonly T[], visible = false, map = ARENA_COLLISION, maximum = Infinity): T | undefined {
  let target: T | undefined
  let best = Infinity
  const maximumSquared = maximum < 0 ? -1 : maximum * maximum
  for (const actor of actors) {
    if (!actor.alive) continue
    const position = actor.position
    const x = position.x - origin.x, y = position.y - origin.y
    const range = x * x + y * y
    if (range <= maximumSquared && range < best && (!visible || clearPath(origin, position, 0, map))) {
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
  private candyHurtAt?: number
  private hitsBy?: WeakMap<Player, number>
  private drawnLife = -1
  private drawnColor?: number
  private drawnSlowed = false
  private drawnArt = false
  private hidden = false
  private art?: EnemyView
  private planetArt?: PlanetEnemyView
  private planetRadius?: number
  readonly planetId?: string
  private planetDefinition?: EnemyDefinition
  planetShieldUntil = -Infinity
  planetExposedUntil = -Infinity
  planetFieldShield = false
  private prehistoric?: PrehistoricView
  private candy?: CandyView
  private rabbit?: RabbitView
  private pose?: ForestPose
  private poseTime = 0
  private diedAt?: number
  private swing?: { start: number; duration: number; phase?: CandyPoseSlice; prehistoric?: PrehistoricPose; prehistoricSlice?: PrehistoricPoseSlice; planet?: 'attack' | 'special' }
  private facing = 1
  expiresAt = Infinity
  private slows: { until: number; factor: number }[] = []
  movementFactor = 1

  applySlow(factor: number, until: number, time: number): void {
    this.slows = this.slows.filter(slow => slow.until > time && (slow.factor < factor || slow.until > until))
    this.slows.push({ factor, until })
    this.updateSlow(time)
  }

  updateSlow(time: number): void {
    if (!this.slows.length) return
    this.slows = this.slows.filter(slow => slow.until > time)
    this.movementFactor = this.slows.reduce((factor, slow) => Math.min(factor, slow.factor), 1)
  }
  collider?: Phaser.Physics.Arcade.Collider
  private playerCollider?: Phaser.Physics.Arcade.Collider

  constructor(private scene: Phaser.Scene, initial: RoundState['enemies'][number], scale = 1, readonly ally = false,
    private tint?: number, private boss?: BossAppearance, private map = ARENA_COLLISION,
    readonly profile?: EnemyProfile, resources?: EnemyResources, planet?: PlanetPatrolMember) {
    this.archetype = initial.archetype
    this.planetId = planet?.enemyId
    this.planetRadius = planet?.radius
    const planetEntry=PLANET_DESIGN.enemies.find(entry=>entry.id===planet?.enemyId)
    if(planetEntry && this.archetype) {
      const pattern=planetEnemyPattern(planetEntry.id)
      const base=ENEMIES[this.archetype]
      // Preserve approved stats. The two authored projectile enemies use their own reach and timing.
      const projectile=pattern==='alien-blaster'||pattern==='pulse-shot' ? PLANET_DESIGN.patterns[pattern] : undefined
      this.planetDefinition={...base,name:planetEntry.name,
        ...(projectile?{windup:projectile.warningMs,cooldown:projectile.recoveryMs,range:projectile.reach}:{})}
    }
    if (planet) this.planetArt = new PlanetEnemyView(scene,planet.enemyId)
    this.maxLife = (this.definition?.life ?? ENEMY_LIFE) * scale
    this.sprite = scene.add.circle(initial.x, initial.y, this.hitRadius).setVisible(false)
    scene.physics.add.existing(this.sprite)
    this.body = this.sprite.body as Phaser.Physics.Arcade.Body
    this.body.setCircle(this.hitRadius).setCollideWorldBounds()
    if (boss === 'planet-boss' || boss === 'kraken' || isDesertBoss(boss) || isCandyBoss(boss) || isPrehistoricBoss(boss)) {
      this.body.immovable = true
      this.body.moves = boss === 'planet-boss' || boss === 'kraken' || isDesertBoss(boss) || isCandyBoss(boss) || isPrehistoricBoss(boss)
      // Arcade's circle separator also checks pushable, even for an immovable body.
      // Heroes can block against these bosses, but cannot push them into walls.
      if (this.body.moves) this.body.pushable = false
    }
    this.visual = scene.add.graphics().setDepth(3)
    if (ally) this.rabbit = new RabbitView(scene)
    if (isPrehistoricBody(profile?.visual)) {
      this.prehistoric = new PrehistoricView(scene,profile.visual,boss===PREHISTORIC_ELITE?1.12:1)
      this.visual.setDepth(3.1)
    } else if (profile && CANDY_BODIES.includes(profile.visual as CandyBody)) {
      this.candy = new CandyView(scene,boss==='chocolate-golem-caramel'?'golem-caramelizado':profile.visual as CandyBody,!!boss)
      this.visual.setDepth(3.1)
    } else if (profile && resources) {
      this.art = new EnemyView(scene, resources, profile.visual)
      this.visual.setDepth(3.1)
    }
    this.life = initial.life / ENEMY_LIFE * this.maxLife
    if (!this.alive) {
      this.body.enable = false
      this.diedAt = -DEATH_HOLD
    }
  }

  get definition() { return this.planetDefinition ?? this.profile?.definition ?? (this.archetype ? ENEMIES[this.archetype] : undefined) }
  get projectileSpeed() { return this.planetId===PLANET_GRUNT ? PLANET_DESIGN.patterns['alien-blaster'].projectileSpeed :
    this.planetId==='pulse-drone' ? PLANET_DESIGN.patterns['pulse-shot'].projectileSpeed : this.profile?.projectileSpeed }

  get isBoss(): boolean { return this.boss !== undefined }
  get canBeTargeted(): boolean { return !this.isBoss || this.body.enable }
  get alive(): boolean { return this.life > 0 }
  get position(): Point { return this.body.center }
  get hitRadius(): number { return this.planetRadius ?? (this.boss === 'kraken' ? 62 : isCandyBoss(this.boss) ? candyBossRadius(this.boss) : isDesertBoss(this.boss) ? DESERT_BOSS_RADIUS : isPrehistoricBoss(this.boss) ? PREHISTORIC_BOSS_RADIUS : ENEMY_RADIUS) }
  get extraReach(): number { return this.hitRadius - ENEMY_RADIUS }

  blockPlayers(players: readonly { sprite: Phaser.GameObjects.GameObject }[]): void {
    if ((this.boss === 'planet-boss' || this.boss === 'kraken' || isDesertBoss(this.boss) || isCandyBoss(this.boss) || isPrehistoricBoss(this.boss)) && this.alive && !this.playerCollider) {
      this.playerCollider = this.scene.physics.add.collider(this.sprite, players.map(player => player.sprite))
    }
  }

  chase(targets: readonly BodyTarget[], navigation: Navigation, delta: number, speed = this.definition?.speed ?? 68): void {
    const closest = nearest(this.position, targets)
    const target = closest && clearPath(this.position, closest.position, this.hitRadius, this.map)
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

  wasHitBy(player: Player, time: number, window: number): boolean {
    const last = this.hitsBy?.get(player)
    return last !== undefined && last <= time && time - last <= window
  }

  hit(damage: number, time: number, source?: Player): number {
    if (!this.canBeTargeted) return 0
    const dealt = Math.min(this.life, (this.planetFieldShield || time<this.planetShieldUntil) ? damage*.5 : time<this.planetExposedUntil ? damage*1.18 : damage)
    this.life -= dealt
    if (source && this.isBoss && dealt > 0) (this.hitsBy ??= new WeakMap()).set(source, time)
    if (!this.ally && dealt > 0) impactSound(dealt >= 28)
    this.flashUntil = time + 130
    if ((this.candy || this.prehistoric || this.planetArt) && dealt > 0) this.candyHurtAt = time
    if (!this.alive) {
      this.diedAt ??= time
      this.body.stop()
      this.body.enable = false
    }
    return dealt
  }

  anticipate(target: Point, time: number, swingDuration?: number): void {
    const dx = target.x - this.position.x
    if (dx) this.facing = Math.sign(dx)
    if (swingDuration) this.swing = { start: time, duration: swingDuration }
  }

  planetSwing(target:Point,time:number,duration:number,special=false):void {
    this.anticipate(target,time,duration)
    if(this.swing)this.swing.planet=special?'special':'attack'
  }

  candySwing(target:Point,time:number,duration:number,phase:CandyPoseSlice):void {
    this.anticipate(target,time,duration)
    if(this.swing)this.swing.phase=phase
  }

  prehistoricSwing(target:Point,time:number,duration:number,pose:PrehistoricPose,slice?:PrehistoricPoseSlice):void {
    this.anticipate(target,time,duration)
    if(this.swing){ this.swing.prehistoric = pose; this.swing.prehistoricSlice = slice }
  }

  render(time: number, delta = 0, visible = true): void {
    if (!visible) {
      if (!this.hidden) { this.visual.setVisible(false); this.art?.hide(); this.candy?.hide(); this.prehistoric?.hide(); this.planetArt?.hide(); this.rabbit?.hide(); this.hidden = true }
      return
    }
    if (this.hidden) { this.visual.setVisible(true); this.hidden = false }
    const { x, y } = this.position
    const color = this.alive ? (time < this.flashUntil ? 0xffffff :
      this.tint ?? (this.ally ? 0x64f3dc : this.definition?.color ?? 0xff8a82)) : undefined
    const slowed = this.alive && this.movementFactor < 1
    this.visual.setPosition(x, y)
    const depth = actorDepth(y + this.extraReach * .55) + 0.001
    if (this.visual.depth !== depth) this.visual.setDepth(depth)
    if (this.rabbit) {
      const attack = this.swing && time < this.swing.start + this.swing.duration ? this.swing.start : undefined
      if (attack === undefined && Math.abs(this.body.velocity.x) > 5) this.facing = Math.sign(this.body.velocity.x)
      this.rabbit.draw(x, y, time, this.body.velocity.lengthSq(), this.facing, time < this.flashUntil, attack)
    }
    const drawnArt = this.drawArt(time, delta)
    if ((this.art || this.candy || this.prehistoric || this.planetArt) && !this.alive && this.deathFinished(time)) this.visual.setVisible(false)
    if (this.drawnLife === this.life && this.drawnColor === color && this.drawnSlowed === slowed && this.drawnArt === drawnArt) return
    this.drawnLife = this.life
    this.drawnColor = color
    this.drawnSlowed = slowed
    this.drawnArt = drawnArt
    const g = this.visual.clear()
    if (color === undefined) {
      if (!drawnArt && (!(this.art || this.candy || this.prehistoric || this.planetArt) || !this.deathFinished(time))) g.lineStyle(1, 0xa6575b, 0.42).strokePoints(fallenOutline, true)
      return
    }

    if (this.rabbit) {
      g.fillStyle(0x080f12, 0.48).fillEllipse(0, 9, 29, 10)
      if (this.life < this.maxLife) {
        g.fillStyle(0x192125).fillRect(-10, -25, 20, 3)
        g.fillStyle(color).fillRect(-10, -25, 20 * this.life / this.maxLife, 3)
      }
      return
    }

    if (drawnArt) {
      g.fillStyle(0x080f12, 0.33).fillEllipse(0, 9, this.boss === 'kraken' ? 154 : this.boss ? 43 : this.profile?.visual === 'ent' ? 34 : 24,
        this.boss === 'kraken' ? 38 : 9)
      if (slowed) g.lineStyle(1, 0xa2e9ff, 0.9).strokeCircle(0, 0, 19)
      if (this.boss === PREHISTORIC_ELITE) g.lineStyle(2, 0xffcb70, .83).strokeEllipse(0, 3, 43, 20)
      if (this.life < this.maxLife && (!this.boss || this.boss === PREHISTORIC_ELITE)) {
        g.fillStyle(0x192125).fillRect(-12, -60, 24, 3)
        g.fillStyle(color).fillRect(-12, -60, 24 * this.life / this.maxLife, 3)
      }
      return
    }

    if (this.boss === 'spider' || this.boss === 'guardian') {
      drawForestBoss(g, this.boss, color)
      return
    }

    // Keep an unmistakable, hitbox-sized silhouette if a boss atlas fails.
    if (this.boss === 'eternal-pharaoh') {
      const r = this.hitRadius
      g.fillStyle(0x221829).fillEllipse(0, 9, r * 2, 22)
      g.fillStyle(0x59416c).lineStyle(3, 0xf3cb74, 1)
      const cloak = [{ x: -r, y: 7 }, { x: -r / 2, y: -r }, { x: r / 2, y: -r }, { x: r, y: 7 }]
      g.fillPoints(cloak, true).strokePoints(cloak, true)
      g.fillStyle(0xd79943).fillRoundedRect(-20, -r - 25, 40, 32, 6)
      g.lineStyle(3, color, 1).strokeRoundedRect(-20, -r - 25, 40, 32, 6)
      g.fillStyle(0x18394f).fillRect(-13, -r - 13, 26, 6)
      return
    }

    if (this.boss === 'planet-boss') {
      const r = this.hitRadius
      g.fillStyle(0x141b30).fillEllipse(0, 10, 2 * r, .55 * r)
      g.fillStyle(0x36466e).fillRoundedRect(-r, -1.7 * r, 2 * r, 1.8 * r, 10)
      g.lineStyle(3, color, 1).strokeRoundedRect(-r, -1.7 * r, 2 * r, 1.8 * r, 10)
      g.fillStyle(0x8be4ed).fillCircle(0, -r, .34 * r)
      return
    }

    g.fillStyle(0x050b10, 0.68).fillEllipse(0, 11, 30, 13)
    g.fillStyle(0x532c36).fillPoints(outline, true)
    g.lineStyle(this.archetype === 'tank' ? 4 : 2, color).strokePoints(outline, true)
    g.fillStyle(color).fillRect(-5, -2, 3, 4).fillRect(2, -2, 3, 4)
    if (slowed) g.lineStyle(1, 0xa2e9ff, 0.9).strokeCircle(0, 0, 19)
    if (this.life < this.maxLife) {
      g.fillStyle(0x192125).fillRect(-12, -23, 24, 3)
      g.fillStyle(color).fillRect(-12, -23, 24 * this.life / this.maxLife, 3)
    }
  }

  snapshot(): RoundState['enemies'][number] {
    return { x: this.position.x, y: this.position.y, life: Math.min(ENEMY_LIFE, this.life / this.maxLife * ENEMY_LIFE),
      ...(this.archetype ? { archetype: this.archetype } : {}) }
  }

  private drawArt(time: number, delta: number): boolean {
    if (this.planetArt) {
      if (!this.alive) {
        this.diedAt ??= time
        if (this.deathFinished(time)) { this.planetArt.hide(); return false }
        return this.planetArt.draw(this.position,'death',time-this.diedAt,this.facing)
      }
      const swing=this.swing
      if(swing && time>=swing.start && time<swing.start+swing.duration)
        return this.planetArt.draw(this.position,swing.planet??'attack',time-swing.start,this.facing,swing.duration)
      if(Math.abs(this.body.velocity.x)>5)this.facing=Math.sign(this.body.velocity.x)
      const hurt=time-(this.candyHurtAt??-Infinity)
      if(hurt>=0&&hurt<400)return this.planetArt.draw(this.position,'hurt',hurt,this.facing)
      return this.planetArt.draw(this.position,this.body.velocity.lengthSq()>25?'move':'idle',time,this.facing)
    }
    if (this.prehistoric) {
      if (!this.alive) {
        this.diedAt ??= time
        if (this.deathFinished(time)) { this.prehistoric.hide(); return false }
        return this.prehistoric.draw(this.position,'death',time-this.diedAt,this.facing)
      }
      const swing = this.swing
      if (swing && time >= swing.start && time < swing.start+swing.duration)
        return this.prehistoric.draw(this.position,swing.prehistoric ?? 'attack',time-swing.start,this.facing,swing.duration,swing.prehistoricSlice)
      if (Math.abs(this.body.velocity.x)>5) this.facing = Math.sign(this.body.velocity.x)
      const hurtAge = time-(this.candyHurtAt ?? -Infinity)
      if (hurtAge>=0 && hurtAge<400) return this.prehistoric.draw(this.position,'hurt',hurtAge,this.facing)
      return this.prehistoric.draw(this.position,this.body.velocity.lengthSq()>25?'move':'idle',time,this.facing)
    }
    if (this.candy) {
      if (!this.alive) {
        this.diedAt ??= time
        if (this.deathFinished(time)) { this.candy.hide(); return false }
        return this.candy.draw(this.position,'death',time-this.diedAt,this.facing)
      }
      const swing=this.swing, moving=this.body.velocity.lengthSq()>25
      const attacking=swing&&time<swing.start+swing.duration&&!(moving&&swing.phase==='recovery')
      if(!attacking&&Math.abs(this.body.velocity.x)>5)this.facing=Math.sign(this.body.velocity.x)
      if(attacking)return this.candy.draw(this.position,'attack',time-swing.start,this.facing,swing.duration,swing.phase)
      // Keep the 400 ms presentation window, starting only on actual damage.
      const hurtAge = time - (this.candyHurtAt ?? -Infinity)
      if(hurtAge>=0&&hurtAge<400)return this.candy.draw(this.position,'hurt',hurtAge,this.facing)
      return this.candy.draw(this.position,moving?'move':'idle',time,this.facing)
    }
    if (!this.art) return false
    if (!this.alive) {
      this.diedAt ??= time
      if (this.deathFinished(time)) {
        this.art.hide()
        return false
      }
      return this.art.draw(this.position, 'death', time - this.diedAt, this.facing, false)
    }
    const swing = this.swing
    const attacking = swing && time < swing.start + swing.duration
    const moving = this.body.velocity.lengthSq() > 25
    if (!attacking && Math.abs(this.body.velocity.x) > 5) this.facing = Math.sign(this.body.velocity.x)
    const pose = attacking ? 'attack' : moving ? 'move' : 'idle'
    this.poseTime = this.pose === pose ? this.poseTime + delta : 0
    this.pose = pose
    return this.art.draw(this.position, pose, attacking ? time - swing.start : this.poseTime,
      this.facing, time < this.flashUntil, attacking ? swing.duration : undefined)
  }

  deathFinished(time: number): boolean {
    return !(this.art || this.candy || this.prehistoric || this.planetArt) || this.diedAt !== undefined && time - this.diedAt >= DEATH_HOLD
  }

  releaseCollider(): void {
    this.collider?.destroy()
    this.collider = undefined
    this.playerCollider?.destroy()
    this.playerCollider = undefined
  }

  destroy(): void {
    this.releaseCollider()
    this.sprite.destroy()
    this.visual.destroy()
    this.art?.destroy()
    this.candy?.destroy()
    this.prehistoric?.destroy()
    this.planetArt?.destroy()
    this.rabbit?.destroy()
  }
}
