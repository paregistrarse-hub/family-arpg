import type { Point } from '../content/maps/types.ts'
import type { PrehistoricLegendary } from '../content/prehistoric/rewards.ts'

export interface PrehistoricCast {
  prehistoricItem?: string
  prehistoricVariant?: PrehistoricLegendary
  prehistoricOrigin: Point
  prehistoricRange: number
  prehistoricAccepted?: true
}
interface State<Target> {
  item: string
  readyAt: number
  mark?: { target: WeakRef<Target & object>; until: number }
  summon?: { cast: PrehistoricCast; until: number }
}

export class PrehistoricLegendaryCombat<Owner extends object, Target extends object> {
  private states = new WeakMap<Owner, State<Target>>()

  sync(owner: Owner, item: string | undefined) {
    const previous = this.states.get(owner)
    if (item === undefined) {
      this.states.delete(owner)
      return
    }
    if (previous?.item === item) return previous
    const state: State<Target> = { item, readyAt: 0 }
    this.states.set(owner, state)
    return state
  }

  summon(owner: Owner, item: string | undefined, cast: PrehistoricCast, time: number, accepted: boolean): void {
    const state = this.sync(owner, item)
    const legendary = cast.prehistoricVariant
    if (!accepted || !state || legendary?.id !== 'ancestral-brood-scepter' || cast.prehistoricItem !== item ||
      time < state.readyAt || state.summon && time <= state.summon.until) return
    state.summon = { cast, until: time + legendary.windowMs }
  }

  impact(owner: Owner, item: string | undefined, cast: PrehistoricCast, target: Target, event: {
    kind: 'basic' | 'special' | 'companion'; time: number; damage: number; visible: boolean; alive: boolean;
    lifeRatio: number; at: Point
  }): number {
    const state = this.sync(owner, item)
    const legendary = cast.prehistoricVariant
    if (!state || !legendary || cast.prehistoricItem !== item || cast.prehistoricAccepted ||
      !event.alive || !event.visible || !Number.isFinite(event.damage) || event.damage <= 0 ||
      !Number.isFinite(event.time)) return 0
    const { kind, time } = event
    if (legendary.id === 'ancestral-brood-scepter') {
      if (kind !== 'companion' || state.summon?.cast !== cast || time > state.summon.until ||
        time < state.readyAt) return 0
      state.summon = undefined
    } else {
      if (kind === 'companion') return 0
      cast.prehistoricAccepted = true // Only the first effective impact can prime/proc, even if it is ineligible.
      if (legendary.id === 'cataclysm-chronicle' && kind === 'basic') {
        state.mark = { target: new WeakRef(target), until: time + legendary.windowMs }
        return 0
      }
      if (kind !== legendary.trigger || time < state.readyAt) return 0
      if (legendary.id === 'obsidian-jaw' && !(event.lifeRatio <= legendary.lifeRatioMax)) return 0
      if (legendary.id === 'titan-sinew-bow') {
        const { x, y } = cast.prehistoricOrigin
        const reach = cast.prehistoricRange
        if (!(reach > 0) || !(Math.hypot(event.at.x - x, event.at.y - y) >= reach * legendary.minRangeFraction)) return 0
      }
      if (legendary.id === 'cataclysm-chronicle') {
        if (state.mark?.target.deref() !== target || time > state.mark.until) return 0
        state.mark = undefined
      }
    }
    cast.prehistoricAccepted = true
    state.readyAt = time + legendary.cooldownMs
    return legendary.bonusFactor
  }
}
