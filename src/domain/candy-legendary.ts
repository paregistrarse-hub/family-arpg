import { candyProc } from '../content/candy/rules.ts'
import type { Point } from '../content/maps/types.ts'
import type { CandyLegendary } from './inventory.ts'

type Kind = Parameters<typeof candyProc>[2]['kind']
type State = Parameters<typeof candyProc>[1]
export interface CandyCast { candyAccepted?: true }

// Scene-local state: WeakMaps do not retain departed enemies or players. Marks
// identify a runtime actor, not an archetype shared by every member of a pack.
export class CandyLegendaryCombat<Owner extends object, Target extends object> {
  private states = new WeakMap<Owner, { id: CandyLegendary['id']; state: State }>()
  private targetIds = new WeakMap<Target, string>()
  private sequence = 0

  impact(owner: Owner, cast: CandyCast, target: Target, variant: CandyLegendary['id'],
    kind: Kind, time: number, damage: number, visible: boolean) {
    if (!visible || !Number.isFinite(damage) || damage <= 0 ||
        kind !== 'companion' && cast.candyAccepted) return
    if (kind !== 'companion') cast.candyAccepted = true
    let targetId = this.targetIds.get(target)
    if (!targetId) this.targetIds.set(target, targetId = String(++this.sequence))
    const last = this.states.get(owner)
    const result = candyProc(variant, last?.id === variant ? last.state : { readyAt: 0 },
      { time, target: targetId, kind, visible, damage, firstEffectiveHit: true })
    this.states.set(owner, { id: variant, state: result.state })
    return result
  }
}

/** Pulse order is deterministic and duplicate references never consume two slots. */
export function candyPulseTargets<T extends { position: Point; alive: boolean; canBeTargeted: boolean }>(
  primary: T, enemies: readonly T[], radius: number, limit: number, visible: (from: Point, to: Point) => boolean,
): T[] {
  return [...new Set(enemies)].flatMap(enemy => {
    if (enemy === primary || !enemy.alive || !enemy.canBeTargeted) return []
    const { x, y } = enemy.position
    const distance = Math.hypot(x - primary.position.x, y - primary.position.y)
    return distance <= radius && visible(primary.position, enemy.position) ? [{ enemy, distance }] : []
  }).sort((a,b) => a.distance - b.distance).slice(0,limit).map(entry => entry.enemy)
}
