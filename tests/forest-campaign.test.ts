import test from 'node:test'
import assert from 'node:assert/strict'
import { FOREST_CAMPAIGN_MAPS } from '../src/content/maps/forest-campaign.ts'
import { FOREST_CAMPAIGN_VARIANTS, FOREST_PHASES, FOREST_DIFFICULTY_IDS, forestMapId, forestMapIdentity,
  forestPhaseUnlocked, forestRarityWeight, forestLootLevel } from '../src/content/forest-campaign.ts'
import { dungeonMap } from '../src/content/maps/index.ts'
import { dungeonWalls, encounterSpawn, startDungeon, parseDungeon, dungeonParty } from '../src/domain/dungeon.ts'
import { dungeonCollision, walkableTile, inTiles } from '../src/domain/map-geometry.ts'
import { canOccupy, PLAYER_RADIUS, ENEMY_RADIUS } from '../src/game/arena.ts'
import type { DungeonMap, Point, TileRect } from '../src/content/maps/types.ts'

function reachable(map: DungeonMap, start: Point, closed: readonly TileRect[] = []) {
  const size = map.geometry.tileSize
  const queue: [number, number][] = [[Math.floor(start.x / size), Math.floor(start.y / size)]]
  const seen = new Set<string>()
  while (queue.length) {
    const [x, y] = queue.pop()!
    const key = x + ',' + y
    if (seen.has(key) || !walkableTile(map.geometry, x, y) || closed.some(r => inTiles(x, y, r))) continue
    seen.add(key)
    queue.push([x+1,y], [x-1,y], [x,y+1], [x,y-1])
  }
  return (point: Point) => seen.has(Math.floor(point.x / size) + ',' + Math.floor(point.y / size))
}

test('campaign preserves old map and registers all 20 stable variants', () => {
  assert.equal(dungeonMap('bosque-encantado')?.id, 'bosque-encantado')
  assert.equal(FOREST_CAMPAIGN_MAPS.length, 5)
  assert.equal(new Set(FOREST_CAMPAIGN_VARIANTS.map(map => map.id)).size, 20)
  for (const map of FOREST_CAMPAIGN_VARIANTS) {
    assert.equal(dungeonMap(map.id), map)
    assert.ok(forestMapIdentity(map.id))
    for (const count of [1,2,3]) assert.ok(parseDungeon(startDungeon(map, count, 'test-run'), count))
  }
})

test('all campaign gates, checkpoints, chests and spawn positions are navigable', () => {
  for (const map of FOREST_CAMPAIGN_MAPS) {
    const collision = dungeonCollision(map.geometry, dungeonWalls(map))
    const entry = map.zones[0]!.checkpoint
    const all = reachable(map, entry)
    for (const zone of map.zones) {
      assert.ok(all(zone.checkpoint), map.id + ' ' + zone.id)
      assert.ok(dungeonParty(zone.checkpoint, 3).every(p => canOccupy(p, PLAYER_RADIUS, collision)))
      for (const id of zone.required) assert.ok(map.encounters.some(e => e.id === id && e.zone === zone.id))
    }
    for (const chest of map.chests) {
      assert.ok(all(chest.position))
      assert.ok(canOccupy(chest.position, PLAYER_RADIUS, collision))
    }
    for (const pack of map.encounters) {
      assert.ok(all(pack.position))
      const enemies = encounterSpawn(pack, 3, collision)
      assert.ok(enemies.every(p => canOccupy(p, ENEMY_RADIUS, collision)), map.id + ' ' + pack.id)
      assert.equal(new Set(enemies.map(p => p.x + ',' + p.y)).size, enemies.length, map.id + ' ' + pack.id)
      assert.ok(pack.requires?.every(id => id !== pack.id && map.encounters.some(e => e.id === id && e.zone === pack.zone)) ?? true)
    }
    for (let i=0; i<map.geometry.gates.length; i++) {
      const current = reachable(map, entry, map.geometry.gates.slice(i).map(gate => gate.tiles))
      assert.ok(!current(map.zones[i+1]!.checkpoint), map.id + ' gate ' + i)
      for (const pack of map.encounters.filter(e => e.zone === map.zones[i]!.id)) assert.ok(current(pack.position))
    }
  }
})

test('unlocks are sequential per difficulty, loot stays bounded and weights remain weights', () => {
  const wins = new Set<string>()
  for (const difficulty of FOREST_DIFFICULTY_IDS) {
    for (const [index, phase] of FOREST_PHASES.entries()) {
      assert.ok(forestPhaseUnlocked(phase.id, difficulty, wins))
      const next = FOREST_PHASES[index+1]
      if (next) assert.equal(forestPhaseUnlocked(next.id, difficulty, wins), false)
      const id = forestMapId(phase.id, difficulty)
      wins.add(id)
      assert.equal(forestLootLevel(id, 2, 1), 1)
      assert.ok(forestLootLevel(id, 2, 50) <= phase.lootMax)
      assert.equal(forestRarityWeight(id, 'common', 50), 50)
    }
  }
  assert.equal(forestRarityWeight('bosque-fase-5-legendary', 'legendary', 5), 15)
})
