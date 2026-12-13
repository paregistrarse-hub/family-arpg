import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { ENEMY_RADIUS, OBSTACLES, PLAYER_RADIUS, canOccupy, clearPath, clipPath, type Point } from '../src/game/arena.ts'
import { Navigation } from '../src/game/navigation.ts'
import { combatRound, freshRound, parseRound, stressRound, STRESS_ENEMY_COUNTS } from '../src/game/save.ts'

test('valida posiciones y recursos antes de recuperar una partida', () => {
  const valid = freshRound()
  valid.players[0]!.mana = 18.5
  valid.enemies[2]!.life = 0
  assert.deepEqual(parseRound(JSON.parse(JSON.stringify(valid))), valid)
  assert.equal(parseRound({ ...valid, version: 2 }), undefined)
  assert.equal(parseRound({ ...valid, players: [] }), undefined)
  valid.players[0]!.life = -1
  assert.equal(parseRound(valid), undefined)
  valid.players[0]!.life = 80
  Object.assign(valid.players[0]!, OBSTACLES[0])
  assert.equal(parseRound(valid), undefined)
  assert.equal(parseRound({ ...freshRound(), enemies: [null] }), undefined)
})

test('las paredes bloquean el paso y los ataques en línea recta', () => {
  assert.equal(canOccupy({ x: 8, y: 120 }, ENEMY_RADIUS), false)
  assert.equal(clearPath({ x: 195, y: 75 }, { x: 195, y: 195 }), false)
  assert.equal(clearPath({ x: 75, y: 75 }, { x: 75, y: 195 }, ENEMY_RADIUS), true)
  assert.equal(clearPath({ x: 114, y: 75 }, { x: 114, y: 195 }), true)
  assert.equal(clearPath({ x: 114, y: 75 }, { x: 114, y: 195 }, ENEMY_RADIUS), false)
  assert.equal(clearPath({ x: 75, y: 120 }, { x: 300, y: 120 }), false)
  assert.equal(clearPath({ x: 75, y: 119 }, { x: 300, y: 119 }), true)
  assert.equal(clearPath({ x: 75, y: 75 }, { x: 120, y: 120 }), false)
})

test('un salto puede salir del borde de una pared e impide atravesarla', () => {
  const touching = { x: 195, y: 120 - PLAYER_RADIUS }
  const away = { x: 195, y: 85 }
  assert.equal(clearPath(touching, away, PLAYER_RADIUS), true)
  assert.deepEqual(clipPath(touching, away, PLAYER_RADIUS), away)
  assert.deepEqual(clipPath(touching, { x: 195, y: 175 }, PLAYER_RADIUS), touching)
  assert.equal(clearPath(away, touching, PLAYER_RADIUS), false)
})

test('rechaza huecos preservados por IndexedDB en cuerpos y recompensas', () => {
  const round = combatRound(3)
  const players = [...round.players]
  const enemies = [...round.enemies]
  const foes = [0, 1]
  delete players[0]
  delete enemies[0]
  delete foes[0]
  assert.equal(parseRound({ ...round, players }), undefined)
  assert.equal(parseRound({ ...round, enemies }), undefined)
  assert.equal(parseRound({ ...round, rewards: { run: 'huecos', foes, objective: false } }), undefined)
})

test('la navegación encuentra un camino alrededor de una barrera', () => {
  const navigation = new Navigation()
  const target = { x: 195, y: 195 }
  let position: Point = { x: 195, y: 75 }
  navigation.update([target])
  assert.equal(clearPath(position, target, ENEMY_RADIUS), false)
  for (let step = 0; step < 24 && !clearPath(position, target, ENEMY_RADIUS); step++) {
    const waypoint = navigation.waypoint(position)
    assert.ok(waypoint)
    assert.ok(canOccupy(waypoint, ENEMY_RADIUS))
    position = waypoint
  }
  assert.equal(clearPath(position, target, ENEMY_RADIUS), true)
  navigation.update([])
  assert.equal(navigation.waypoint(position), undefined)
})

test('la navegación amplía el campo al consultar actores más lejanos y descarta rutas al cambiar de objetivo', () => {
  const nav = new Navigation({ width: 210, height: 90, cellSize: 30, obstacles: [] })
  const target = { x: 15, y: 45 }
  const near = { x: 45, y: 45 }
  const far = { x: 195, y: 45 }
  const farStep = { x: 165, y: 45 }
  nav.update([target])
  assert.deepEqual(nav.waypoint(near), target)
  nav.update([target])
  assert.deepEqual(nav.waypoint(far), farStep)
  assert.deepEqual(nav.waypoint(near), target)
  nav.update([far])
  assert.deepEqual(nav.waypoint(near), { x: 75, y: 45 })
  assert.equal(nav.waypoint(far), undefined)
})

test('las cargas de diagnóstico tienen apariciones válidas y reproducibles para uno a tres jugadores', () => {
  for (const players of [1, 2, 3]) {
    for (const count of STRESS_ENEMY_COUNTS) {
      const round = stressRound(players, count)
      assert.equal(round.players.length, players)
      assert.equal(round.enemies.length, count)
      assert.equal(new Set(round.enemies.map(enemy => JSON.stringify([enemy.x, enemy.y]))).size, count)
      assert.ok(round.enemies.every(enemy => canOccupy(enemy, ENEMY_RADIUS) &&
        round.players.every(player => Math.hypot(player.x - enemy.x, player.y - enemy.y) >= 90)))
      assert.deepEqual(stressRound(players, count), round)
      if (count > 12) assert.equal(parseRound(round, players), undefined)
    }
  }
})


test('la navegación no conecta centros libres separados por una pared delgada y revalida al abrirla', () => {
  const map = {width:192,height:64,cellSize:64,revision:0,obstacles:[{x:64,y:32,width:4,height:64}]}
  const a={x:32,y:32},b={x:96,y:32}
  assert.ok(canOccupy(a,ENEMY_RADIUS+1,map) && canOccupy(b,ENEMY_RADIUS+1,map))
  const nav=new Navigation(map)
  const shared=new Navigation(map)
  nav.update([b]);shared.update([a])
  assert.equal(nav.waypoint(a),undefined)
  assert.equal(shared.waypoint(b),undefined)
  map.obstacles=[];map.revision++
  nav.update([b]);shared.update([a])
  assert.deepEqual(nav.waypoint(a),b)
  assert.deepEqual(shared.waypoint(b),a)
  map.obstacles=[{x:64,y:32,width:4,height:64}];map.revision++
  nav.update([b]);assert.equal(nav.waypoint(a),undefined)
})
