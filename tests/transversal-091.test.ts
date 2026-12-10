import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { FOREST_PHASES } from '../src/content/forest-campaign.ts'
import { dungeonMap } from '../src/content/maps/index.ts'
import { WATER_PHASES } from '../src/content/water/catalog.ts'
import { aim, distance, leadProjectile, movingTraceFraction, traceFraction } from '../src/domain/combat.ts'
import { challengeDungeon } from '../src/domain/campaign.ts'
import { dungeonWalls, dungeonXp, parseDungeon, retryDungeon, startDungeon } from '../src/domain/dungeon.ts'
import { dungeonCollision } from '../src/domain/map-geometry.ts'
import { dungeonWildlife, wildlifeDamageScale, wildlifeXp, WILDLIFE } from '../src/domain/wildlife.ts'
import { canOccupy, ENEMY_RADIUS } from '../src/game/arena.ts'
import { legacySave, parseImport, parseSave, recordDungeon } from '../src/persistence/schema.ts'

test('el adelanto intercepta un blanco transversal y conserva los fallos al esquivar', () => {
  const origin = { x: 0, y: 0 }, target = { x: 150, y: 0 }, velocity = { x: 0, y: 175 }
  const speed = 600
  const destination = leadProjectile(origin, target, velocity, speed, 480)
  const flight = distance(origin, destination) / speed
  assert.ok(Math.abs(destination.y - velocity.y * flight) < 1e-8)
  assert.equal(traceFraction(origin, destination, { x: 150, y: -velocity.y * flight }, 16), undefined)
  assert.ok(traceFraction(origin, destination, { x: 150, y: velocity.y * flight }, 16) !== undefined)
  assert.deepEqual(leadProjectile(origin, target, { x: 0, y: 0 }, speed, 480), target)
  const crossing = movingTraceFraction(origin, { x: 110, y: 0 }, { x: 55, y: -45 }, { x: 55, y: 45 }, 8)
  assert.ok(crossing !== undefined && Math.abs(crossing - (.5 - 8 / Math.hypot(110, 90))) < 1e-8)
})

test('apuntar al Kraken reconoce su superficie sin ampliar el alcance contra blancos ordinarios', () => {
  const origin = { x: 300, y: 200 }, position = { x: 400, y: 200 }
  const normal = { position, alive: true }
  const king = { position, alive: true, extraReach: 49 }
  const map = { width: 900, height: 900, obstacles: [], cellSize: 64 }
  assert.equal(aim(origin, 0, 60, [normal], undefined, map), undefined)
  assert.equal(aim(origin, 0, 60, [king], undefined, map), king)
  assert.equal(aim(origin, Math.PI, 60, [king], undefined, map), undefined)
})

test('cada fase tiene fauna reproducible y espaciada, fuera de santuarios y jefes', () => {
  for (const { id } of [...FOREST_PHASES, ...WATER_PHASES]) {
    const map = dungeonMap(id)!
    const wildlife = dungeonWildlife(map, 'reproducible-a')
    const alternate = dungeonWildlife(map, 'reproducible-b')
    assert.deepEqual(dungeonWildlife(map, 'reproducible-a'), wildlife)
    assert.notDeepEqual(wildlife, alternate)
    assert.ok(wildlife.length >= map.zones.length * 2, id)
    assert.ok(wildlife.length <= map.zones.length * WILDLIFE.perZone)
    assert.deepEqual(dungeonWildlife(challengeDungeon(map), 'reproducible-a'), [])
    const collision = dungeonCollision(map.geometry, dungeonWalls(map))
    for (const [index, actor] of wildlife.entries()) {
      assert.ok(canOccupy(actor.home, ENEMY_RADIUS, collision), actor.id)
      assert.ok(wildlife.slice(0, index).every(previous => distance(actor.home, previous.home) >= 225))
      assert.ok(map.zones.every(zone => distance(zone.checkpoint, actor.home) >= 280))
      assert.ok(map.encounters.filter(pack => pack.boss).every(pack => distance(pack.position, actor.home) >= 370))
    }
  }
})

test('una baja de fauna se acredita una vez, persiste tras caer y no marca objetivos', () => {
  const map = dungeonMap(WATER_PHASES[0].id)!
  const state = startDungeon(map, 1, 'fauna-prueba')
  const defeated = dungeonWildlife(map, state.run).find(actor => actor.zone === 0)!
  const previous = { ...legacySave(), version: 11,
    profiles: [{ id: 'marea', name: 'Marea', forestVictories: FOREST_PHASES.map(phase => phase.id),
      characters: [{ id: 'bruma', name: 'Bruma', role: 'mage', species: 'panda', color: '#67edbc',
        skills: {}, equipment: {}, attributes: {}, progression: { level: 8, xp: 0, points: 14 } }] }],
    dungeons: [{ characters: ['bruma'], dungeon: state }],
  }
  const upgraded = parseImport(JSON.stringify(previous), legacySave()).data
  assert.equal(upgraded.version, 14)
  const earned = { ...state, wildDefeats: [defeated.id] }
  const confirmed = recordDungeon(upgraded, map, ['bruma'], earned)
  assert.equal(confirmed.profiles[0]?.characters[0]?.progression.xp, wildlifeXp(map))
  assert.equal(dungeonXp(map, earned), wildlifeXp(map))
  assert.deepEqual(earned.cleared, [])
  assert.deepEqual(confirmed.profiles[0]?.waterVictories, undefined)
  const restored = parseImport(JSON.stringify(confirmed), legacySave()).data
  const retried = retryDungeon(map, restored.dungeons![0]!.dungeon)
  assert.deepEqual(retried.wildDefeats, [defeated.id])
  assert.equal(recordDungeon(restored, map, ['bruma'], retried).profiles[0]?.characters[0]?.progression.xp, wildlifeXp(map))
  assert.equal(parseDungeon({ ...earned, wildDefeats: [defeated.id, defeated.id] }, 1), undefined)
  assert.equal(parseDungeon({ ...earned, wildDefeats: ['fauna-3-99'] }, 1), undefined)
  assert.equal(parseSave({ ...restored, version: 11 }), undefined)
})

test('el daño de fauna corresponde a su zona de origen y tamaño del equipo', () => {
  for (const id of ['bosque-fase-1','agua-fase-1','desierto-fase-1']) {
    const map = dungeonMap(id)!
    for (const [zone, area] of map.zones.entries()) {
      assert.equal(wildlifeDamageScale(map, zone, 1), area.damage)
      assert.equal(wildlifeDamageScale(map, zone, 2), area.damage * 1.10)
      assert.equal(wildlifeDamageScale(map, zone, 3), area.damage * 1.18)
    }
  }
})
