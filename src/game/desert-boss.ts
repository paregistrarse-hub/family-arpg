import { hostileFan, hostileLane, magicBloom } from '../graphics/combat-magic.ts'
import { qa02ThreatLayer, qa02Threat, qa02Lane } from '../graphics/qa02-art.ts'
import type Phaser from 'phaser'
import { sound } from '../audio/game-audio.ts'
import { DESERT } from '../content/desert/catalog.ts'
import { sandLarva } from '../content/desert/bestiary.ts'
import { distance, traceFraction } from '../domain/combat.ts'
import { desertImage } from '../graphics/campaign-art.ts'
import type { EnemyResources } from '../graphics/enemy-art.ts'
import { canOccupy, clearPath, clipPath, ENEMY_LIFE, ENEMY_RADIUS, type CollisionMap, type Point } from './arena.ts'
import { distantAttacker } from './boss-retaliation.ts'
import { Enemy, nearest } from './enemy.ts'
import { Navigation } from './navigation.ts'
import type { Player } from './player.ts'
import { floatDamage } from './skills.ts'
import type { BossBehavior } from './water-boss.ts'

type Strategy = keyof typeof DESERT.patterns
const remotePatterns = {
  'desert-guardian': { id: 'sand-impact', warningMs: 1450, activeMs: 280, recoverMs: 1800, shape: 'circle', fx: 'scarab-impact' },
  'desert-queen': { id: 'nest-collapse', warningMs: 1500, activeMs: 280, recoverMs: 1800, shape: 'circle', fx: 'ant-swarm' },
  'desert-pharaoh': DESERT.patterns['desert-pharaoh'][1],
} as const
const LANE_REACH = 390
type Pattern = typeof DESERT.patterns[Strategy][number] | typeof remotePatterns[Strategy]
const labels = {
  'stone-spear': 'Lanza de piedra', 'sand-wall': 'Muro de arena', 'royal-jaws': 'Mandíbulas reales',
  hatch: 'Eclosión', 'sand-impact': 'Impacto de arena', 'nest-collapse': 'Derrumbe del hormiguero', 'sun-rays': 'Rayos solares', curse: 'Maldición', storm: 'Tormenta solar',
} as const

export class DesertBoss implements BossBehavior {
  private stage: 'rest' | 'warning' | 'active' = 'rest'
  private until = 0
  private index = 0
  private target?: Point
  private pattern?: Pattern
  private retaliating = false
  private strikeOrigin?: Point
  private readonly navigation: Navigation
  private hit = new Set<Player | Enemy>()
  private effect?: Phaser.GameObjects.Image
  private readonly cue: Phaser.GameObjects.Graphics
  private readonly qa02Outline: Phaser.GameObjects.Graphics
  private readonly solarAura?: Phaser.GameObjects.Graphics
  readonly adds: Enemy[] = []
  phase = 1
  tell: string | undefined

  constructor(private scene: Phaser.Scene, private actor: Enemy, private kind: Strategy, private damage: number,
    private map: CollisionMap, private solo: number, private walls: Phaser.Physics.Arcade.StaticGroup, private resources?: EnemyResources) {
    this.navigation = new Navigation(map, actor.hitRadius)
    this.cue = scene.add.graphics().setDepth(2.5)
    this.qa02Outline = qa02ThreatLayer(scene)
    if (kind === 'desert-pharaoh') this.solarAura = scene.add.graphics().setDepth(2.4)
  }

  update(players: readonly Player[], allies: readonly Enemy[], time: number, delta: number): void {
    this.phase = this.actor.life <= this.actor.maxLife * .45 ? 2 : 1
    this.cue.clear()
    this.qa02Outline.clear()
    this.solarAura?.clear()
    if (!this.actor.alive || !this.actor.canBeTargeted || !players.some(player => player.alive)) {
      this.actor.body.stop(); this.tell = undefined; this.effect?.setVisible(false); return
    }
    this.actor.updateSlow(time)
    this.drawSolarAura(time)
    const origin = this.stage === 'rest' ? { ...this.actor.position } : this.strikeOrigin ?? { ...this.actor.position }
    if (this.stage !== 'rest') this.actor.body.stop()
    if (time >= this.until) {
      if (this.stage === 'active') {
        this.stage = 'rest'
        this.until = time + this.pattern!.recoverMs * this.solo
        this.tell = undefined
        this.effect?.destroy()
        this.effect = undefined
      } else if (this.stage === 'warning') {
        this.stage = 'active'
        this.until = time + this.pattern!.activeMs
        const { id, fx, shape } = this.pattern!
        sound(id === 'storm' ? 'desert-pharaoh-storm' : id === 'hatch' ? 'desert-queen-swarm' :
          this.kind === 'desert-pharaoh' ? 'desert-sun-strike' : 'desert-guardian-strike', { priority: 4, gain: .5 })
        const direction = Math.atan2(this.target!.y - origin.y, this.target!.x - origin.x)
        const effectAt = shape === 'lane' ? { x: (origin.x + this.target!.x) / 2, y: (origin.y + this.target!.y) / 2 } :
          shape === 'sector' || shape === 'cone' ? { x: origin.x + 120 * Math.cos(direction), y: origin.y + 120 * Math.sin(direction) } : this.target!
        this.effect = desertImage(this.scene, effectAt, fx, shape === 'sector' ? 280 : 170)?.setDepth(2.6).setAlpha(.58)
        if (shape === 'lane' || shape === 'cone') this.effect?.setRotation(direction)
        if (id === 'hatch') this.hatch(origin)
      } else {
        const near = nearest(origin, players, true, this.map, this.kind === 'desert-guardian' ? LANE_REACH : 435)
        const opponent = near ?? distantAttacker(this.actor, players, this.map, time)
        if (!opponent) { this.pursue(players, delta); return }
        this.actor.body.stop()
        this.strikeOrigin = { ...this.actor.position }
        this.retaliating = !near
        const list: readonly Pattern[] = DESERT.patterns[this.kind]
        const choices = this.phase === 1 ? list.filter(pattern => !('healthThreshold' in pattern)) : list
        const pattern = this.pattern = near ? choices[this.index++ % choices.length]! : remotePatterns[this.kind]
        const aim = opponent.position
        const angle = Math.atan2(aim.y - origin.y, aim.x - origin.x)
        this.target = pattern.shape === 'lane' ? clipPath(origin, { x: origin.x + LANE_REACH * Math.cos(angle), y: origin.y + LANE_REACH * Math.sin(angle) }, 0, this.map) :
          pattern.shape === 'arc' || pattern.shape === 'summon' ? { ...origin } : { ...aim }
        this.stage = 'warning'
        this.until = time + pattern.warningMs
        this.tell = labels[pattern.id]
        this.hit.clear()
        this.actor.anticipate(aim, time, pattern.warningMs + pattern.activeMs)
        sound(this.kind === 'desert-queen' ? 'desert-queen-warning' :
          this.kind === 'desert-pharaoh' ? 'desert-pharaoh-warning' : 'desert-guardian-warning', { priority: 4, gain: .55 })
      }
    }
    if (this.stage === 'rest') { this.pursue(players, delta); return }
    if (!this.pattern || !this.target) return
    const { shape } = this.pattern
    const target = this.target
    const width = shape === 'lane' ? 37 : shape === 'sector' ? 244 : shape === 'cone' ? 171 : shape === 'arc' ? 122 : 92
    const direction = Math.atan2(target.y - origin.y, target.x - origin.x)
    const aperture = shape === 'sector' ? 1.15 : shape === 'cone' ? .61 : 0
    const active = this.stage === 'active'
    this.cue.lineStyle(3, active ? 0xff8167 : 0xffdb87, .92)
    if (shape === 'lane') this.cue.lineStyle(width * 2, 0xffbd66, active ? .49 : .26).lineBetween(origin.x, origin.y, target.x, target.y)
      .lineStyle(2, 0xffdf99, .95).lineBetween(origin.x, origin.y, target.x, target.y)
    else if (aperture) {
      this.cue.beginPath().moveTo(origin.x, origin.y).arc(origin.x, origin.y, width, direction - aperture, direction + aperture)
        .closePath().fillStyle(active ? 0xf57b4e : 0xfbd36e, .18).fillPath().strokePath()
    } else this.cue.strokeCircle(target.x, target.y, width)
    if (active && shape === 'lane') hostileLane(this.cue,origin,target,width,this.kind === 'desert-pharaoh' ? 'solar' : 'earth')
    if (active && aperture) hostileFan(this.cue,origin,width,direction,aperture,
      this.kind === 'desert-pharaoh' ? 'solar' : 'earth')
    if (active && !aperture && (shape === 'arc' || shape === 'circle')) magicBloom(this.cue,target,width,
      this.kind === 'desert-pharaoh' ? 'solar' : 'earth',.75)
    if (shape !== 'summon') qa02Threat(this.qa02Outline, active ? 0xff8167 : 0xffdb87, active, out => {
      if (shape === 'lane') qa02Lane(out, origin, target, width)
      else if (aperture) out.beginPath().moveTo(origin.x, origin.y).arc(origin.x, origin.y, width, direction-aperture, direction+aperture).closePath().strokePath()
      else out.strokeCircle(target.x,target.y,width)
    })
    if (!active || shape === 'summon') return
    for (const actor of [...players, ...allies]) {
      if (!actor.alive || this.hit.has(actor) || !clearPath(origin, actor.position, 0, this.map)) continue
      const inside = shape === 'lane' ? traceFraction(origin, target, actor.position, width) !== undefined :
        aperture ? distance(origin, actor.position) <= width &&
          Math.cos(Math.atan2(actor.position.y - origin.y, actor.position.x - origin.x) - direction) >= Math.cos(aperture) :
          distance(target, actor.position) <= width
      if (!inside) continue
      this.hit.add(actor)
      const amount = this.damage * (this.phase === 2 ? 31 : 26) * (this.retaliating ? .75 : 1)
      const dealt = actor instanceof Enemy ? actor.hit(amount, time) : actor.hurt(amount, time)
      floatDamage(this.scene, actor.position, dealt, false, true)
    }
  }

  /** Bosses approach during rest/recovery; warnings and impacts retain a fixed origin. */
  private pursue(players: readonly Player[], delta: number): void {
    const living = players.filter(player => player.alive)
    const origin = this.actor.position
    const target = nearest(origin, living)
    if (!target) { this.actor.body.stop(); return }
    const radius = this.actor.hitRadius
    const pharaoh = this.kind === 'desert-pharaoh'
    const standOff = pharaoh ? 155 : this.kind === 'desert-guardian' ? 135 : 115
    const range = distance(origin, target.position)
    if (range <= standOff && clearPath(origin, target.position, 0, this.map)) {
      this.actor.body.stop(); return
    }
    const ratio = Math.max(0, 1 - standOff / Math.max(1, range))
    const preferred = { x: origin.x + (target.position.x - origin.x) * ratio,
      y: origin.y + (target.position.y - origin.y) * ratio }
    this.navigation.update(living.map(player => player.position))
    const goal = canOccupy(preferred, radius, this.map) && clearPath(origin, preferred, radius, this.map)
      && range > standOff ? preferred : this.navigation.waypoint(origin)
    if (!goal) { this.actor.body.stop(); return }
    const safe = clipPath(origin, goal, radius, this.map)
    if (distance(origin, safe) < 1) { this.actor.body.stop(); return }
    this.actor.moveToward(safe, pharaoh ? (this.phase === 2 ? 110 : 84) : this.kind === 'desert-guardian' ? 74 : 92, delta)
  }

  /** A compact royal seal; decorative only, smaller than the combat telegraphs. */
  private drawSolarAura(time: number): void {
    const g = this.solarAura
    if (!g) return
    const { x, y } = this.actor.position
    const rage = this.phase === 2
    const color = rage ? 0xf58a43 : 0xe9bd62
    const pulse = .48 + .12 * Math.sin(time / 330)
    g.lineStyle(2, 0x603824, .8).strokeEllipse(x, y + 9, 126, 67)
    g.lineStyle(2, color, pulse).strokeEllipse(x, y + 9, 116, 59)
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + time * (rage ? .0011 : .00055)
      const px = x + Math.cos(a) * 58, py = y + 9 + Math.sin(a) * 29
      g.fillStyle(color, .74).fillPoints([{ x: px, y: py - 4 }, { x: px + 3, y: py },
        { x: px, y: py + 4 }, { x: px - 3, y: py }], true)
    }
  }

  private hatch(origin: Point): void {
    for (let index = this.adds.length - 1; index >= 0; index--) {
      if (this.adds[index]!.alive) continue
      this.adds.splice(index, 1)[0]!.destroy()
    }
    for (const [x, y] of [[-105, 0], [52, 94], [52, -94]] as const) {
      if (this.adds.length >= 3) break
      const at = { x: origin.x + x, y: origin.y + y }
      if (!canOccupy(at, ENEMY_RADIUS, this.map) || !clearPath(origin, at, 0, this.map) ||
          this.adds.some(enemy => distance(enemy.position, at) < 70)) continue
      const enemy = new Enemy(this.scene, { ...at, life: ENEMY_LIFE, archetype: 'basic' }, 1.8, false,
        undefined, undefined, this.map, sandLarva, this.resources)
      enemy.collider = this.scene.physics.add.collider(enemy.sprite, this.walls)
      this.adds.push(enemy)
    }
  }

  destroy(): void {
    this.cue.destroy()
    this.qa02Outline.destroy()
    this.solarAura?.destroy()
    this.effect?.destroy()
    for (const enemy of this.adds) enemy.destroy()
    this.adds.length = 0
  }
}
