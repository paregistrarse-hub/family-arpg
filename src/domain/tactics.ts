import { distance } from './combat.ts'
import type { Point } from '../content/maps/types.ts'

export const tacticalSeed = (index: number) => index * 2.399963229728653
export const attackJitter = (index: number) => (index * 97 + 31) % 310

export function flank(origin: Point, target: Point, index: number, range: number, role?: string): Point {
  const angle = role === 'wolf' ? tacticalSeed(index) : Math.atan2(origin.y - target.y, origin.x - target.x)
  const radius = range * (role === 'plant' ? 0.74 : role === 'shaman' ? 0.9 : role === 'ent' ? 0.7 : role === 'wolf' ? 0.92 : 0.64)
  return { x: target.x + Math.cos(angle) * radius, y: target.y + Math.sin(angle) * radius }
}

export function approachScore(origin: Point, target: Point, attackers: number, retained: boolean): number {
  return distance(origin, target) + attackers * 68 - (retained ? 135 : 0)
}
