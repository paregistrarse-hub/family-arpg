import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { ENEMY_RADIUS, OBSTACLES, canOccupy, clearPath, type Point } from '../src/game/arena.ts'
import { Navigation } from '../src/game/navigation.ts'
import { freshRound, parseRound } from '../src/game/save.ts'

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
