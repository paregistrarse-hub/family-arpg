import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import type Phaser from 'phaser'
import { PREHISTORIC_TRIAD, PREHISTORIC_VARIANTS } from '../src/content/prehistoric/catalog.ts'
import { activeGates, dungeonWalls, startDungeon } from '../src/domain/dungeon.ts'
import { dungeonCollision, tileRectangle } from '../src/domain/map-geometry.ts'
import { canOccupy, PLAYER_RADIUS } from '../src/game/arena.ts'
import { prehistoricGate } from '../src/game/prehistoric-gate.ts'

test('las cuarenta puertas prehistóricas centran toda su señal visual y abren al limpiar su zona', () => {
  let total = 0
  for (const map of PREHISTORIC_VARIANTS) {
    const state = startDungeon(map, 1, 'gates')
    const gates = activeGates(map, state)
    assert.equal(gates.size, 2, map.id)
    const walls = dungeonWalls(map)
    for (const [index, gate] of gates) {
      const byDesign = tileRectangle(map.geometry.gates[index]!.tiles, map.geometry.tileSize)
      assert.deepEqual(gate, byDesign)
      const collision = () => dungeonCollision(map.geometry, [...walls, ...activeGates(map, state).values()])
      assert.ok(!canOccupy(gate, PLAYER_RADIUS, collision()), map.id)

      let stroke = 0, depth = 0, rotation = 0, name = ''
      const point = (x: number, y: number, padding = 0) => {
        assert.ok(Math.abs(x) + padding <= gate.width / 2, map.id + ' ' + x)
        assert.ok(Math.abs(y) + padding <= gate.height / 2, map.id + ' ' + y)
      }
      const art = {
        setName(n: string) { name = n; return this },
        setDepth(n: number) { depth = n; return this },
        setRotation(n: number) { rotation = n; return this },
        fillStyle() { return this },
        lineStyle(w: number) { stroke = w; return this },
        fillRect(x: number, y: number, w: number, h: number) {
          point(x, y); point(x + w, y + h); return this
        },
        strokeRect(x: number, y: number, w: number, h: number) {
          point(x, y, stroke / 2); point(x + w, y + h, stroke / 2); return this
        },
        fillPoints(points: readonly { x: number; y: number }[]) {
          for (const p of points) point(p.x, p.y)
          return this
        },
        lineBetween(x1: number, y1: number, x2: number, y2: number) {
          point(x1, y1, stroke / 2); point(x2, y2, stroke / 2); return this
        },
      }
      const scene = { add: { graphics(at: { x: number; y: number }) {
        assert.deepEqual(at, { x: gate.x, y: gate.y }); return art
      } } } as unknown as Phaser.Scene
      assert.equal(prehistoricGate(scene, gate), art)
      assert.deepEqual({ depth, rotation, name }, { depth: 1, rotation: 0, name: 'prehistoric-gate' })
      state.cleared.push(...map.zones[index]!.required)
      assert.ok(canOccupy(gate, PLAYER_RADIUS, collision()), map.id)
      assert.equal(activeGates(map, state).size, 1 - index, map.id)
      total++
    }
  }
  assert.equal(total, 40)
  assert.equal(PREHISTORIC_TRIAD.geometry.gates.length, 0)
})
