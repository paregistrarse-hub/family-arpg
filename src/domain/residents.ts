import type { DungeonMap } from '../content/maps/types.ts'
import { distance } from './combat.ts'
import { activeGates, dungeonWalls, encounterSpawn, startDungeon } from './dungeon.ts'
import { dungeonCollision } from './map-geometry.ts'
import { ENEMY_RADIUS, canOccupy, clearPath, type Point } from '../game/arena.ts'
import type { RoundState } from '../game/save.ts'

/** One dry layout for the whole map, independent of doors opened or camera history. */
export function dungeonResidents(map: DungeonMap, count: number): Map<string, RoundState['enemies']> {
  const collision = dungeonCollision(map.geometry, [...dungeonWalls(map), ...activeGates(map, startDungeon(map, count, 'layout')).values()])
  const safe = [...map.zones.map(zone => zone.checkpoint), ...map.chests.map(chest => chest.position)]
  const occupied: Point[] = []
  return new Map(map.encounters.map((pack, packIndex) => {
    const initial = encounterSpawn(pack, count, collision)
    if (pack.fixedPatrol) return [pack.id, initial]
    const points = initial.map((actor, index) => {
      if (pack.boss) { occupied.push(actor); return actor }
      const candidates: Point[] = []
      const heading = packIndex * 1.77 + index * 2.4
      for (const radius of index === 0 ? [85, 145, 215, 0] : [235, 155, 320, 95, 55]) {
        for (let turn = 0; turn < 12; turn++) {
          const angle = heading + turn * Math.PI / 6
          candidates.push({ x: Math.round(pack.position.x + Math.cos(angle) * radius),
            y: Math.round(pack.position.y + Math.sin(angle) * radius) })
        }
      }
      const valid = candidates.filter(point => canOccupy(point, ENEMY_RADIUS + 3, collision) &&
        clearPath(pack.position, point, ENEMY_RADIUS, collision) && safe.every(at => distance(point, at) >= 92))
      const point = valid.find(at => occupied.every(previous => distance(at, previous) >= 72)) ??
        valid.find(at => occupied.every(previous => distance(at, previous) >= 35)) ?? actor
      occupied.push(point)
      return { ...actor, x: point.x, y: point.y }
    })
    return [pack.id, points]
  }))
}
