import { readFileSync } from 'node:fs'
import { sfxAudioPath } from '../src/audio/wildverse-audio.ts'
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

test('Espacio: la ruta obligatoria da exactamente 237.000 XP y no premia dos veces',async()=>{
  const [{dungeonMap},{dungeonXp,startDungeon},{grantXp},{adventureRewards}]=await Promise.all([
    import('../src/content/maps/index.ts'),import('../src/domain/dungeon.ts'),import('../src/domain/progression.ts'),import('../src/domain/loot.ts'),
  ])
  let progress={level:40,xp:0,points:78}
  let total=0
  for(const phase of PLANET_PHASES){
    const map=dungeonMap(phase.id)!
    const run=startDungeon(map,1,phase.id)
    run.cleared=map.encounters.map(pack=>pack.id)
    const xp=dungeonXp(map,run)
    total+=xp
    progress=grantXp(progress,xp)
    assert.equal(adventureRewards(map,[],run,run,[]).gold,0)
  }
  assert.equal(total,237000)
  assert.equal(progress.level,50)
})

test('Espacio: los proc son acotados, dependen del arma y no se encadenan',async()=>{
  const [{PlanetLegendaryCombat},{PLANET_LEGENDARIES}]=await Promise.all([
    import('../src/domain/planet-legendary.ts'),import('../src/content/planet/rewards.ts'),
  ])
  const combat=new PlanetLegendaryCombat<object,object>()
  const hero={},target={}
  const [sword,bow,mage,scepter]=PLANET_LEGENDARIES
  assert.equal(combat.impact(hero,'sword',sword,'basic',target,1)?.pulse,.25)
  assert.equal(combat.impact(hero,'sword',sword,'basic',target,2),undefined)
  assert.equal(combat.impact(hero,'mage',mage,'basic',target,3),undefined)
  assert.equal(combat.impact(hero,'mage',mage,'special',target,4)?.max,2)
  assert.equal(combat.impact(hero,'bow',bow,'basic',target,5),undefined)
  assert.equal(combat.impact(hero,'bow',bow,'basic',target,6),undefined)
  assert.equal(combat.impact(hero,'bow',bow,'basic',target,7)?.bonus,.35)
  assert.equal(combat.impact(hero,'scepter',scepter,'companion',target,8),undefined)
  combat.impact(hero,'scepter',scepter,'basic',target,9)
  assert.equal(combat.impact(hero,'scepter',scepter,'companion',target,10)?.bonus,.25)
  assert.equal(combat.impact(hero,'scepter',scepter,'companion',target,11),undefined)
})

test('Espacio: las maestrías exigen todos sus hitos sin perder condiciones',async()=>{
  const [{planetMasteryPassed},{planetPilotMap},{startDungeon}]=await Promise.all([
    import('../src/content/planet/masteries.ts'),import('../src/content/planet/pilot.ts'),import('../src/domain/dungeon.ts'),
  ])
  const s=startDungeon(planetPilotMap(2),2,'space-mastery')
  assert.equal(planetMasteryPassed('planeta-habilidad',s),false)
  const circuits={...s,safeCircuits:['laser-grid-1','laser-grid-2','laser-grid-3'],trapHits:0}
  assert.equal(planetMasteryPassed('planeta-habilidad',circuits),true)
  assert.equal(planetMasteryPassed('planeta-habilidad',{...circuits,trapHits:1}),false)
  const network={...s,completedNestIds:['nest-1','nest-2','nest-3'],nestsDestroyed:0,generatorsDamaged:0}
  assert.equal(planetMasteryPassed('planeta-cooperacion',network),true)
  assert.equal(planetMasteryPassed('planeta-cooperacion',{...network,generatorsDamaged:1}),false)
  assert.equal(planetMasteryPassed('planeta-cooperacion',{...network,stats:s.stats.slice(0,1)}),false)
  const boss={...s,bossPatterns:['emperor-sweep','emperor-core','emperor-cross','emperor-drones','emperor-shield']}
  assert.equal(planetMasteryPassed('planeta-dominio',boss),false)
  boss.bossPatterns.push('weakpoint-open')
  assert.equal(planetMasteryPassed('planeta-dominio',boss),true)
})


test('Espacio: los seis especialistas tienen un patrón de recursos estable', async()=>{
  const {planetEnemyPattern}=await import('../src/content/planet/catalog.ts')
  assert.equal(PLANET_DESIGN.enemies.length,6)
  for(const entry of PLANET_DESIGN.enemies){
    assert.equal(planetEnemyPattern(entry.id),entry.pattern)
    assert.ok(Object.hasOwn(PLANET_DESIGN.patterns,entry.pattern))
  }
  assert.equal(planetEnemyPattern(undefined),undefined)
  assert.equal(planetEnemyPattern('unknown'),undefined)
})

test('Espacio: todo patrón resuelve un aviso y un impacto Ogg reales', () => {
  for (const id of Object.keys(PLANET_DESIGN.patterns)) for (const cue of ['warning', 'impact'] as const) {
    const path = sfxAudioPath(`planet-${id}-${cue}`)
    const bytes = readFileSync(new URL('../public/audio/wildverse/' + path, import.meta.url))
    assert.equal(bytes.subarray(0, 4).toString('ascii'), 'OggS', path)
  }
  assert.notEqual(sfxAudioPath('planet-alien-blaster-warning'), sfxAudioPath('planet-alien-blaster-impact'))
})
