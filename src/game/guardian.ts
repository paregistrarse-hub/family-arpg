import { hostileLane, magicBloom } from '../graphics/combat-magic.ts'
import { sound } from '../audio/game-audio.ts'
import { qa02ThreatLayer, qa02Threat, qa02Lane } from '../graphics/qa02-art.ts'
import type Phaser from 'phaser'
import { GUARDIAN } from '../content/forest.ts'
import { distance } from '../domain/combat.ts'
import { guardianAttack, guardianHits, guardianPhase, GUARDIAN_LABELS, type GuardianAttack } from '../domain/guardian.ts'
import type { EnemyEffects } from '../graphics/enemy-art.ts'
import { ARENA_COLLISION } from './arena.ts'
import { Enemy } from './enemy.ts'
import { Navigation } from './navigation.ts'
import type { Player } from './player.ts'
import { floatDamage } from './skills.ts'

export class Guardian {
  private warning: Phaser.GameObjects.Graphics
  private readonly qa02Outline: Phaser.GameObjects.Graphics
  private navigation: Navigation
  private ready = 900
  private cycle = 0
  private intent?: { attack: GuardianAttack; ends: number; windup: number; amount: number }

  constructor(private scene: Phaser.Scene, private actor: Enemy, private scale: number,
    private map = ARENA_COLLISION, private recoveryScale = 1, private effects?: EnemyEffects) {
    this.navigation = new Navigation(map)
    this.warning = scene.add.graphics().setDepth(2)
    this.qa02Outline = qa02ThreatLayer(scene)
  }

  get phase() { return guardianPhase(this.actor.life, this.actor.maxLife) }
  get tell() { return this.intent && this.actor.alive ? GUARDIAN_LABELS[this.intent.attack.kind] : undefined }

  clear(): void {
    this.intent = undefined
    this.warning.clear()
    this.qa02Outline.clear()
  }

  destroy(): void {
    this.warning.destroy()
    this.qa02Outline.destroy()
  }

  update(players: readonly Player[], allies: readonly Enemy[], time: number, delta: number): void {
    if (!this.actor.alive || !players.length) {
      this.clear()
      return
    }
    this.actor.updateSlow(time)
    const phase = this.phase
    const index = phase - 1
    if (this.intent) {
      const { attack, ends, windup, amount } = this.intent
      if (time < ends) this.draw(attack, (ends - time) / windup)
      else {
        this.clear()
        sound('boss-impact', { cooldownMs: 300, priority: 4, gain: .58 })
        if (attack.kind === 'beam') this.effects?.play('guardian-beam', attack.origin, time, {
          end: attack.marks[0], radius: attack.radius, duration: 680,
        })
        else for (const mark of attack.marks) {
          this.effects?.play(attack.kind === 'pulse' ? 'guardian-pulse' : 'guardian-roots', mark, time,
            { radius: attack.radius, duration: 750 })
        }
        for (const target of [...players, ...allies]) {
          if (!target.alive || !guardianHits(attack, target.position, this.map)) continue
          const dealt = target instanceof Enemy ? target.hit(amount, time) : target.hurt(amount, time)
          floatDamage(this.scene, target.position, dealt, false, true)
        }
        this.ready = time + GUARDIAN.recovery[index]! * this.recoveryScale
      }
      return
    }

    const targets = players.filter(player => player.alive &&
      (this.map === ARENA_COLLISION || distance(player.position, this.actor.position) <= 740)).sort((a, b) => distance(a.position, this.actor.position) - distance(b.position, this.actor.position))
    if (!targets.length) {
      this.actor.body.stop()
      return
    }
    const range = distance(this.actor.position, targets[0]!.position)
    const wantsStomp = time >= this.ready && this.cycle % 3 === 0
    const needsToClose = wantsStomp && range > GUARDIAN.pulseRadius[index]! * 0.85 && time < this.ready + 1600
    if (range > GUARDIAN.approachRange || needsToClose) {
      this.navigation.update(targets.map(player => player.position))
      this.actor.chase(targets, this.navigation, delta, GUARDIAN.speed * (phase === 2 ? 1.2 : 1))
    } else this.actor.body.stop()

    if (time >= this.ready && !needsToClose) {
      this.actor.body.stop()
      const attack = guardianAttack(this.cycle++, phase, this.actor.position, targets.map(player => player.position), this.map)
      const windup = GUARDIAN.windup[index]!
      this.actor.anticipate(targets[0]!.position, time)
      this.intent = { attack, ends: time + windup, windup, amount: attack.damage * this.scale * (phase === 2 ? 1.18 : 1) }
      sound('boss-warning', { cooldownMs: 300, priority: 4, gain: .55 })
      this.draw(attack, 1)
    }
  }

  private draw({ kind, origin, marks, radius }: GuardianAttack, remaining: number): void {
    const color = { pulse: 0xffaa52, beam: 0xff7370, roots: 0xff88dd }[kind]
    const g = this.warning.clear()
    this.qa02Outline.clear()
    const alpha = 0.17 + (1 - remaining) * 0.23
    if (kind === 'beam') {
      const end = marks[0]!
      g.lineStyle(radius * 2, color, alpha).lineBetween(origin.x, origin.y, end.x, end.y)
      g.lineStyle(3, color, 0.97).lineBetween(origin.x, origin.y, end.x, end.y)
      g.strokeCircle(end.x, end.y, radius)
      hostileLane(g,origin,end,radius,'roots')
      qa02Threat(this.qa02Outline, color, false, out => qa02Lane(out, origin, end, radius))
    } else {
      for (const mark of marks) {
        g.fillStyle(color, alpha).fillCircle(mark.x, mark.y, radius)
        g.lineStyle(2, color, 0.98).strokeCircle(mark.x, mark.y, radius)
        qa02Threat(this.qa02Outline, color, false, out => out.strokeCircle(mark.x, mark.y, radius))
        g.lineStyle(2, color, 0.85).strokeCircle(mark.x, mark.y, radius * Math.max(0.12, remaining))
        if (kind === 'roots') magicBloom(g,mark,radius,'roots',.65)
        else magicBloom(g,mark,radius,'earth',.42)
      }
    }
  }
}
