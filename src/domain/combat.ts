import { COMBAT, COOP, type AttackKind } from '../content/combat.ts'
import type { SpeciesId } from '../content/characters.ts'
import { ARENA_COLLISION, clearPath, type Point } from '../game/arena.ts'

export interface CombatStats {
  damage: number
  received: number
  downs: number
  revives: number
}

export function adventureScale(life: number, damage: number, count: number) {
  // Co-op also adds bodies to most patrols, so scale ordinary health less than boss health.
  return { life: life * [1, 1.48, 1.88][count - 1]!, damage: damage * [1, 1.10, 1.18][count - 1]!,
    bossLife: [1, 1.85, 2.64][count - 1]! }
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function aim<T extends { position: Point; alive: boolean; extraReach?: number }>(
  origin: Point, heading: number, range: number, targets: readonly T[], halfAngle = COMBAT.targetHalfAngle, map = ARENA_COLLISION,
): T | undefined {
  let nearest: T | undefined
  let limit = range
  const cone = Math.cos(halfAngle)
  for (const target of targets) {
    if (!target.alive) continue
    const radius = Math.max(0, distance(origin, target.position) - (target.extraReach ?? 0))
    // Reject distant targets and equal-distance ties before angle/visibility work.
    if (radius > limit || (nearest && radius >= limit)) continue
    if (radius > 0 && Math.cos(Math.atan2(target.position.y - origin.y, target.position.x - origin.x) - heading) < cone) continue
    if (!clearPath(origin, target.position, 0, map)) continue
    nearest = target
    limit = radius
  }
  return nearest
}

/** Predict a short straight flight. Keeping the time bounded leaves room to dodge. */
export function leadProjectile(origin: Point, target: Point, velocity: Point, speed: number, range: number): Point {
  const x = target.x - origin.x, y = target.y - origin.y
  const a = velocity.x ** 2 + velocity.y ** 2 - speed ** 2
  const b = 2 * (x * velocity.x + y * velocity.y)
  const c = x * x + y * y
  if (speed <= 0 || a >= 0 || c === 0) return target
  const seconds = Math.min(.38, range / speed, (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a))
  return { x: target.x + velocity.x * seconds, y: target.y + velocity.y * seconds }
}

export function movingTraceFraction(from: Point, to: Point, previous: Point, current: Point, radius: number) {
  return traceFraction({ x: from.x - previous.x, y: from.y - previous.y },
    { x: to.x - current.x, y: to.y - current.y }, { x: 0, y: 0 }, radius)
}

export function outgoingDamage(base: number, species: SpeciesId | undefined, kind: AttackKind,
  targetRatio: number, critical: boolean): number {
  const racial = species === 'tiger' && targetRatio < COMBAT.tigerThreshold ? 1 + COMBAT.tigerBonus :
    species === 'dragon' && kind === 'special' ? 1 + COMBAT.dragonBonus : 1
  return Math.round(base * racial * (critical ? COMBAT.criticalMultiplier : 1))
}

export function incomingDamage(base: number, defense: number, species: SpeciesId | undefined): number {
  return base * (1 - defense) * (species === 'panda' ? 1 - COMBAT.pandaReduction : 1)
}

export interface Cast {
  kind: AttackKind
  effective: boolean
}

export function effectiveCast(cast: Cast, species: SpeciesId | undefined, hits: number, maxMana: number) {
  if (cast.effective) return { hits, mana: 0 }
  cast.effective = true
  const next = species === 'monkey' && cast.kind === 'basic' ? (hits + 1) % COMBAT.monkeyHits : hits
  const passive = species === 'monkey' && cast.kind === 'basic' && next === 0 ? maxMana * COMBAT.monkeyMana : 0
  return { hits: next, mana: COMBAT.manaPerEffectiveCast + passive }
}

export function payForSkill(mana: number, cost: number, time: number, readyAt: number): number | undefined {
  return time >= readyAt && mana >= cost ? mana - cost : undefined
}

export function cooperativeScale(size: number) {
  return COOP[Math.max(0, Math.min(COOP.length - 1, size - 1))]!
}

export function reviveProgress(previous: number, delta: number, eligible: boolean): number {
  return eligible ? Math.min(COMBAT.reviveMs, previous + delta) : 0
}

export function limitSeparation(positions: readonly Point[], velocity: readonly Point[], seconds: number): Point[] {
  const result = velocity.map(vector => ({ ...vector }))
  const stop = (index: number) => { result[index] = { x: 0, y: 0 } }
  const predict = (index: number): Point => ({
    x: positions[index]!.x + result[index]!.x * seconds,
    y: positions[index]!.y + result[index]!.y * seconds,
  })

  // Stopping one participant can remove counter-movement for another pair.
  for (let pass = 0; pass < positions.length; pass++) {
    for (let first = 0; first < positions.length; first++) {
      for (let second = first + 1; second < positions.length; second++) {
        const a = positions[first]!
        const b = positions[second]!
        const limit = Math.max(COMBAT.separation, distance(a, b))
        const nextA = predict(first)
        const nextB = predict(second)
        if (distance(nextA, nextB) <= limit) continue
        if (distance(nextA, b) > distance(a, b)) stop(first)
        if (distance(a, nextB) > distance(a, b)) stop(second)
        if (distance(predict(first), predict(second)) > limit) {
          stop(first)
          stop(second)
        }
      }
    }
  }
  return result
}

export function traceFraction(from: Point, to: Point, target: Point, radius: number): number | undefined {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const ox = from.x - target.x
  const oy = from.y - target.y
  const a = dx * dx + dy * dy
  const c = ox * ox + oy * oy - radius * radius
  if (c <= 0) return 0
  if (a === 0) return
  const b = ox * dx + oy * dy
  const discriminant = b * b - a * c
  if (discriminant < 0) return
  const fraction = (-b - Math.sqrt(discriminant)) / a
  if (fraction >= 0 && fraction <= 1) return fraction
}
