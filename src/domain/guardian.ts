import { GUARDIAN } from '../content/forest.ts'
import { ARENA_COLLISION, clipPath, clearPath, type Point } from '../game/arena.ts'
import { distance, traceFraction } from './combat.ts'

export type GuardianPhase = 1 | 2
type Pattern = keyof typeof GUARDIAN.damage

export interface GuardianAttack {
  kind: Pattern
  origin: Point
  marks: Point[]
  radius: number
  damage: number
}

export const GUARDIAN_LABELS: Record<Pattern, string> = {
  pulse: 'Pisotón · aléjate del círculo',
  beam: 'Barrido de espinas · sal de la línea',
  roots: 'Raíces emergentes · abandona las marcas',
}

const attacks: readonly Pattern[] = ['pulse', 'beam', 'roots']

export function guardianPhase(life: number, maximum: number): GuardianPhase {
  return life / maximum <= GUARDIAN.phaseTwoAt ? 2 : 1
}

export function guardianAttack(cycle: number, phase: GuardianPhase, position: Point, targets: readonly Point[], map = ARENA_COLLISION): GuardianAttack {
  const kind = attacks[cycle % attacks.length]!
  const origin = { ...position }
  const index = phase - 1
  const damage = GUARDIAN.damage[kind]
  if (kind === 'pulse') return { kind, origin, marks: [origin], radius: GUARDIAN.pulseRadius[index]!, damage }
  if (kind === 'beam') {
    const target = targets[0]!
    const angle = Math.atan2(target.y - origin.y, target.x - origin.x)
    const length = GUARDIAN.beamLength[index]!
    const end = clipPath(origin, { x: origin.x + Math.cos(angle) * length, y: origin.y + Math.sin(angle) * length }, 0, map)
    return { kind, origin, marks: [end], radius: GUARDIAN.beamWidth[index]!, damage }
  }
  const marks = (phase === 1 ? targets.slice(0, 1) : targets).map(point => ({ ...point }))
  if (phase === 2) {
    // Layer a second zone behind the primary target so dodging sideways is safer.
    const target = targets[0]!
    const heading = Math.atan2(target.y - origin.y, target.x - origin.x)
    marks.push(clipPath(target, { x: target.x + Math.cos(heading) * 70, y: target.y + Math.sin(heading) * 70 }, 0, map))
  }
  return { kind, origin, marks, radius: GUARDIAN.rootRadius[index]!, damage }
}

export function guardianHits(attack: GuardianAttack, target: Point, map = ARENA_COLLISION): boolean {
  if (attack.kind === 'beam') return clearPath(attack.origin, target, 0, map) &&
    traceFraction(attack.origin, attack.marks[0]!, target, attack.radius) !== undefined
  return (attack.kind === 'roots' || clearPath(attack.origin, target, 0, map)) &&
    attack.marks.some(mark => distance(mark, target) <= attack.radius)
}
