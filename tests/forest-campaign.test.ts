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

import { campaignUnlocked, challengeCharacter, challengeMapId } from '../src/domain/campaign.ts'
import { deriveStats } from '../src/domain/progression.ts'
import type { Character, PlayerProfile } from '../src/domain/roster.ts'
import { legacySave, parseSave, recordDungeon, recordMastery } from '../src/persistence/schema.ts'

const hero = (id: string): Character => ({ id, name: id, species: 'panda', role: 'warrior', color: '#67edbc',
  progression: { level: 1, xp: 0, points: 0 }, equipment: {}, skills: {}, attributes: {}, gold: 15 })
const family = (id: string, ...members: Character[]): PlayerProfile => ({ id, name: id, characters: members })
const completed = (map: DungeonMap, players: number, run = 'complete') => {
  const snapshot = startDungeon(map, players, run)
  return { ...snapshot, checkpoint: map.zones.length - 1, cleared: map.zones.flatMap(zone => zone.required), chests: map.chests.map(chest => chest.id) }
}

test('migration and campaign rewards preserve gold and credit each profile once without weakening group unlocks', () => {
  const profiles = [family('A', hero('a'), hero('b')), family('C', hero('c'))]
  const data = parseSave({ ...legacySave(), version: 8, profiles })!
  assert.equal(data.version, 11)
  assert.equal(data.profiles[0]!.characters[0]!.gold, 15)
  const ids = ['a', 'b', 'c']
  const first = dungeonMap(FOREST_PHASES[0].id)!
  const second = dungeonMap(FOREST_PHASES[1].id)!
  assert.equal(campaignUnlocked(data.profiles, ids, second.id), false)
  assert.equal(recordDungeon(data, second, ids, completed(second, 3)), data)
  const win = recordDungeon(data, first, ids, completed(first, 3))
  assert.ok(win.profiles.every(profile => profile.forestVictories?.length === 1))
  assert.equal(win.profiles[0]!.characters[0]!.gold, 60)
  assert.deepEqual(recordDungeon(win, first, ids, completed(first, 3)), win)
  const next = recordDungeon(win, second, ids, completed(second, 3))
  assert.equal(next.dungeons?.length, 2)
  assert.equal(new Set(next.dungeons?.flatMap(entry => entry.loot?.map(drop => drop.item.id) ?? [])).size,
    next.dungeons?.reduce((sum, entry) => sum + (entry.loot?.length ?? 0), 0))
  assert.ok(parseSave(JSON.parse(JSON.stringify(next))))
  const invalid = { ...win, profiles: [{ ...win.profiles[0]!, forestVictories: [second.id] }] }
  assert.equal(parseSave(invalid), undefined)
  const newcomer = family('D', hero('d'))
  assert.ok(campaignUnlocked(win.profiles, ['b'], second.id))
  assert.ok(!campaignUnlocked([...win.profiles, newcomer], ['b', 'd'], second.id))
})

test('mastery requires real conditions, preserves builds and grants capped profile life including inactive members', () => {
  const original = hero('a')
  const normal = challengeCharacter({ ...original, forestMastery: true, equipment: { weapon: 'irrelevant' } })
  assert.equal(normal.progression.level, 8)
  assert.deepEqual(normal.equipment, {})
  assert.equal(normal.forestMastery, undefined)
  const ids = ['a', 'b']
  const owners = { ...family('A', original, hero('b'), hero('inactive')), forestVictories: FOREST_PHASES.map(phase => phase.id) }
  let data = { ...legacySave(), profiles: [owners] }
  const classic = dungeonMap('bosque-encantado')!
  data = recordDungeon(data, classic, ['inactive'], startDungeon(classic, 1, 'keep-life'))
  const stars = ['sin-dano', 'equipo-unido', 'contrarreloj'] as const
  for (const [index, star] of stars.entries()) {
    const map = dungeonMap(challengeMapId(star))!
    const snapshot = completed(map, 2)
    const failed = structuredClone(snapshot)
    if (star === 'sin-dano') failed.stats[0]!.received = 1
    else if (star === 'equipo-unido') failed.stats[0]!.downs = 1
    else failed.elapsed = 300_000
    assert.equal(recordMastery(data, ids, star, map, failed), undefined)
    if (star === 'equipo-unido') assert.equal(recordMastery(data, ['a'], star, map, snapshot), undefined)
    data = recordMastery(data, ids, star, map, snapshot)!
    assert.equal(data.profiles[0]!.forestStars?.length, index + 1)
    assert.equal(recordMastery(data, ids, star, map, snapshot), data)
  }
  const reload = parseSave(JSON.parse(JSON.stringify(data)))!
  assert.equal(reload.dungeons?.length, 1)
  assert.equal(reload.profiles[0]!.characters[0]!.gold, 15)
  const member = reload.profiles[0]!.characters.at(-1)!
  assert.equal(deriveStats(member).life, Math.round(deriveStats(original).life * 1.05))
  const life = reload.dungeons![0]!.dungeon.players[0]!.life * deriveStats(member).life / 100
  assert.ok(Math.abs(life - deriveStats(original).life) < 1e-8)
})
