import { hostileLane, magicBloom } from '../graphics/combat-magic.ts'
import { qa02ThreatLayer, qa02Threat, qa02Lane } from '../graphics/qa02-art.ts'
import type Phaser from 'phaser'
import { sound } from '../audio/game-audio.ts'
import { audioMapping, bossEffects } from '../content/water/assets.ts'
import { WaterBossClock, type WaterBossId, type WaterBossPattern } from '../content/water/rules.ts'
import { distance, traceFraction } from '../domain/combat.ts'
import { waterImage } from '../graphics/water-art.ts'
import { canOccupy, clearPath, clipPath, type CollisionMap, type Point } from './arena.ts'
import { distantAttacker } from './boss-retaliation.ts'
import { Enemy, nearest } from './enemy.ts'
import { Navigation } from './navigation.ts'
import type { Player } from './player.ts'
import { floatDamage } from './skills.ts'

const LABELS = {
  'claw-sweep': 'Barrido de pinzas', 'shell-charge': 'Carga de caparazón',
  'tidal-charge': 'Embestida de marea', 'trident-strike': 'Golpe de tridente',
  'tentacle-slam': 'Golpe de tentáculo', 'abyss-beam': 'Rayo abisal', 'abyss-whirlpool': 'Remolino abisal',
} as const

export interface BossBehavior {
  readonly phase: number
  readonly tell: string | undefined
  update(players: readonly Player[], allies: readonly Enemy[], time: number, delta: number): void
  destroy(): void
  motion?(player: Player): void
}

type Strike = {
  pattern: WaterBossPattern
  origin: Point
  target: Point
  end: Point
  hit: Map<Player | Enemy, number>
  previous: Point
}

export class WaterBoss implements BossBehavior {
  private readonly clock: WaterBossClock
  private readonly navigation: Navigation
  private readonly warning: Phaser.GameObjects.Graphics
  private readonly qa02Outline: Phaser.GameObjects.Graphics
  private strike?: Strike
  private effect?: Phaser.GameObjects.Image
  private active = false
  phase = 1
  tell: string | undefined

  constructor(private scene: Phaser.Scene, private actor: Enemy, private kind: WaterBossId,
    private scale: number, private map: CollisionMap, soloRecovery: number) {
    this.clock = new WaterBossClock(kind, soloRecovery)
    this.navigation = new Navigation(map, actor.hitRadius)
    this.warning = scene.add.graphics().setDepth(2.5)
    this.qa02Outline = qa02ThreatLayer(scene)
  }

  update(players: readonly Player[], allies: readonly Enemy[], time: number, delta: number): void {
    this.warning.clear()
    this.qa02Outline.clear()
    this.active = false
    if (!this.actor.alive || !this.actor.canBeTargeted || !players.some(p=>p.alive)) {
      this.actor.body.stop()
      this.tell = undefined
      this.effect?.setVisible(false)
      return
    }
    this.actor.updateSlow(time)
    const at = this.actor.position
    const target = () => nearest(at, players, true, this.map, 435)
    const cue = this.clock.update(time, this.actor.life / this.actor.maxLife, () => target()?.position,
      () => distantAttacker(this.actor, players, this.map, time)?.position, at)
    this.phase = cue.phase
    if (cue.stage === 'rest' || cue.stage === 'recovery') {
      this.tell = undefined
      this.effect?.setVisible(false)
      // The Kraken advances only between attacks and when a visible player is nearby.
      // It remains an arena anchor at long range, preserving remote retaliation.
      if(this.kind==='kraken'&&!target()){this.actor.body.stop();return}
      this.pursue(players,delta)
      return
    }
    if (cue.changed && cue.stage === 'warning' && cue.pattern && cue.target) {
      const origin = { ...at }
      const pattern = cue.pattern
      const length = distance(origin, cue.target)
      const reach = 'length' in pattern ? pattern.length : 0
      const end = length > 0 && reach ? clipPath(origin, {
        x: origin.x + (cue.target.x - origin.x) * reach / length,
        y: origin.y + (cue.target.y - origin.y) * reach / length,
      }, Math.max(pattern.id==='shell-charge'||pattern.id==='tidal-charge'?this.actor.hitRadius:0, 'width' in pattern ? pattern.width / 2 : 0), this.map) : origin
      const mark = pattern.id === 'claw-sweep' ? origin : cue.target
      this.strike = { pattern, origin, end, target: mark, hit: new Map(), previous: origin }
      this.actor.anticipate(cue.target, time, pattern.warningMs + pattern.activeMs)
      sound(this.kind === 'kraken' ? audioMapping['kraken-warning'] : audioMapping[this.kind],
        { priority: 4, cooldownMs: 1000, gain: .54 })
    }
    const strike = this.strike
    if (!strike) return
    const active = this.active = cue.stage === 'active'
    this.tell = LABELS[strike.pattern.id]
    this.draw(strike, active)
    if (!active) {
      this.actor.body.stop()
      return
    }
    if (cue.changed) {
      this.effect?.destroy()
      const pattern = strike.pattern
      const center = { x: (strike.origin.x + strike.end.x) / 2, y: (strike.origin.y + strike.end.y) / 2 }
      this.effect = 'radius' in pattern
        ? waterImage(this.scene, strike.target, bossEffects[pattern.id], pattern.radius * 1.7, pattern.radius * 1.1)
        : waterImage(this.scene, center, bossEffects[pattern.id], Math.max(1, distance(strike.origin, strike.end)), pattern.width * .75)
      this.effect?.setDepth(2.6).setAlpha(.54)
      if ('width' in pattern) this.effect?.setRotation(Math.atan2(strike.end.y - strike.origin.y, strike.end.x - strike.origin.x))
      if (this.kind === 'kraken') sound(strike.pattern.id === 'abyss-beam' ? audioMapping['kraken-beam'] :
        strike.pattern.id === 'abyss-whirlpool' ? audioMapping.whirlpool : audioMapping['kraken-impact'], { priority: 4, gain: .55 })
    }
    const rush = strike.pattern.id === 'shell-charge' || strike.pattern.id === 'tidal-charge'
    const current = { ...this.actor.position }, previous = strike.previous
    strike.previous = current
    if (rush && 'length' in strike.pattern) this.actor.moveToward(strike.end, strike.pattern.length * 1000 / strike.pattern.activeMs, delta)
    else this.actor.body.stop()
    for (const actor of [...players, ...allies]) {
      const { pattern, origin, end, target, hit } = strike
      if (!actor.alive || !clearPath(origin, actor.position, 0, this.map)) continue
      const whirlpool = pattern.id === 'abyss-whirlpool'
      const radius = 'radius' in pattern ? pattern.radius : 0
      const inside = 'width' in pattern ? (rush
        ? distance(current,actor.position)<=pattern.width/2 || traceFraction(previous,current,actor.position,pattern.width/2)!==undefined
        : traceFraction(origin, end, actor.position, pattern.width / 2) !== undefined) :
        whirlpool ? Math.hypot(actor.position.x - target.x, (actor.position.y - target.y) / .72) <= radius :
          distance(target, actor.position) <= radius
      if (!inside) continue
      const prior = hit.get(actor)
      if (prior !== undefined && (!whirlpool || time - prior < 1000)) continue
      hit.set(actor, time)
      const amount = (this.actor.definition?.damage ?? 18) * this.scale * (whirlpool ? .65 : this.phase === 2 ? 1.15 : 1)
      const dealt = actor instanceof Enemy ? actor.hit(amount, time) : actor.hurt(amount, time)
      floatDamage(this.scene, actor.position, dealt, false, true)
    }
  }

  private pursue(players:readonly Player[],delta:number):void {
    const living=players.filter(p=>p.alive),origin=this.actor.position
    const target=nearest(origin,living)
    if(!target){this.actor.body.stop();return}
    const king=this.kind==='kraken',standOff=king?230:this.kind==='crab-captain'?85:130
    const range=distance(origin,target.position),radius=this.actor.hitRadius
    if(range<=standOff&&clearPath(origin,target.position,0,this.map)){this.actor.body.stop();return}
    const ratio=Math.max(0,1-standOff/Math.max(1,range))
    const preferred={x:origin.x+(target.position.x-origin.x)*ratio,y:origin.y+(target.position.y-origin.y)*ratio}
    this.navigation.update(living.map(p=>p.position))
    const goal=range>standOff&&canOccupy(preferred,radius,this.map)&&clearPath(origin,preferred,radius,this.map)
      ?preferred:this.navigation.waypoint(origin)
    if(!goal){this.actor.body.stop();return}
    const safe=clipPath(origin,goal,radius,this.map)
    if(distance(origin,safe)<1){this.actor.body.stop();return}
    const speed=king?(this.phase===2?65:48):this.actor.definition?.speed??68
    this.actor.moveToward(safe,speed,delta)
  }

  motion(player: Player): void {
    const strike = this.strike
    if (!this.active || !this.actor.alive || !player.alive || strike?.pattern.id !== 'abyss-whirlpool' ||
        !clearPath(strike.origin, player.position, 0, this.map)) return
    const x = strike.target.x - player.position.x, y = strike.target.y - player.position.y
    if (Math.hypot(x, y / .72) > strike.pattern.radius) return
    const length = Math.max(1, Math.hypot(x, y))
    const { velocity } = player.body
    player.body.setVelocity(velocity.x + x * 55 / length, velocity.y + y * 55 / length)
  }

  private draw({ pattern, origin, target, end }: Strike, active: boolean): void {
    const color = active ? 0xff745d : 0xffcf78
    const g = this.warning
    if ('width' in pattern) {
      g.lineStyle(pattern.width, color, active ? .38 : .20).lineBetween(origin.x, origin.y, end.x, end.y)
        .lineStyle(2, 0xffead1, .95).lineBetween(origin.x, origin.y, end.x, end.y)
      if (active) hostileLane(g,origin,end,pattern.width/2,'water')
      qa02Threat(this.qa02Outline, color, active, out => qa02Lane(out, origin, end, pattern.width/2))
      return
    }
    const width = 2 * pattern.radius
    const height = width * (pattern.id === 'abyss-whirlpool' ? .72 : 1)
    g.fillStyle(color, active ? .42 : .18).fillEllipse(target.x, target.y, width, height)
      .lineStyle(3, color, 1).strokeEllipse(target.x, target.y, width, height)
      .lineStyle(1, 0xffead1, .78).strokeEllipse(target.x, target.y, width - 10, height - 10)
    if (active) magicBloom(g,target,pattern.radius,'water',.85,height/width)
    qa02Threat(this.qa02Outline, color, active, out => out.strokeEllipse(target.x, target.y, width, height))
  }

  destroy(): void {
    this.warning.destroy()
    this.qa02Outline.destroy()
    this.effect?.destroy()
  }
}
