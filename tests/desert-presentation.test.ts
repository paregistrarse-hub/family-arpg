import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { desertGatePanels } from '../src/content/desert/presentation.ts'
import { DESERT_VARIANTS } from '../src/content/desert/rules.ts'
import { tileRectangle } from '../src/domain/map-geometry.ts'
import { Navigation } from '../src/game/navigation.ts'

test('los paneles de todas las puertas del Desierto caben en la colisión, centrados y sin deformación', () => {
  for (const map of DESERT_VARIANTS) for (const gate of map.geometry.gates) {
    const r = tileRectangle(gate.tiles, map.geometry.tileSize)
    const panels = desertGatePanels(r)
    assert.ok(panels.length > 1)
    const vertical = r.height >= r.width
    assert.ok(Math.abs(panels.reduce((sum, p) => sum + p.x, 0)) < 1e-8)
    assert.ok(Math.abs(panels.reduce((sum, p) => sum + p.y, 0)) < 1e-8)
    for (const p of panels) {
      const h = p.width * 100 / 82
      assert.equal(p.rotation, vertical ? Math.PI / 2 : 0)
      assert.ok(Math.abs(p.x) + (vertical ? h : p.width) / 2 <= r.width / 2)
      assert.ok(Math.abs(p.y) + (vertical ? p.width : h) / 2 <= r.height / 2)
    }
  }
})
test('la navegación de un jefe no reutiliza la malla de radio pequeño', () => {
  const map = { width: 360, height: 180, cellSize: 30, revision: 0,
    obstacles: [{ x: 180, y: 30, width: 30, height: 60 },
      { x: 180, y: 150, width: 30, height: 60 }] }
  const a = new Navigation(map, 12), b = new Navigation(map, 43)
  a.update([{ x: 285, y: 75 }]); b.update([{ x: 285, y: 75 }])
  assert.ok(a.waypoint({ x: 75, y: 75 }))
  assert.equal(b.waypoint({ x: 75, y: 75 }), undefined)
  map.obstacles = []; map.revision++
  b.update([{ x: 285, y: 75 }])
  assert.ok(b.waypoint({ x: 75, y: 75 }))
})
