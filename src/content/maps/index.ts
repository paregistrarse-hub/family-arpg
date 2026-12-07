import { FOREST_DUNGEON } from './forest.ts'
import type { DungeonMap } from './types.ts'

const maps = new Map<string, DungeonMap>([[FOREST_DUNGEON.id, FOREST_DUNGEON]])

export function dungeonMap(id: string): DungeonMap | undefined {
  return maps.get(id)
}
