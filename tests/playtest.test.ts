import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { FOREST_CAMPAIGN_MAPS } from '../src/content/maps/forest-campaign.ts'
import { FOREST_DUNGEON } from '../src/content/maps/forest.ts'
import { distance } from '../src/domain/combat.ts'
import { dungeonWalls, activeGates, packArchetypes, startDungeon } from '../src/domain/dungeon.ts'
import { changeInventory, type Item } from '../src/domain/inventory.ts'
import { dungeonCollision } from '../src/domain/map-geometry.ts'
import { dungeonResidents } from '../src/domain/residents.ts'
import type { Character } from '../src/domain/roster.ts'
import { approachScore, attackJitter, flank } from '../src/domain/tactics.ts'
import { ENEMY_RADIUS, canOccupy } from '../src/game/arena.ts'
import { collectDungeonLootBatch, legacySave, parseSave } from '../src/persistence/schema.ts'

const item = (id: string, favorite?: true): Item => ({ id, kind: 'helmet', level: 1, rarity: 'common', affixes: {}, favorite })
const hero: Character = { id: 'hero', name: 'Brasa', role: 'warrior', species: 'tiger', color: '#67edbc',
  progression: { level: 1, xp: 0, points: 0 }, equipment: {}, skills: {}, attributes: {} }

test('residentes deterministas en los seis mapas, transitables y conservando índices publicados', () => {
  for (const map of [FOREST_DUNGEON, ...FOREST_CAMPAIGN_MAPS]) for (const count of [1, 3]) {
    const layout = dungeonResidents(map, count)
    assert.deepEqual(dungeonResidents(map, count), layout)
    const collision = dungeonCollision(map.geometry, [...dungeonWalls(map), ...activeGates(map, startDungeon(map, count, 'test')).values()])
    for (const pack of map.encounters) {
      const points = layout.get(pack.id)!
      assert.deepEqual(points.map(point => point.archetype), packArchetypes(pack, count))
      assert.ok(points.every(point => canOccupy(point, ENEMY_RADIUS, collision)), pack.id)
      assert.ok(points.every((point, index) => points.slice(0, index).every(previous => distance(point, previous) >= 24)), pack.id)
    }
  }
})

test('aproximación diferenciada, reparto suave y jitter determinista acotado', () => {
  const target = { x: 100, y: 120 }
  const origin = { x: 70, y: 120 }
  assert.notDeepEqual(flank(origin, target, 0, 40, 'wolf'), flank(origin, target, 5, 40, 'wolf'))
  assert.ok(distance(flank(origin, target, 0, 180, 'plant'), target) > 125)
  assert.ok(approachScore(origin, target, 1, false) > approachScore(origin, target, 0, false))
  assert.ok(approachScore(origin, target, 1, true) < approachScore(origin, target, 0, false))
  assert.equal(new Set(Array.from({ length: 12 }, (_, index) => attackJitter(index))).size, 12)
})

test('destrucción protegida, recogida por lote y migración v9 sin pérdida ni duplicación', () => {
  const equipped = item('equipado')
  const favorite = item('favorito', true)
  const character = { ...hero, equipment: { helmet: equipped.id }, items: [equipped, favorite, item('liberar')] }
  assert.throws(() => changeInventory(character, { kind: 'destroy', id: favorite.id }), /favorito/)
  assert.throws(() => changeInventory(character, { kind: 'destroy', id: equipped.id }), /Desequipa/)
  const after = changeInventory(character, { kind: 'destroy', id: 'liberar' })
  const dungeon = startDungeon(FOREST_DUNGEON, 1, 'lote')
  const loot = ['a', 'b', 'c'].map(id => ({ owner: hero.id, item: item(id), position: dungeon.players[0]! }))
  const data = parseSave(JSON.parse(JSON.stringify({ ...legacySave(), version: 9,
    profiles: [{ id: 'profile', name: 'Familia', characters: [after] }], dungeons: [{ characters: [hero.id], dungeon, loot }] })))!
  assert.equal(data.version, 11)
  assert.equal(collectDungeonLootBatch(data, dungeon.mapId, ['hero'], 'hero', ['a'], 'otra'), undefined)
  const next = collectDungeonLootBatch(data, dungeon.mapId, ['hero'], 'hero', ['a', 'a', 'b'], 'lote')!
  assert.deepEqual(next.profiles[0]!.characters[0]!.items?.map(item => item.id), ['equipado', 'favorito', 'a', 'b'])
  assert.deepEqual(next.dungeons?.[0]?.loot?.map(drop => drop.item.id), ['c'])
  assert.equal(collectDungeonLootBatch(next, dungeon.mapId, ['hero'], 'hero', ['a'], 'lote'), undefined)
})
