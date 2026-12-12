import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { candyGateLayout } from '../src/content/candy/presentation.ts'
import { CANDY_VARIANTS } from '../src/content/candy/catalog.ts'
import { tileRectangle } from '../src/domain/map-geometry.ts'
import { Navigation } from '../src/game/navigation.ts'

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

test('el Rey no usa rutas demasiado estrechas para su cuerpo ampliado', () => {
  const map={width:360,height:240,cellSize:30,revision:0,obstacles:[
    {x:180,y:30,width:30,height:60},{x:180,y:210,width:30,height:120}]}
  const small=new Navigation(map,12),king=new Navigation(map,60)
  const from={x:75,y:105},to={x:285,y:105}
  small.update([to]);king.update([to])
  assert.ok(small.waypoint(from))
  assert.equal(king.waypoint(from),undefined)
  map.obstacles=[];map.revision++
  king.update([to]);assert.ok(king.waypoint(from))
})
