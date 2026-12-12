import { PLANET_VARIANTS } from '../planet/pilot.ts'
import { PREHISTORIC_VARIANTS, PREHISTORIC_TRIAD } from '../prehistoric/catalog.ts'
import { FOREST_DUNGEON } from './forest.ts'
import { FOREST_CAMPAIGN_VARIANTS } from '../forest-campaign.ts'
import { WATER_VARIANTS } from '../water/rules.ts'
import { DESERT_VARIANTS } from '../desert/rules.ts'
import { CANDY_VARIANTS } from '../candy/catalog.ts'
import type { DungeonMap } from './types.ts'

const maps = new Map<string, DungeonMap>([FOREST_DUNGEON, ...FOREST_CAMPAIGN_VARIANTS, ...WATER_VARIANTS, ...DESERT_VARIANTS, ...CANDY_VARIANTS, ...PREHISTORIC_VARIANTS, PREHISTORIC_TRIAD, ...PLANET_VARIANTS].map(map => [map.id, map]))

export function dungeonMap(id: string): DungeonMap | undefined {
  return maps.get(id)
}
