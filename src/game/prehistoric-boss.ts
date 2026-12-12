import { hostileLane, magicBloom } from '../graphics/combat-magic.ts'
import type Phaser from 'phaser'
import { prehistoricPatternSound, prehistoricSound } from '../audio/game-audio.ts'
import type { PrehistoricBossId } from '../content/prehistoric/bestiary.ts'
import { PREHISTORIC_THREAT_WINDOW, PrehistoricBossClock, prehistoricPatternContains } from '../content/prehistoric/boss-rules.ts'
import { prehistoricBurst, prehistoricLoop, type PrehistoricPose } from '../graphics/prehistoric-actors.ts'
import { canOccupy, clearPath, clipPath, type CollisionMap, type Point } from './arena.ts'
import { Enemy, nearest } from './enemy.ts'
import { Navigation } from './navigation.ts'
import type { Player } from './player.ts'
import { threatContour, threatContourLayer } from './prehistoric-threat-art.ts'
import { floatDamage } from './skills.ts'
import type { BossBehavior } from './water-boss.ts'

const movement: Record<PrehistoricBossId, { speed: number; stop: number }> = {
  'dimetrodon-alfa': { speed: 82, stop: 142 },
  'anquilosaurio-igneo': { speed: 62, stop: 106 },
  'rey-de-la-prehistoria': { speed: 76, stop: 116 },
}

export class PrehistoricBoss implements BossBehavior {
  private readonly clock: PrehistoricBossClock
  private readonly graphic: Phaser.GameObjects.Graphics
  private readonly navigation: Navigation
  private readonly outline: Phaser.GameObjects.Graphics
  private readonly hit = new Set<Player | Enemy>()
  private serial = -1
  private flight?: ReturnType<typeof prehistoricLoop>
  private flightSerial = -1
  private stage = 'rest'
  private emissionUntil = -Infinity
  phase = 1
  tell: string | undefined
  get warningActive(): boolean { return this.stage === 'warning' || this.stage === 'active' }
  constructor(private scene: Phaser.Scene,private actor: Enemy,private id: PrehistoricBossId,
    private scale: number,private map: CollisionMap,private onHit: () => void,
    private onPattern: (id: string) => void,recoveryScale = 1) {
    this.clock = new PrehistoricBossClock(id,recoveryScale)
    this.navigation = new Navigation(map, actor.hitRadius)
    this.graphic = scene.add.graphics().setDepth(2.5)
    this.outline = threatContourLayer(scene)
  }
  update(players: readonly Player[], allies: readonly Enemy[], time: number, delta: number) {
    const g = this.graphic.clear(), p = this.actor.position
    this.outline.clear()
    const active = this.actor.alive && this.actor.canBeTargeted
    const cue = this.clock.update(time, active, this.actor.life/this.actor.maxLife, p,
      active ? players.map(h => ({...h.position,alive:h.alive,visible:clearPath(p,h.position,0,this.map),
        attackedRecently:this.actor.wasHitBy(h,time,PREHISTORIC_THREAT_WINDOW)})) : [])
    if (cue.phase > this.phase && this.id === 'rey-de-la-prehistoria') {
      prehistoricBurst(this.scene,'rex-phase-two',p,210,850)
      prehistoricSound('rex-phase-two')
      this.emissionUntil = time+850
      if (cue.stage === 'rest') this.actor.prehistoricSwing(p,time,850,'phase-two')
    }
    this.phase = cue.phase
    const before = this.stage
    this.stage = cue.stage
    if (this.flight && (cue.stage !== 'warning' || cue.serial !== this.flightSerial)) {
      this.flight.image.destroy(); this.flight = undefined
    }
    if (cue.stage === 'rest') {
      this.tell = undefined
      if (active && time >= this.emissionUntil) this.pursue(players, time, delta)
      else this.actor.body.stop()
      return
    }
    // Preserve the anchored attack area and the full recovery animation.
    this.actor.body.stop()
    const {pattern, origin, target, stage} = cue
    if (this.serial !== cue.serial) {
      this.serial = cue.serial
      this.hit.clear()
      prehistoricPatternSound(pattern.id,'warning')
    }
    if (before !== stage && (time >= this.emissionUntil || stage !== 'recovery')) {
      const duration = stage === 'warning' ? pattern.warningMs : stage === 'active' ? pattern.activeMs : pattern.recoverMs
      this.actor.prehistoricSwing(target,time,duration,pattern.bodyClip as PrehistoricPose,stage)
    }
    if (stage === 'recovery') { this.tell = undefined; return }
    this.tell = pattern.name
    let area: Point = pattern.shape === 'ring' ? origin : target
    const color = stage === 'active' ? 0xff7959 : 0xffd385
    if (pattern.shape === 'lane') {
      const d = Math.hypot(target.x-origin.x,target.y-origin.y)
      if (d < 1) return
      area = clipPath(origin,{x:origin.x+(target.x-origin.x)*pattern.reach/d,y:origin.y+(target.y-origin.y)*pattern.reach/d},0,this.map)
      const len = Math.hypot(area.x-origin.x,area.y-origin.y)
      if (len < 1) return
      const x = (origin.y-area.y)*pattern.radius/len, y = (area.x-origin.x)*pattern.radius/len
      const edges = [{x:origin.x+x,y:origin.y+y},{x:area.x+x,y:area.y+y},
        {x:area.x-x,y:area.y-y},{x:origin.x-x,y:origin.y-y}]
      g.fillStyle(color,stage==='active'?.38:.17).fillPoints(edges,true)
      if (stage === 'active') hostileLane(g,origin,area,pattern.radius,'earth')
      threatContour(this.outline,color,stage==='active',g=>g.strokePoints(edges,true))
    } else {
      g.fillStyle(color,stage==='active'?.38:.17).fillCircle(area.x,area.y,pattern.radius)
      if (stage === 'active') magicBloom(g,area,pattern.radius,pattern.id==='rex-meteor'?'ember':'earth',.75)
      threatContour(this.outline,color,stage==='active',g=>g.strokeCircle(area.x,area.y,pattern.radius))
    }
    if (stage === 'warning' && pattern.id === 'rex-meteor' && cue.elapsed >= pattern.warningMs - 410) {
      // The descending art does not cause damage. The existing active cue is
      // the only impact, and still uses the fixed warning center.
      if (this.flightSerial !== cue.serial) {
        this.flightSerial = cue.serial
        this.flight = prehistoricLoop(this.scene,'meteor-fall',target,85)
        prehistoricPatternSound(pattern.id,'fall')
      }
      const elapsed = cue.elapsed - (pattern.warningMs-410), remaining = 1 - elapsed/410
      this.flight?.setTime(elapsed)
      this.flight?.image.setPosition(target.x + 82*remaining,target.y-200*remaining).setDepth(5)
    }
    if (stage !== 'active') return
    if (before !== 'active') {
      if (!cue.remote) this.onPattern(pattern.id)
      prehistoricPatternSound(pattern.id,'active')
      const effectAt = pattern.shape === 'lane' ? {x:(origin.x+area.x)/2,y:(origin.y+area.y)/2} : area
      prehistoricBurst(this.scene,pattern.vfx,effectAt,Math.min(190,pattern.radius*2),pattern.activeMs)
    }
    for (const actor of [...players,...allies]) {
      if (!actor.alive || this.hit.has(actor) ||
        !prehistoricPatternContains(pattern,origin,area,actor.position,clearPath(origin,actor.position,0,this.map))) continue
      this.hit.add(actor)
      const amount = (this.actor.definition?.damage ?? 23)*this.scale*pattern.damageFactor
      const byEnemy = actor instanceof Enemy
      const dealt = byEnemy ? actor.hit(amount,time) : actor.hurt(amount,time)
      if (!byEnemy && dealt > 0) this.onHit()
      floatDamage(this.scene,actor.position,dealt,false,true)
    }
  }
  private pursue(players: readonly Player[], time: number, delta: number): void {
    this.actor.updateSlow(time)
    const living = players.filter(player => player.alive)
    const origin = this.actor.position
    const target = nearest(origin, living)
    if (!target) { this.actor.body.stop(); return }
    const { speed, stop } = movement[this.id]
    const range = Math.hypot(target.position.x - origin.x, target.position.y - origin.y)
    if (range <= stop && clearPath(origin, target.position, 0, this.map)) { this.actor.body.stop(); return }
    const ratio = Math.max(0, 1 - stop / Math.max(1, range))
    const preferred = { x: origin.x + (target.position.x - origin.x) * ratio,
      y: origin.y + (target.position.y - origin.y) * ratio }
    const radius = this.actor.hitRadius
    this.navigation.update(living.map(player => player.position))
    const goal = range > stop && canOccupy(preferred, radius, this.map) && clearPath(origin, preferred, radius, this.map)
      ? preferred : this.navigation.waypoint(origin)
    if (!goal) { this.actor.body.stop(); return }
    const safe = clipPath(origin, goal, radius, this.map)
    if (Math.hypot(safe.x - origin.x, safe.y - origin.y) < 1) { this.actor.body.stop(); return }
    this.actor.moveToward(safe, speed, delta)
  }
  destroy() { this.graphic.destroy(); this.outline.destroy(); this.flight?.image.destroy(); this.hit.clear() }
}
