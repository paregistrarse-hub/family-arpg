import { FOREST_DUNGEON } from './forest.ts'
import { FOREST_CAMPAIGN_VARIANTS } from '../forest-campaign.ts'
import type { DungeonMap } from './types.ts'

const maps = new Map<string, DungeonMap>([FOREST_DUNGEON, ...FOREST_CAMPAIGN_VARIANTS].map(map => [map.id, map]))

export function dungeonMap(id: string): DungeonMap | undefined {
  return maps.get(id)
}
