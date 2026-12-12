import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PLANET_DESIGN, PLANET_GRUNT, PLANET_PHASES, PLANET_ROUTES, planetPatrol, planetRouteUnlocked } from '../src/content/planet/catalog.ts'

test('Espacio: 20 rutas con IDs únicos, fases previas y dificultad anterior', () => {
  assert.equal(PLANET_PHASES.length, 5)
  assert.equal(PLANET_ROUTES.length, 20)
  assert.equal(new Set(PLANET_ROUTES.map(route => route.id)).size, 20)
  for (const route of PLANET_ROUTES) {
    assert.equal(planetRouteUnlocked(route.id, route.requirements, false), false)
    assert.equal(planetRouteUnlocked(route.id, route.requirements, true), true)
    for (const requirement of route.requirements) {
      assert.equal(planetRouteUnlocked(route.id, route.requirements.filter(id => id !== requirement), true), false)
    }
  }
  assert.equal(planetRouteUnlocked('planeta-fase-1-unknown', [], true), false)
})

test('Espacio: formaciones de 1–3 héroes no duplican especialistas ni bloquean puertas', () => {
  let patrols = 0
  const inside = (x: number, y: number, rect: number[]) =>
    x >= rect[0]! && x < rect[0]! + rect[2]! && y >= rect[1]! && y < rect[1]! + rect[3]!
  for (const phase of PLANET_PHASES) {
    const { geometry } = phase
    for (const encounter of phase.encounters) {
      if ('boss' in encounter && encounter.boss) {
        assert.deepEqual(planetPatrol(encounter, 3), [])
        assert.ok(phase.zones.find(zone => zone.id === encounter.zone)?.required.includes(encounter.id))
        assert.ok(PLANET_DESIGN.bosses.some(boss => boss.id === encounter.boss))
        continue
      }
      patrols++
      for (const party of [1, 2, 3] as const) {
        const patrol = planetPatrol(encounter, party)
        assert.deepEqual(patrol.filter(member => !member.reinforcement).map(member => member.enemyId), encounter.enemies)
        assert.ok(patrol.length - encounter.enemies.length <= party - 1)
        assert.ok(patrol.filter(member => member.enemyId === PLANET_GRUNT).length <= 10)
        const occupied = new Set()
        for (const { enemyId, position, reinforcement } of patrol) {
          if (reinforcement) assert.equal(enemyId, PLANET_GRUNT)
          assert.ok(PLANET_DESIGN.enemies.some(enemy => enemy.id === enemyId))
          const x = Math.floor(position.x / geometry.tileSize)
          const y = Math.floor(position.y / geometry.tileSize)
          assert.ok(geometry.walkable.some(rect => inside(x,y,rect)))
          assert.ok(!geometry.obstacles.some(rect => inside(x,y,rect)))
          assert.ok(!geometry.gates.some(gate => inside(x,y,gate.tiles)))
          const key = `${position.x},${position.y}`
          assert.ok(!occupied.has(key))
          occupied.add(key)
        }
      }
    }
  }
  assert.equal(patrols, 15)
})

test('Espacio: se puede llegar a cada puesto de control solo tras abrir su puerta', () => {
  for (const phase of PLANET_PHASES) {
    const { geometry, zones } = phase
    const inRect = ([x, y]: readonly [number, number], [col, row, width, height]: readonly number[]) =>
      x >= col! && x < col! + width! && y >= row! && y < row! + height!
    const checkpoints = zones.map(({ checkpoint: { x, y } }) =>
      [Math.floor(x / geometry.tileSize), Math.floor(y / geometry.tileSize)] as const)
    assert.equal(checkpoints.length, 3)
    const start = checkpoints[0]!
    for (let open = 0; open <= geometry.gates.length; open++) {
      const closed = geometry.gates.slice(open)
      const pending = [start]
      const key = (point: readonly [number, number]) => point.join(',')
      const seen = new Set([key(start)])
      while (pending.length) {
        const [x, y] = pending.pop()!
        for (const cell of [[x - 1,y],[x + 1,y],[x,y - 1],[x,y + 1]] as const) {
          if (seen.has(key(cell)) || !geometry.walkable.some(rect => inRect(cell, rect)) ||
            geometry.obstacles.some(rect => inRect(cell, rect)) ||
            closed.some(({ tiles }) => inRect(cell, tiles))) continue
          seen.add(key(cell))
          pending.push(cell)
        }
      }
      assert.deepEqual(checkpoints.map(cell => seen.has(key(cell))), checkpoints.map((_, index) => index <= open), phase.id)
    }
  }
})

test('Espacio: los 20 mapas conservan puertas, cofres y formaciones sin duplicados', async () => {
  const { planetPilotMap } = await import('../src/content/planet/pilot.ts')
  const { startDungeon, activeGates, encounterSpawn, dungeonWalls } = await import('../src/domain/dungeon.ts')
  const { dungeonCollision } = await import('../src/domain/map-geometry.ts')
  const { canOccupy } = await import('../src/game/arena.ts')
  for(const entry of PLANET_ROUTES){
    const stage=PLANET_PHASES.indexOf(entry.phase)+1
    for(const party of [1,2,3] as const){
      const map=planetPilotMap(party,stage,entry.difficulty)
      assert.equal(map.id,entry.id)
      assert.equal(map.chests.length,2)
      const collision=dungeonCollision(map.geometry,[...dungeonWalls(map),...activeGates(map,startDungeon(map,party,'space-test')).values()])
      for(const pack of map.encounters){
        const spawns=encounterSpawn(pack,party,collision)
        assert.equal(spawns.length,pack.fixedPatrol!.length)
        assert.ok(spawns.every((spawn,i)=>canOccupy(spawn,pack.fixedPatrol![i]!.radius,collision)),pack.id+' in '+map.id)
        if(pack.boss)assert.deepEqual(pack.requires,['recinto-grupo-1'])
      }
    }
  }
})
