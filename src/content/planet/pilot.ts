import { PLANET_PHASES, planetPatrol, PLANET_DESIGN } from './catalog.ts'
import type { DungeonMap, MapGeometry, MapPalette, TileRect } from '../maps/types.ts'
import type { EnemyId } from '../combat.ts'

const candidate = PLANET_PHASES[0]!
const tileRect = (rect: readonly number[]): TileRect => {
  if (rect.length !== 4 || !rect.every(Number.isInteger)) throw new Error('Invalid Space tile rectangle')
  return [rect[0]!, rect[1]!, rect[2]!, rect[3]!]
}
const geometry: MapGeometry = {
  ...candidate.geometry, walkable: candidate.geometry.walkable.map(tileRect),
  obstacles: candidate.geometry.obstacles.map(tileRect),
  gates: candidate.geometry.gates.map(gate => ({ ...gate, tiles: tileRect(gate.tiles) })),
}
const archetypes = ['shooter', 'caller', 'healer', 'charger', 'swift'] as const satisfies readonly EnemyId[]
const palette: MapPalette = candidate.palette
export function planetPilotMap(party: 1 | 2 | 3): DungeonMap {
  return {
    id: candidate.id, name: candidate.name, planetBiome: candidate.biome, geometry, wildlife: false,
    regions: [{ bounds: [0,0,geometry.columns,geometry.rows], palette }], paths: candidate.paths,
    landmarks: candidate.landmarks.map(mark => ({ position: mark.position, kind: 'crystals', color: 0x43d3ea, assetId: mark.id })),
    encounters: candidate.encounters.map(pack => ({
      id: pack.id, zone: pack.zone, position: pack.position, enemies: [],
      fixedPatrol: planetPatrol(pack, party).map(member => {
        const enemy = PLANET_DESIGN.enemies.find(enemy => enemy.id === member.enemyId)
        const archetype = archetypes.find(kind => kind === enemy?.archetype)
        if (!enemy || !archetype) throw new Error('Invalid Space enemy: ' + member.enemyId)
        return { enemyId: member.enemyId, position: member.position, archetype, radius: enemy.radius,
          life: enemy.lifeMultiplier ?? 1, damage: enemy.damageMultiplier ?? 1 }
      }),
    })),
    zones: candidate.zones.map(zone => ({ ...zone, hint: candidate.objective, life: 11, damage: 1.4, xp: 0 })),
    chests: candidate.chests.map(chest => ({ ...chest, name: 'Suministros de aterrizaje', xp: 0 })),
    victoryXp: 0,
  }
}
