import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { candyGateLayout } from '../src/content/candy/presentation.ts'
import { CANDY_VARIANTS } from '../src/content/candy/catalog.ts'
import { tileRectangle } from '../src/domain/map-geometry.ts'

test('las puertas de Dulces coinciden con el centro y la orientación de todas las colisiones',()=>{
  for(const map of CANDY_VARIANTS)for(const gate of map.geometry.gates){
    const r=tileRectangle(gate.tiles,map.geometry.tileSize)
    const p=candyGateLayout(r)
    assert.equal(p.x,r.x)
    assert.equal(p.y,r.y)
    assert.equal(p.length,Math.max(r.width,r.height))
    assert.equal(p.depth,Math.min(r.width,r.height))
    assert.equal(p.rotation,r.height>r.width?Math.PI/2:0)
    assert.ok(p.rail<=p.depth)
    assert.ok(Math.abs(p.span*p.count-p.length)<1e-8)
  }
})
