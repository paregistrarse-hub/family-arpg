import { PLANET_DESIGN, PLANET_GRUNT, planetEnemyPattern, type PlanetPatternId } from '../content/planet/catalog.ts'
import { planetEnemyImpact } from '../graphics/planet-pilot.ts'
import { prehistoricBurst, prehistoricLoop } from '../graphics/prehistoric-actors.ts'
import { prehistoricSound } from '../audio/game-audio.ts'
import { candyBurst, candyLoop } from '../graphics/candy-vfx.ts'
import { desertImage } from '../graphics/campaign-art.ts'
import type { WorldId } from '../content/maps/types.ts'
import { audioMapping } from '../content/water/assets.ts'
import { waterImage } from '../graphics/water-art.ts'
import { boltImpact, boltTrail, polishFlight, type ProjectileArt } from '../graphics/projectile-art.ts'
import { sound } from '../audio/game-audio.ts'
import type { Sfx } from '../audio/wildverse-audio.ts'
import { approachScore, attackJitter, flank } from '../domain/tactics.ts'
import type Phaser from 'phaser'
import { COMBAT, ENEMY_TUNING } from '../content/combat.ts'
import { distance, traceFraction } from '../domain/combat.ts'
import { ARENA_COLLISION, ENEMY_RADIUS, PLAYER_RADIUS, clearPath, clipPath, type Point } from './arena.ts'
import type { EnemyEffects } from '../graphics/enemy-art.ts'
import { Enemy, nearest } from './enemy.ts'
import { Navigation } from './navigation.ts'
import { threatContour, threatContourLayer } from './prehistoric-threat-art.ts'
import type { Player } from './player.ts'
import { floatDamage } from './skills.ts'

type Target = Player | Enemy
interface Intent {
  kind: 'strike' | 'beam' | 'projectile' | 'area' | 'charge' | 'heal' | 'summon' | 'explode'
  position: Point
  target?: Enemy
  ends: number
  planetPower?: 'blade-dash' | 'shield-charge' | 'repair-pulse' | 'drone-deploy'
}
interface State {
  ready: number
  number?: number
  target?: Target
  targetUntil?: number
  summonReady?: number
  chargeReady?: number
  intent?: Intent
  dash?: { goal: Point; previous: Point; until: number; hit: Set<Target>; speed?: number; width?: number; pattern?: PlanetPatternId }
}

interface Projectile {
  enemy: Enemy
  image?: Phaser.GameObjects.Image
  flight?: ProjectileArt
  trail: Phaser.GameObjects.Graphics
  position: Point
  direction: Point
  remaining: number
  speed: number
  animated?:ReturnType<typeof candyLoop>
  born?:number
}

export class EnemyAI {
  private states = new WeakMap<Enemy, State>()
  private temporary: Enemy[] = []
  private temporaryFallen: Enemy[] = []
  private owners = new WeakMap<Enemy, Enemy>()
  private projectiles: Projectile[] = []
  private navigation: Navigation
  private readonly radiusNavigation = new Map<number,Navigation>()
  private healingNavigation: Navigation
  private medicNavigation?: Navigation
  private serial = 0
  private planetNextFire=0
  private readonly attackers = new Map<Target, number>()
  private readonly grid = new Map<number, Enemy[]>()
  private warning: Phaser.GameObjects.Graphics
  private planetOutline?: Phaser.GameObjects.Graphics

  constructor(private scene: Phaser.Scene, private spawn: (near: Point, ally: boolean) => Enemy | undefined,
    private scale: number | ((enemy: Enemy) => number), private report: (message: string) => void,
    private map = ARENA_COLLISION, private effects?: EnemyEffects, private tactics = false, private world?: WorldId) {
    this.navigation = new Navigation(map)
    this.healingNavigation = new Navigation(map)
    this.warning = this.scene.add.graphics().setDepth(2)
  }

  get reinforcements(): readonly Enemy[] { return this.temporary }

  clearProjectiles(): void {
    for (const { image, flight, trail } of this.projectiles) { image?.destroy(); flight?.destroy(); trail.destroy() }
    this.projectiles.length = 0
  }

  update(enemies: readonly Enemy[], players: readonly Player[], allies: readonly Enemy[], time: number, delta: number): void {
    this.warning.clear()
    this.planetOutline?.clear()
    this.temporary = this.temporary.filter(enemy => {
      if (enemy.alive && time < enemy.expiresAt) return true
      if (!enemy.alive && !enemy.deathFinished(time)) {
        enemy.releaseCollider()
        this.temporaryFallen.push(enemy)
      } else enemy.destroy()
      return false
    })
    this.temporaryFallen=this.temporaryFallen.filter(enemy=>{
      if(enemy.deathFinished(time)){enemy.destroy();return false}
      enemy.render(time,delta)
      return true
    })
    const targets = [...players, ...allies].filter(actor => actor.alive)
    if (this.projectiles.length) this.projectiles = this.projectiles.filter(projectile => this.moveProjectile(projectile, targets, time, delta))
    if (!enemies.some(enemy => enemy.alive) && !this.temporary.length) return
    const targetPositions=targets.map(actor=>actor.position)
    this.navigation.update(targetPositions)
    for(const navigation of this.radiusNavigation.values())navigation.update(targetPositions)
    const wounded = enemies.filter(enemy => enemy.alive && enemy.life < enemy.maxLife * 0.8)

    const { attackers, grid } = this
    if (this.tactics) { attackers.clear(); grid.clear() }
    const actors = [...enemies, ...this.temporary]
    const cell = 64
    const cap = PLANET_DESIGN.patrolContract.simultaneousFire[players.length>1?'coop':'solo']
    let planetFire = actors.some(actor=>actor.planetId===PLANET_GRUNT)
      ? actors.filter(actor=>actor.alive && actor.planetId===PLANET_GRUNT && this.states.get(actor)?.intent).length +
        this.projectiles.filter(projectile=>projectile.enemy.planetId===PLANET_GRUNT).length : 0
    if (this.tactics) for (const actor of actors) {
      if (!actor.alive) continue
      const key = Math.floor(actor.position.y / cell) * 65536 + Math.floor(actor.position.x / cell)
      const neighbors = grid.get(key)
      if (neighbors) neighbors.push(actor)
      else grid.set(key, [actor])
    }
    for (const enemy of actors) {
      if (!enemy.alive || !enemy.definition) continue
      enemy.updateSlow(time)
      const tactical = this.tactics && enemy.profile?.visual !== 'spider'
      const previous = this.states.get(enemy)
      if (tactical && !targets.some(target => distance(enemy.position, target.position) < 790) &&
          !previous?.dash && !previous?.intent) {
        enemy.body.stop()
        continue
      }
      const state = previous ?? (tactical ? { number: this.serial, ready: time + attackJitter(this.serial++) } : { ready: 0 })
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
          state.ready = time + (intent.planetPower ? PLANET_DESIGN.patterns[intent.planetPower].recoveryMs +
            PLANET_DESIGN.patterns[intent.planetPower].activeMs : enemy.definition.cooldown) +
            (tactical && !intent.planetPower ? attackJitter(state.number!) * 0.6 : 0)
          this.resolve(enemy, intent, state, targets, time)
        }
        continue
      }

      const medic = enemy.planetId === 'alien-medic'
      const repair = PLANET_DESIGN.patterns['repair-pulse']
      const healReach = medic ? repair.reach : enemy.definition.range
      const injured = medic ? actors.filter(actor => actor.alive && actor.life < actor.maxLife) : wounded
      const support = enemy.archetype === 'healer' ? nearest(enemy.position,
        injured.filter(ally => ally !== enemy && (!medic || ally.canBeTargeted)), medic, this.map) : undefined
      const decoy = nearest(enemy.position, allies, true, this.map, COMBAT.ally.notice)
      let target: Target | undefined = decoy
      if (!target && tactical) {
        const retained = state.target?.alive && time < (state.targetUntil ?? 0) ? state.target : undefined
        let score = Infinity
        for (const player of players) {
          if (!player.alive) continue
          const next = approachScore(enemy.position, player.position, attackers.get(player) ?? 0, retained === player)
          if (next >= score || !clearPath(enemy.position, player.position, 0, this.map)) continue
          target = player
          score = next
        }
        if (target && (target !== retained || !retained)) {
          state.target = target
          state.targetUntil = time + 1000
        }
      }
      target ??= nearest(enemy.position, targets, true, this.map)
      if (tactical && target) attackers.set(target, (attackers.get(target) ?? 0) + 1)
      const inRange = (actor: Target, radius: number) => distance(enemy.position, actor.position) <= radius &&
        clearPath(enemy.position, actor.position, 0, this.map)
      const grunt=enemy.planetId===PLANET_GRUNT
      if (time >= state.ready && (!grunt || planetFire<cap && time>=this.planetNextFire)) {
        const ends = time + enemy.definition.windup
        if (support && inRange(support, healReach)) state.intent = {
          kind: 'heal', position: { ...support.position }, target: support,
          ends: medic ? time + repair.warningMs : ends, planetPower: medic ? 'repair-pulse' : undefined,
        }
        else if (target) {
          const summon = enemy.profile?.summon
          const charge = enemy.profile?.charge
          const dashPower = enemy.planetId === 'blade-scout' ? 'blade-dash' :
            enemy.planetId === 'shield-tank' ? 'shield-charge' : undefined
          if (dashPower) {
            const rule = PLANET_DESIGN.patterns[dashPower]
            if (inRange(target, rule.reach)) {
              const goal = clipPath(enemy.position, target.position, enemy.hitRadius, this.map)
              if (distance(enemy.position, goal) >= 1)
                state.intent = { kind: 'charge', position: goal, ends: time + rule.warningMs, planetPower: dashPower }
            }
          } else if (enemy.planetId === 'alien-technician' && this.canSummon(enemy)) {
            const rule = PLANET_DESIGN.patterns['drone-deploy']
            if (inRange(target, rule.reach)) state.intent = { kind: 'summon', position: this.summonPoint(enemy),
              ends: time + rule.warningMs, planetPower: 'drone-deploy' }
          }
          if (!state.intent && summon && time >= (state.summonReady ?? 0) && inRange(target, summon.range) && this.canSummon(enemy)) {
            state.intent = { kind: 'summon', position: this.summonPoint(enemy), ends }
          } else if (!state.intent && charge && time >= (state.chargeReady ?? 0) && inRange(target, charge.range) &&
              distance(enemy.position, target.position) > enemy.definition.range * 0.8) {
            const goal = clipPath(enemy.position, target.position, enemy.hitRadius, this.map)
            if (distance(enemy.position, goal) >= 20) state.intent = { kind: 'charge', position: goal, ends }
          }
          if (!state.intent && !support && inRange(target, enemy.archetype === 'healer' ? ENEMY_TUNING.supportReach : enemy.definition.range)) {
            const kind = ({
              shooter: enemy.projectileSpeed ? 'projectile' : 'beam', tank: 'area', charger: 'charge', explosive: 'explode',
              caller: enemy.planetId !== 'alien-technician' && this.canSummon(enemy) ? 'summon' : 'beam',
            } as const)[enemy.archetype as 'shooter' | 'tank' | 'charger' | 'explosive' | 'caller'] ?? 'strike'
            const position = kind === 'charge' ? clipPath(enemy.position, target.position, enemy.hitRadius, this.map) : { ...target.position }
            state.intent = { kind, position, ends }
          }
        }
      }
      if (state.intent) {
        if(grunt){planetFire++;this.planetNextFire=time+180}
        enemy.body.stop()
        const swing = enemy.profile?.visual === 'wolf' || enemy.profile?.visual === 'ent' || this.world === 'water' || this.world === 'desert'
        if (enemy.profile?.visual === 'spider' && targets.some(target => distance(enemy.position, target.position) < 280)) {
          sound('boss-warning', { cooldownMs: 300, priority: 4, gain: .5 })
        }
        if(this.world==='candy'){
          enemy.candySwing(state.intent.position,time,enemy.definition.windup,'warning')
          if(state.intent.kind==='charge')sound('candy-unicornio-aviso',{priority:3,gain:.49,cooldownMs:340})
        } else if (this.world === 'prehistoric') {
          const kind = state.intent.kind
          enemy.prehistoricSwing(state.intent.position,time,enemy.definition.windup,kind==='charge'?'charge':'attack','warning')
          if (kind === 'charge') prehistoricSound('triceratops-warning',{priority:3,gain:.49,cooldownMs:340})
          if (kind === 'projectile') prehistoricSound('dilo-warning',{priority:2,gain:.42,cooldownMs:340})
        } else if (enemy.planetId) {
          const kind=state.intent.kind
          enemy.planetSwing(state.intent.position,time,state.intent.ends-time,kind==='heal'||kind==='summon'||kind==='charge')
          const pattern=state.intent.planetPower??this.planetPattern(enemy,kind)
          if(pattern)sound(`planet-${pattern}-warning`,{priority:3,gain:.39,cooldownMs:220})
        }
        else enemy.anticipate(state.intent.position, time,
          swing && (this.world === 'water' || this.world === 'desert' || state.intent.kind === 'strike' || state.intent.kind === 'area') ? enemy.definition.windup * 2 : undefined)
        this.warn(enemy, state.intent)
      } else if (support && !inRange(support, healReach * 0.8)) {
        // Medic searches must not overwrite the shared hero pursuit field.
        const supportNavigation = medic ? this.medicNavigation ??= new Navigation(this.map, enemy.hitRadius) : this.healingNavigation
        supportNavigation.update([support.position])
        enemy.chase([support], supportNavigation, delta)
      }
      else if (tactical && target && !support && this.position(enemy, target, state.number!, grid, cell, delta, state.ready > time + 190)) continue
      else if ((support && inRange(support, healReach * 0.8)) ||
          (target && inRange(target, enemy.archetype === 'healer' ? ENEMY_TUNING.supportReach : enemy.definition.range * 0.78))) enemy.body.stop()
      else {
        let navigation=this.navigation
        if(enemy.hitRadius!==ENEMY_RADIUS){
          let own=this.radiusNavigation.get(enemy.hitRadius)
          if(!own){own=new Navigation(this.map,enemy.hitRadius);own.update(targetPositions);this.radiusNavigation.set(enemy.hitRadius,own)}
          navigation=own
        }
        enemy.chase(targets,navigation,delta)
      }
    }
    for (const enemy of this.temporary) enemy.render(time, delta)
  }

  private position(enemy: Enemy, target: Target, index: number, grid: ReadonlyMap<number, Enemy[]>, cell: number, delta: number, recovering: boolean): boolean {
    const origin = enemy.position
    const role = this.world === 'water' || this.world === 'desert'
      ? { basic: 'wolf', shooter: 'plant', healer: 'shaman', tank: 'ent' }[enemy.archetype as 'basic' | 'shooter' | 'healer' | 'tank']
      : enemy.profile?.visual
    const skillRange = enemy.definition!.range
    const range = role === 'shaman' ? Math.max(ENEMY_TUNING.supportReach * 1.8, enemy.profile?.summon?.range ?? 0) :
      role === 'wolf' && recovering ? skillRange + 29 : skillRange
    const desired = flank(origin, target.position, index, range, role)
    const row = Math.floor(origin.y / cell), col = Math.floor(origin.x / cell)
    let pushX = 0, pushY = 0
    for (let y = row - 1; y <= row + 1; y++) for (let x = col - 1; x <= col + 1; x++) {
      const neighbors = grid.get(y * 65536 + x)
      if (!neighbors) continue
      for (const other of neighbors) {
        if (other === enemy) continue
        const dx = origin.x - other.position.x, dy = origin.y - other.position.y
        const spacing = role === 'ent' || other.profile?.visual === 'ent' || other.profile?.visual === 'crab' ? 49 : 34
        const length = Math.hypot(dx, dy)
        if (length >= spacing) continue
        const weight = (spacing - length) / Math.max(1, length)
        pushX += length ? dx * weight : Math.cos(index * 2.4) * spacing
        pushY += length ? dy * weight : Math.sin(index * 2.4) * spacing
      }
    }
    const push = Math.hypot(pushX, pushY)
    const k = push > 34 ? 34 / push : 1
    const goal = { x: desired.x + pushX * k, y: desired.y + pushY * k }
    if (!clearPath(origin, goal, enemy.hitRadius, this.map)) {
      if (push < 1 || !clearPath(origin, desired, enemy.hitRadius, this.map)) return false
      enemy.moveToward(desired, enemy.definition!.speed, delta)
    } else if (distance(origin, goal) < 6) enemy.body.stop()
    else enemy.moveToward(goal, enemy.definition!.speed, delta)
    return true
  }

  private warn(enemy: Enemy, intent: Intent): void {
    const origin = enemy.position
    const color = intent.kind === 'heal' ? 0x7dff99 : 0xff795b
    const g = this.warning
    if (intent.planetPower === 'repair-pulse' || intent.planetPower === 'drone-deploy') {
      const radius = PLANET_DESIGN.patterns[intent.planetPower].radiusOrHalfWidth
      g.fillStyle(0x7dff99, .13).fillCircle(intent.position.x, intent.position.y, radius)
      const outline = this.planetOutline ??= threatContourLayer(this.scene).setName('planet-ordinary-warning')
      threatContour(outline, 0x7dff99, false, ink => ink.strokeCircle(intent.position.x, intent.position.y, radius))
      return
    }
    const dashRule = intent.planetPower && intent.kind === 'charge' ? PLANET_DESIGN.patterns[intent.planetPower] : undefined
    if (dashRule) {
      const dx = intent.position.x - origin.x, dy = intent.position.y - origin.y
      const length = Math.hypot(dx, dy)
      if (!length) return
      const x = -dy * dashRule.radiusOrHalfWidth / length, y = dx * dashRule.radiusOrHalfWidth / length
      const corners = [
        {x: origin.x+x, y: origin.y+y}, {x: intent.position.x+x, y: intent.position.y+y},
        {x: intent.position.x-x, y: intent.position.y-y}, {x: origin.x-x, y: origin.y-y},
      ]
      g.fillStyle(color, .18).fillPoints(corners, true)
      const outline = this.planetOutline ??= threatContourLayer(this.scene).setName('planet-ordinary-warning')
      threatContour(outline, color, false, ink => ink.strokePoints(corners, true))
      return
    }
    if (intent.kind === 'beam' || intent.kind === 'projectile' || intent.kind === 'charge' || intent.kind === 'heal') {
      g.lineStyle(intent.kind === 'charge' ? 17 : 10, color, 0.26)
        .lineBetween(origin.x, origin.y, intent.position.x, intent.position.y)
      g.lineStyle(2, color, 0.95).lineBetween(origin.x, origin.y, intent.position.x, intent.position.y)
    } else if (intent.kind === 'summon' && enemy.profile?.summon) {
      g.fillStyle(0xc69cff, 0.25).fillCircle(intent.position.x, intent.position.y, 26)
      g.lineStyle(2, 0xc69cff, 0.95).strokeCircle(intent.position.x, intent.position.y, 26)
    } else {
      const radius = intent.kind === 'strike' && enemy.archetype === 'healer' ? ENEMY_TUNING.supportReach : enemy.definition!.range
      g.fillStyle(color, 0.19).fillCircle(origin.x, origin.y, radius)
      g.lineStyle(2, color, 0.95).strokeCircle(origin.x, origin.y, radius)
    }
  }

  /** Do not label generic fallback attacks as an authored support power. */
  private planetPattern(enemy: Enemy, kind: Intent['kind']): PlanetPatternId|undefined {
    if(kind==='projectile'&&(enemy.planetId===PLANET_GRUNT||enemy.planetId==='pulse-drone')||
       kind==='heal'&&enemy.planetId==='alien-medic'||
       kind==='summon'&&enemy.planetId==='alien-technician'||
       kind==='charge'&&enemy.planetId==='shield-tank')return planetEnemyPattern(enemy.planetId)
  }

  private resolve(enemy: Enemy, intent: Intent, state: State, targets: readonly Target[], time: number): void {
    const origin = enemy.position
    const camera = this.scene.cameras.main
    const visible = Math.abs(origin.x - camera.scrollX - camera.width / 2) <= camera.width / (2 * camera.zoom) + 60 &&
      Math.abs(origin.y - camera.scrollY - camera.height / 2) <= camera.height / (2 * camera.zoom) + 60
    const audible = (id: Sfx, priority = 1) => {
      if (visible) sound(id, { cooldownMs: 280, gain: .4, priority })
    }
    if (this.world === 'prehistoric')
      enemy.prehistoricSwing(intent.position,time,intent.kind==='charge'?650:360,intent.kind==='charge'?'charge':'attack','active')
    if(this.world==='candy'&&intent.kind!=='charge')enemy.candySwing(intent.position,time,360,'active')
    const power = intent.planetPower ? PLANET_DESIGN.patterns[intent.planetPower] : undefined
    const planetPattern=intent.planetPower??this.planetPattern(enemy,intent.kind)
    if(enemy.planetId)enemy.planetSwing(intent.position,time,power?.activeMs??(intent.kind==='charge'?650:360),
      intent.kind==='heal'||intent.kind==='summon'||intent.kind==='charge')
    const planetImpact=(at:Point)=>{if(planetPattern){planetEnemyImpact(this.scene,planetPattern,at);audible(`planet-${planetPattern}-impact`,2)}}
    if (intent.kind === 'heal') {
      const target = intent.target
      const repair = intent.planetPower === 'repair-pulse' ? PLANET_DESIGN.patterns['repair-pulse'] : undefined
      if (target?.alive && (!repair || target.canBeTargeted && distance(intent.position, target.position) <= repair.radiusOrHalfWidth) &&
          distance(origin, target.position) <= (repair?.reach ?? enemy.definition!.range) && clearPath(origin, target.position, 0, this.map)) {
        const amount = repair ? target.maxLife * repair.heal.fractionMaxLife : ENEMY_TUNING.heal * this.damageScale(enemy)
        target.life = Math.min(target.maxLife, target.life + amount)
        if (enemy.profile?.visual === 'shaman') this.effects?.play('shaman-heal', target.position, time, { duration: 720 })
        if (this.world === 'water' || this.world === 'desert') this.waterEffect('heal-ring', target.position)
        if(this.world==='candy')candyBurst(this.scene,'lollipop-heal',target.position,65)
        if(planetPattern)planetImpact(target.position)
        else audible(this.world==='candy'?'candy-bruja-curacion':this.world === 'water' ? audioMapping.healer : this.world === 'desert' ? 'desert-mummy-heal' : 'shaman-heal')
        if(this.world==='prehistoric'){
          prehistoricBurst(this.scene,'nest-heal',target.position,65)
          if(visible)prehistoricSound('nest-heal',{cooldownMs:300,gain:.43})
        }
        this.report('Sanador: curación enemiga')
      }
      return
    }
    if (intent.kind === 'summon') {
      if (!this.canSummon(enemy)) return
      const summon = this.spawn(enemy.profile?.summon || intent.planetPower === 'drone-deploy' ? intent.position : this.summonPoint(enemy), false)
      if (summon) {
        summon.expiresAt = time + COMBAT.enemySummon.duration
        this.temporary.push(summon)
        this.owners.set(summon, enemy)
        if(planetPattern)planetImpact(summon.position)
        if (enemy.profile?.summon) {
          state.summonReady = time + enemy.profile.summon.interval
          this.effects?.play('shaman-summon', summon.position, time, { duration: 890 })
          if (this.world === 'water') {
            this.waterEffect('summon-ring', summon.position)
            audible(audioMapping.summon)
          } else if (this.world === 'desert') {
            this.waterEffect('summon-ring', summon.position)
            audible('desert-mummy-summon')
          } else if(this.world==='candy'){
            candyBurst(this.scene,'lollipop-summon',summon.position,65)
            audible('candy-bruja-conjuro',2)
          } else if(this.world==='prehistoric'){
            prehistoricBurst(this.scene,'nest-summon',summon.position,65)
            if(visible)prehistoricSound('pteranodon-call',{priority:2,cooldownMs:320,gain:.42})
          }
        }
        this.report('Invocador enemigo: refuerzo temporal')
      }
      return
    }
    if (intent.kind === 'charge') {
      if (this.world==='prehistoric') {
        prehistoricBurst(this.scene,'triceratops-charge',origin,72)
        if(visible)prehistoricSound('triceratops-charge',{priority:3,cooldownMs:280,gain:.43})
      } else if(this.world==='candy'){audible('candy-unicornio-embestida',3);candyBurst(this.scene,'unicorn-charge',origin,72)}
      else if(planetPattern)audible(`planet-${planetPattern}-impact`,2)
      else if (enemy.profile?.visual === 'spider') audible('boss-impact', 4)
      else if (this.world === 'water') audible(audioMapping.tank, 2)
      else if (this.world === 'desert') { audible('desert-scarab-charge', 2); this.waterEffect('charge-dust', origin) }
      else if (enemy.profile?.visual === 'ent') audible('ent-charge', 2)
      if(this.world==='candy')enemy.candySwing(intent.position,time,650,'active')
      state.dash = { goal: intent.position, previous: { ...origin }, until: time + (power?.activeMs ?? 650), hit: new Set(),
        speed: power ? distance(origin, intent.position) * 1000 / power.activeMs : undefined,
        width: power?.radiusOrHalfWidth, pattern: intent.planetPower }
      if (enemy.profile?.charge) {
        state.chargeReady = time + enemy.profile.charge.interval
        this.effects?.play('ent-charge', origin, time, { end: intent.position, duration: 620 })
      }
      return
    }
    if (intent.kind === 'projectile') {
      const distanceToMark = distance(origin, intent.position)
      if (distanceToMark > 0) {
        if(this.world==='prehistoric'){if(visible)prehistoricSound('dilo-spit',{cooldownMs:280,gain:.4})}
        else if(planetPattern)audible(`planet-${planetPattern}-impact`,2)
        else audible(this.world==='candy'?'candy-regaliz-disparo':this.world === 'water' ? audioMapping.shooter : this.world === 'desert' ? 'desert-poison-shot' : 'plant-shot')
        const direction = { x: (intent.position.x - origin.x) / distanceToMark, y: (intent.position.y - origin.y) / distanceToMark }
        const water = this.world === 'water'
        const flight = this.world === 'desert' ? polishFlight(this.scene, origin, Math.atan2(direction.y, direction.x), 'poison', time) : undefined
        const animated=this.world==='candy'?candyLoop(this.scene,'donut-projectile',origin,30):
          this.world==='prehistoric'?prehistoricLoop(this.scene,'dilo-projectile',origin,28):undefined
        const image = animated?.image.setDepth(5)??(water ? waterImage(this.scene, origin, 'bubble-shot', 17)?.setDepth(5) : this.world === 'desert' ? desertImage(this.scene, origin, 'poison-shot', 22)?.setDepth(5).setRotation(Math.atan2(direction.y, direction.x)) : undefined)
        if (flight) image?.destroy()
        const trail = boltTrail(this.scene, origin, Math.atan2(direction.y, direction.x), water ? 'water' : planetPattern ? 'magic' : 'seed',
          water ? 0x8feaff : planetPattern ? 0x78edff : 0xacf270)
        this.projectiles.push({ enemy, image: flight ? undefined : image, flight, trail, position: { ...origin }, direction,
          remaining: distanceToMark, speed: enemy.projectileSpeed!, animated,born:time })
      }
      return
    }
    if (this.world === 'prehistoric' && enemy.profile?.visual === 'velociraptor') {
      prehistoricBurst(this.scene,'raptor-claw',intent.position,52,290)
      if(visible)prehistoricSound('raptor-bite',{cooldownMs:260,gain:.4})
    }
    else if (this.world === 'water' && enemy.profile?.visual === 'axolotl') audible(audioMapping.basic)
    else if (this.world === 'desert' && enemy.profile?.visual === 'ant-soldier') audible('desert-ant')
    else if (enemy.profile?.visual === 'wolf') audible('wolf-attack')
    else if(this.world==='candy'&&enemy.archetype==='basic')audible('candy-gominola-impacto-1')
    const beam = intent.kind === 'beam'
    const range = enemy.archetype === 'healer' ? ENEMY_TUNING.supportReach : enemy.definition!.range
    for (const target of targets) {
      if (beam
        ? traceFraction(origin, intent.position, target.position, ENEMY_TUNING.shooterWidth) !== undefined
        : distance(origin, target.position) <= range) {
        const dealt=this.damage(enemy,target,time)
        if(dealt>0&&this.world==='prehistoric'&&enemy.profile?.visual==='velociraptor')
          prehistoricBurst(this.scene,'raptor-impact',target.position,46,300)
        if(dealt>0&&this.world==='candy'&&enemy.archetype==='basic')candyBurst(this.scene,'gominola-impact',target.position,58)
      }
    }
    if (intent.kind === 'explode') enemy.hit(enemy.life, time)
  }

  private waterEffect(id: string, at: Point): void {
    const art = (this.world === 'desert' ? desertImage : waterImage)(this.scene, at, id, 68)?.setDepth(4)
    if (art) this.scene.tweens.add({ targets: art, alpha: 0, duration: 430, onComplete: () => art.destroy() })
  }

  private advanceDash(enemy: Enemy, state: State, targets: readonly Target[], time: number, delta: number): void {
    const dash = state.dash!
    for (const target of targets) {
      if (!dash.hit.has(target) &&
          (!dash.pattern || clearPath(enemy.position, target.position, 0, this.map)) &&
          traceFraction(dash.previous, enemy.position, target.position, dash.width ?? ENEMY_TUNING.chargeWidth) !== undefined) {
        dash.hit.add(target)
        const dealt = this.damage(enemy, target, time)
        if(dealt&&this.world==='candy'){
          candyBurst(this.scene,'unicorn-impact',target.position,75)
          sound('candy-unicornio-impacto',{priority:3,gain:.48,cooldownMs:180})
        }
        if (dealt && this.world === 'prehistoric') {
          prehistoricBurst(this.scene,'triceratops-impact',target.position,76)
          prehistoricSound('triceratops-impact',{priority:3,gain:.48,cooldownMs:180})
        }
        if(dealt&&dash.pattern)planetEnemyImpact(this.scene,dash.pattern,target.position)
        if (dealt && enemy.profile?.visual === 'spider') this.effects?.play('spider-impact', target.position, time, { duration: 620 })
      }
    }
    if (time >= dash.until || distance(enemy.position, dash.goal) < 3) {
      state.dash = undefined
      enemy.body.stop()
    } else {
      dash.previous = { ...enemy.position }
      enemy.moveToward(dash.goal, dash.speed ?? ENEMY_TUNING.chargeSpeed, delta)
    }
  }

  private summonPoint(enemy: Enemy): Point {
    return { x: enemy.position.x + 28, y: enemy.position.y + 14 }
  }

  private canSummon(enemy: Enemy): boolean {
    if(enemy.planetId==='alien-technician'){
      const drones=this.temporary.filter(actor=>actor.alive&&actor.planetId==='pulse-drone')
      const limits=PLANET_DESIGN.patterns['drone-deploy'].spawn
      return drones.length<limits.maxPerEncounter&&drones.filter(actor=>this.owners.get(actor)===enemy).length<limits.maxPerCaster
    }
    const config = enemy.profile?.summon
    return config ? this.temporary.filter(actor => actor.alive && this.owners.get(actor) === enemy).length < config.limit :
      this.temporary.length < COMBAT.enemySummon.limit
  }

  private moveProjectile(projectile: Projectile, targets: readonly Target[], time: number, delta: number): boolean {
    const { enemy, image, flight, trail, position, direction } = projectile
    projectile.animated?.setTime(time-(projectile.born??time))
    const step = Math.min(projectile.remaining, projectile.speed * delta / 1000)
    const goal = { x: position.x + direction.x * step, y: position.y + direction.y * step }
    const end = clipPath(position, goal, 4, this.map)
    let impact: Target | undefined
    let first = Infinity
    for (const target of targets) {
      if (!target.alive) continue
      const fraction = traceFraction(position, end, target.position, (target instanceof Enemy ? ENEMY_RADIUS : PLAYER_RADIUS) + 4)
      if (fraction !== undefined && fraction < first && clearPath(position, target.position, 0, this.map)) {
        first = fraction
        impact = target
      }
    }
    if (impact) {
      const dealt = this.damage(enemy, impact, time, position)
      if (dealt > 0 && this.world === 'candy') {
        sound('candy-regaliz-impacto',{cooldownMs:260,gain:.38})
        candyBurst(this.scene,'donut-impact',{x:position.x+(end.x-position.x)*first,y:position.y+(end.y-position.y)*first},66)
      }
      if (dealt > 0 && this.world === 'prehistoric') {
        prehistoricSound('dilo-impact',{cooldownMs:260,gain:.38})
        prehistoricBurst(this.scene,'dilo-impact',impact.position,54,360)
      }
      if (dealt > 0 && this.world === 'desert') sound('desert-poison-hit', { cooldownMs: 260, gain: .38 })
      const water = this.world === 'water'
      const point={ x: position.x + (end.x - position.x) * first, y: position.y + (end.y - position.y) * first }
      const pattern=this.planetPattern(enemy,'projectile')
      if(dealt>0&&pattern)planetEnemyImpact(this.scene,pattern,point)
      boltImpact(this.scene,point,Math.atan2(direction.y,direction.x),
        water?0x8feaff:pattern?0x78edff:0xacf270,water?'water':pattern?'magic':this.world==='desert'?'poison':'seed')
    }
    projectile.remaining -= step
    if (impact || end !== goal || projectile.remaining <= 0) {
      image?.destroy()
      flight?.destroy()
      trail.destroy()
      return false
    }
    projectile.position = end
    flight?.move(end, time)
    image?.setPosition(end.x, end.y)
    trail.setPosition(end.x, end.y)
    return true
  }

  private damageScale(enemy: Enemy): number {
    return typeof this.scale === 'number' ? this.scale : this.scale(enemy)
  }

  private damage(enemy: Enemy, target: Target, time: number, origin = enemy.position): number {
    if (!target.alive || !clearPath(origin, target.position, 0, this.map)) return 0
    const amount = enemy.definition!.damage * this.damageScale(enemy)
    const dealt = target instanceof Enemy ? target.hit(amount, time) : target.hurt(amount, time)
    floatDamage(this.scene, target.position, dealt, false, true)
    if (dealt > 0) this.report(`${enemy.definition!.name}: ${dealt.toFixed(1)} daño recibido${!(target instanceof Enemy) && target.species === 'panda' ? ' · Fortaleza' : ''}`)
    return dealt
  }
}
