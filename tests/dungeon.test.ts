import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { FOREST_DUNGEON as map } from '../src/content/maps/forest.ts'
import {
  activeGates, dungeonParty, dungeonWalls, dungeonXp, encounterSpawn, parseDungeon, retryDungeon,
  startDungeon, tileIndex, visibleTiles,
} from '../src/domain/dungeon.ts'
import { dungeonCollision, sharedView } from '../src/domain/map-geometry.ts'
import { guardianAttack, guardianHits } from '../src/domain/guardian.ts'
import { aim } from '../src/domain/combat.ts'
import { addCharacter, addProfile } from '../src/domain/roster.ts'
import { canOccupy, clearPath, HEIGHT, WIDTH } from '../src/game/arena.ts'
import { Navigation } from '../src/game/navigation.ts'
import { combatRound } from '../src/game/save.ts'
import { forestRound, startForest } from '../src/domain/forest.ts'
import { legacySave, parseImport, parseSave, recordDungeon } from '../src/persistence/schema.ts'

test('el mapa conectado abre solo el siguiente paso y aloja sus 24 patrullas y los cuatro cofres', () => {
  const state = startDungeon(map, 3, 'ronda')
  const { columns, rows, tileSize } = map.geometry
  const toPoint = (tile: number) => ({ x: (tile % columns + 0.5) * tileSize, y: (Math.floor(tile / columns) + 0.5) * tileSize })
  for (const [index, zone] of map.zones.entries()) {
    const collision = dungeonCollision(map.geometry, [...dungeonWalls(map), ...activeGates(map, state).values()])
    assert.ok(collision.width > WIDTH * 4 && collision.height > HEIGHT * 3)
    const start = tileIndex(map.geometry, map.zones[0]!.checkpoint)
    const reached = new Set([start])
    const visits = [start]
    for (const tile of visits) {
      const col = tile % columns, row = Math.floor(tile / columns)
      for (const [x, y] of [[col - 1, row], [col + 1, row], [col, row - 1], [col, row + 1]] as const) {
        const adjacent = y * columns + x
        if (x < 0 || y < 0 || x >= columns || y >= rows || reached.has(adjacent) ||
            !canOccupy(toPoint(adjacent), 16, collision)) continue
        reached.add(adjacent)
        visits.push(adjacent)
      }
    }
    for (const [other, stop] of map.zones.entries()) {
      assert.equal(reached.has(tileIndex(map.geometry, stop.checkpoint)), other <= index)
    }
    for (const pack of map.encounters.filter(pack => pack.zone === zone.id)) {
      assert.ok(reached.has(tileIndex(map.geometry, pack.position)), pack.id)
      const spawns = encounterSpawn(pack, 3, collision)
      assert.ok(spawns.every(enemy => canOccupy(enemy, 12, collision)), pack.id)
      assert.equal(new Set(spawns.map(at => `${at.x},${at.y}`)).size, spawns.length, pack.id)
    }
    for (const chest of map.chests.filter(chest => chest.zone === zone.id)) {
      assert.ok(reached.has(tileIndex(map.geometry, chest.position)), chest.id)
    }
    state.cleared.push(...map.encounters.filter(pack => pack.zone === zone.id).map(pack => pack.id))
  }
  assert.equal(map.encounters.length, 24)
  assert.equal(dungeonXp(map, state), 1385)
})

test('apuntar, anticipar, navegar y revelar usan los mismos bloqueos del mapa', () => {
  const state = startDungeon(map, 1, 'ronda')
  const walls = dungeonWalls(map)
  const mapCollision = dungeonCollision(map.geometry, [...walls, ...activeGates(map, state).values()])
  const { tileSize } = map.geometry
  const from = { x: 8.5 * tileSize, y: 15.55 * tileSize }
  const to = { x: 10.5 * tileSize, y: from.y }
  const target = { position: to, alive: true }
  const navigation = new Navigation(mapCollision)
  navigation.update([to])
  assert.equal(navigation.waypoint(from), undefined)
  assert.equal(clearPath(from, to, 0, mapCollision), false)
  assert.equal(aim(from, 0, 450, [target], undefined, mapCollision), undefined)
  assert.equal(guardianHits(guardianAttack(1, 1, from, [to], mapCollision), to, mapCollision), false)
  assert.ok(!visibleTiles(map.geometry, from, mapCollision).includes(tileIndex(map.geometry, to)))
  state.cleared.push(...map.zones[0]!.required)
  mapCollision.obstacles = [...walls, ...activeGates(map, state).values()]
  mapCollision.revision = 1
  navigation.update([to])
  assert.ok(navigation.waypoint(from))
  assert.equal(aim(from, 0, 450, [target], undefined, mapCollision), target)
  assert.ok(visibleTiles(map.geometry, from, mapCollision).includes(tileIndex(map.geometry, to)))
})

test('la cámara compartida enmarca al grupo en filas y columnas', () => {
  const positions = [{ x: 1050, y: 900 }, { x: 1270, y: 1120 }, { x: 1100, y: 1490 }]
  const view = sharedView(positions, WIDTH, HEIGHT)
  assert.ok(view.zoom < 0.7)
  assert.deepEqual(view.center, { x: 1160, y: 1195 })
  for (const point of positions) {
    assert.ok(Math.abs(point.x - view.center.x) * view.zoom < WIDTH / 2)
    assert.ok(Math.abs(point.y - view.center.y) * view.zoom < HEIGHT / 2)
  }
  assert.deepEqual(sharedView([positions[0]!], WIDTH, HEIGHT), { center: positions[0], zoom: 1 })
})

test('guardado v6 conserva arena y Alpha v5, restaura el mapa y acredita cofres una vez por vuelta', () => {
  const characters = ['bruma']
  const profiles = addCharacter(addProfile([], 'Equipo', 'equipo'), 'equipo',
    { name: 'Bruma', role: 'archer', species: 'panda', color: '#67edbc' }, 'bruma')
  const forest = startForest(1, 'alpha')
  const existing = parseSave({
    ...legacySave(), version: 5, profiles,
    arenas: [{ characters, round: combatRound(1) }, { characters, forest, round: forestRound(forest) }],
  })!
  assert.equal(existing.arenas[1]?.forest?.run, 'alpha')
  const fresh = startDungeon(map, 1, 'mazmorra')
  const started = recordDungeon(existing, map, characters, structuredClone(fresh))
  fresh.cleared.push(...map.zones[0]!.required)
  fresh.checkpoint = 1
  fresh.chests.push('helechos')
  fresh.players = dungeonParty(map.chests[0]!.position, 1)
  fresh.seen.push(tileIndex(map.geometry, map.chests[0]!.position))
  assert.ok(parseDungeon(fresh, 1))
  const rewarded = recordDungeon(started, map, characters, fresh)
  assert.deepEqual(rewarded.profiles[0]!.characters[0]!.progression, { level: 2, xp: 85, points: 2 })
  assert.deepEqual(recordDungeon(rewarded, map, characters, fresh).profiles, rewarded.profiles)
  assert.deepEqual(parseImport(JSON.stringify(rewarded), existing).data, parseSave(rewarded))
  assert.deepEqual(rewarded.arenas, existing.arenas)
  const retried = retryDungeon(map, fresh)
  assert.deepEqual(retried.players, dungeonParty(map.zones[1]!.checkpoint, 1))
  assert.deepEqual(retried.chests, fresh.chests)
  assert.deepEqual(retried.seen, fresh.seen)
  assert.deepEqual(recordDungeon(rewarded, map, characters, retried).profiles, rewarded.profiles)
  const replay = startDungeon(map, 1, 'nueva')
  assert.deepEqual(recordDungeon(rewarded, map, characters, replay).profiles, rewarded.profiles)

  assert.equal(parseDungeon({ ...fresh, chests: ['helechos', 'helechos'] }, 1), undefined)
  assert.equal(parseDungeon({ ...fresh, seen: [99999] }, 1), undefined)
  assert.equal(parseDungeon({ ...fresh, players: [{ ...fresh.players[0], x: -30 }] }, 1), undefined)
  assert.equal(parseDungeon({ ...fresh, checkpoint: 3 }, 1), undefined)
  assert.equal(parseSave({ ...rewarded, dungeons: [...rewarded.dungeons!, ...rewarded.dungeons!] }), undefined)
  assert.equal(parseSave({ ...rewarded, dungeons: [{ ...rewarded.dungeons![0], characters: Array(1) }] }), undefined)
})
