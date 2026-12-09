import { nearest, type Enemy } from './enemy.ts'
import type { CollisionMap } from './arena.ts'
import type { Player } from './player.ts'

// Covers the longest approved bolt (500 px) plus boss and projectile radii.
// Only recent attackers can draw this response; it does not extend activation.
const COUNTER_RANGE = 600
const THREAT_WINDOW = 2500

export function distantAttacker(boss: Enemy, players: readonly Player[], map: CollisionMap, time: number): Player | undefined {
  return nearest(boss.position, players.filter(player => boss.wasHitBy(player, time, THREAT_WINDOW)), true, map, COUNTER_RANGE)
}
