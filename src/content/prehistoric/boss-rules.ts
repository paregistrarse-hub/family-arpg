import raw from '../../../art-reference/prehistoria-093/L04/design-overrides/boss-rules.json' with { type: 'json' }
import type { Point } from '../maps/types.ts'
import type { PrehistoricBossId } from './bestiary.ts'

export type Pattern = {
  id: string; name: string; shape: 'lane'|'circle'|'ring'
  warningMs: number; activeMs: number; recoverMs: number
  radius: number; reach: number; phase: number; bodyClip: string; vfx: string; damageFactor: number
}
type BossRule = { id: string; threshold: number | null; patterns: Pattern[] }
const rules = raw.bosses as BossRule[]
const retaliation: Pattern = { ...raw.remoteRetaliation, name: 'Contraataque prehistórico', phase: 1,
  shape: 'circle', bodyClip: 'attack', vfx: 'meteor-impact' }
export const PREHISTORIC_THREAT_WINDOW = raw.remoteRetaliation.threatWindowMs
export type PrehistoricTarget = Point & { alive: boolean; visible: boolean; attackedRecently?: boolean }
export type BossCue = { phase: number; stage: 'rest' } | { phase: number; stage: 'warning'|'active'|'recovery';
  serial: number; origin: Point; target: Point; pattern: Pattern; remote: boolean; elapsed: number }
type Cast = Omit<Exclude<BossCue, {stage:'rest'}>, 'elapsed'> & {start:number; end:number}
const gap = 500
const dist = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.y-b.y)
export class PrehistoricBossClock {
  private rule: BossRule
  private cast?: Cast
  private serial = 0
  private rotation = 0
  private next = 0
  private phase = 1
  private readonly recoveryScale: number
  constructor(id: PrehistoricBossId, recoveryScale = 1) {
    this.recoveryScale = recoveryScale
    this.rule = rules.find(r => r.id === id)!
  }
  update(time: number, active: boolean, lifeRatio: number, at: Point, targets: readonly PrehistoricTarget[]): BossCue {
    if (!active) {
      this.cast = undefined
      this.next = time + gap
      return { phase: this.phase, stage:'rest' }
    }
    if (this.phase === 1 && this.rule.threshold !== null && lifeRatio <= this.rule.threshold) {
      this.phase = 2
      this.rotation = this.rule.patterns.findIndex(p => p.phase === 2)
    }
    if (this.cast && time >= this.cast.end) {
      this.cast = undefined
      this.next = time + gap
    }
    if (!this.cast && time >= this.next) {
      const visible = targets.filter(t => t.alive && t.visible).map(t => ({t, range:dist(at,t)}))
        .sort((a,b) => a.range-b.range)
      const normal = this.rule.patterns.filter(p => p.phase <= this.phase)
      let pattern: Pattern | undefined, target: Point | undefined
      for (let offset=0; offset<normal.length; offset++) {
        const index = (this.rotation + offset) % normal.length
        const candidate = normal[index]!
        const p = visible.find(t => t.range <= candidate.reach)
        if (!p) continue
        pattern = candidate; target = p.t; this.rotation = (index+1)%normal.length
        break
      }
      const remote = !pattern
      if (remote) {
        const p = visible.find(t => t.range <= retaliation.reach && t.t.attackedRecently)
        if (p) { pattern = retaliation; target = p.t }
      }
      if (pattern && target) this.cast = { phase:this.phase, stage:'warning', serial:++this.serial, start:time,
        end:time+pattern.warningMs+pattern.activeMs+pattern.recoverMs*this.recoveryScale,
        origin:{x:at.x,y:at.y}, target:{x:target.x,y:target.y}, pattern, remote }
    }
    if (!this.cast) return { phase:this.phase, stage:'rest' }
    const age = time - this.cast.start
    return { ...this.cast, phase:this.phase, elapsed:age, stage: age < this.cast.pattern.warningMs ? 'warning' :
      age < this.cast.pattern.warningMs + this.cast.pattern.activeMs ? 'active' : 'recovery' }
  }
}

export function prehistoricPatternContains(pattern: Pattern, origin: Point, centerOrEnd: Point, actor: Point, visible: boolean): boolean {
  if (!visible) return false
  if (pattern.shape !== 'lane') return dist(centerOrEnd, actor) <= pattern.radius
  const dx = centerOrEnd.x-origin.x, dy = centerOrEnd.y-origin.y
  const d = dx*dx+dy*dy
  if (d < 1) return false
  const progress = ((actor.x-origin.x)*dx+(actor.y-origin.y)*dy)/d
  if (progress < 0 || progress > 1) return false
  return dist({x:origin.x+dx*progress,y:origin.y+dy*progress},actor) <= pattern.radius
}
