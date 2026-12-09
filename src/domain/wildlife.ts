import { DESERT_AMBIENT, DESERT } from '../content/desert/catalog.ts'
import { desertIdentity } from '../content/desert/rules.ts'
import type { EnemyId } from '../content/combat.ts'
import type { DungeonMap, Point } from '../content/maps/types.ts'
import { campaignIdentity } from '../content/worlds.ts'
import { ENEMY_RADIUS, canOccupy } from '../game/arena.ts'
import { adventureScale, distance } from './combat.ts'
import { dungeonCollision, inTiles, mapWalls, tileRectangle, walkableTile } from './map-geometry.ts'

export const WILDLIFE = { perZone: 4, alive: 8, aggro: 4, encounterRange: 245, leash: 620 } as const
const species: Record<string, readonly EnemyId[]> = {
  glade: ['basic', 'basic', 'shooter'], trail: ['basic', 'shooter', 'healer'],
  hollow: ['basic', 'shooter', 'tank'], silk: ['basic', 'healer', 'tank'], runes: ['shooter', 'healer', 'tank'],
  reef: ['basic', 'basic', 'shooter'], kelp: ['basic', 'shooter', 'healer'],
  ruins: ['shooter', 'basic', 'tank'], abyss: ['healer', 'shooter', 'tank'], temple: ['basic', 'healer', 'tank'],
  'sugar-meadow': ['basic', 'basic', 'shooter'], 'licorice-wood': ['basic', 'healer', 'tank'],
  'chocolate-river': ['shooter', 'basic', 'charger'], 'caramel-fortress': ['healer', 'shooter', 'tank'],
  'nightmare-palace': ['basic', 'healer', 'charger'],
}
export interface WildlifeResident { id: string; home: Point; zone: number; archetype: EnemyId; heading: number }
const layouts = new WeakMap<DungeonMap, { run: string; actors: readonly WildlifeResident[] }>()

/** Use the native zone rather than the party's latest checkpoint for damage. */
export const wildlifeDamageScale = (map: DungeonMap, zone: number, count: number) => {
  const area = map.zones[zone]!
  return adventureScale(area.life, area.damage, count).damage
}

export const wildlifeXp = (map: DungeonMap) => map.wildlife === false ? 0 : map.bestiary === 'candy' ? 42 : map.bestiary === 'desert' ? 34 : map.bestiary === 'water' ? 22 : 14

export function dungeonWildlife(map: DungeonMap, run: string): readonly WildlifeResident[] {
  if (map.wildlife === false || !campaignIdentity(map.id)) return []
  const cached = layouts.get(map)
  if (cached?.run === run) return cached.actors
  let seed = 2166136261
  for (const char of map.id + '/' + run) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619)
  const random = () => {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    return (seed >>> 0) / 2 ** 32
  }
  const { geometry } = map
  const side = geometry.tileSize
  const gates = geometry.gates.map(gate => gate.tiles)
  const collision = dungeonCollision(geometry, [...mapWalls(geometry), ...gates.map(gate => tileRectangle(gate, side))])
  const safe = [...map.zones.map(zone => ({ point: zone.checkpoint, radius: 280 })),
    ...map.encounters.map(pack => ({ point: pack.position, radius: pack.boss ? 370 : 135 })),
    ...map.chests.map(chest => ({ point: chest.position, radius: 105 })),
    ...(map.hazards ?? []).map(hazard => ({ point: hazard.position, radius: hazard.radius + 55 }))]
  const actors: WildlifeResident[] = []
  const desert = desertIdentity(map.id)
  if (desert) {
    const candidates = DESERT_AMBIENT[desert.phase].map(anchor => ({ anchor, order: random() })).sort((a, b) => a.order - b.order)
    const target = 6 + Math.floor(random() * 3)
    for (const { anchor } of candidates) {
      const home = anchor.position
      const zone = map.zones.findIndex(entry => entry.id === anchor.zone)
      if (zone < 0 || !canOccupy(home, ENEMY_RADIUS + 14, collision) ||
          safe.some(({ point, radius }) => distance(home, point) < radius) ||
          actors.some(actor => distance(actor.home, home) < 225)) continue
      const appearance = anchor.speciesPool[Math.floor(random() * anchor.speciesPool.length)]!
      const archetype = (['basic', 'shooter', 'healer', 'tank'] as const).find(id => DESERT.roles[id] === appearance) ?? 'basic'
      actors.push({ id: anchor.id, home, zone, archetype, heading: random() * Math.PI * 2 })
      if (actors.length >= target) break
    }
    layouts.set(map, { run, actors })
    return actors
  }
  const visited = new Set<string>()
  for (const [zone, { checkpoint }] of map.zones.entries()) {
    const queue = [{ x: Math.floor(checkpoint.x / side), y: Math.floor(checkpoint.y / side) }]
    const tiles: Point[] = []
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const tile = queue[cursor]!
      const key = tile.x + '/' + tile.y
      if (visited.has(key) || !walkableTile(geometry, tile.x, tile.y) || gates.some(gate => inTiles(tile.x, tile.y, gate))) continue
      visited.add(key)
      tiles.push(tile)
      queue.push({ x: tile.x + 1, y: tile.y }, { x: tile.x - 1, y: tile.y },
        { x: tile.x, y: tile.y + 1 }, { x: tile.x, y: tile.y - 1 })
    }
    for (let count = 0; count < WILDLIFE.perZone && tiles.length;) {
      const [tile] = tiles.splice(Math.floor(random() * tiles.length), 1)
      const home = { x: (tile!.x + .23 + random() * .54) * side, y: (tile!.y + .23 + random() * .54) * side }
      if (!canOccupy(home, ENEMY_RADIUS + 14, collision) || safe.some(({ point, radius }) => distance(home, point) < radius) ||
          actors.some(actor => distance(actor.home, home) < 225)) continue
      const motif = map.regions.find(region => inTiles(tile!.x, tile!.y, region.bounds))?.motif ?? map.regions[0]?.motif
      const pool = species[motif ?? 'glade'] ?? species.glade!
      actors.push({ id: `fauna-${zone}-${count++}`, home, zone, archetype: pool[Math.floor(random() * pool.length)]!,
        heading: random() * Math.PI * 2 })
    }
  }
  layouts.set(map, { run, actors })
  return actors
}
