import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { waterGatePanels } from '../src/content/water/presentation.ts'
import { WATER_VARIANTS } from '../src/content/water/rules.ts'
import { tileRectangle } from '../src/domain/map-geometry.ts'
import { WaterBossClock } from '../src/content/water/rules.ts'
import { Navigation } from '../src/game/navigation.ts'
import { waterRepairFrames } from '../src/graphics/water-enemy-quality.ts'

test('el Capitán carga desde lejos y reserva el barrido para alcance cercano',()=>{
  const clock=new WaterBossClock('crab-captain')
  const origin={x:100,y:100}
  let target={x:350,y:100}
  let cue=clock.update(0,1,()=>target,undefined,origin)
  assert.equal(cue.pattern?.id,'shell-charge')
  assert.equal(clock.update(1100,1,()=>target,undefined,origin).stage,'active')
  assert.equal(clock.update(1520,1,()=>target,undefined,origin).stage,'recovery')
  target={x:170,y:100}
  cue=clock.update(2420,1,()=>target,undefined,origin)
  assert.equal(cue.pattern?.id,'claw-sweep')
})
test('el Kraken no toma rutas estrechas y vuelve a navegar al abrir un paso',()=>{
  const map={width:360,height:240,cellSize:30,revision:0,obstacles:[
    {x:180,y:30,width:30,height:60},{x:180,y:210,width:30,height:120}]}
  const small=new Navigation(map,12),king=new Navigation(map,62)
  const from={x:75,y:105},to={x:285,y:105}
  small.update([to]);king.update([to])
  assert.ok(small.waypoint(from));assert.equal(king.waypoint(from),undefined)
  map.obstacles=[];map.revision++
  king.update([to]);assert.ok(king.waypoint(from))
})
test('la reparación conserva los índices de las hojas y no altera el Kraken',()=>{
  for(const id of ['axolotl','archerfish','jelly-shaman','crab','jellyling','crab-captain','shark']){
    const frames=waterRepairFrames(id)
    assert.ok(frames.length>0&&frames.includes(19))
    assert.equal(new Set(frames).size,frames.length)
    assert.ok(frames.every(n=>n>=0&&n<24))
  }
  assert.deepEqual(waterRepairFrames('kraken'),[])
})

test('las 40 puertas de Agua conservan proporción, centro y huella física',()=>{
  let total=0
  for(const map of WATER_VARIANTS)for(const gate of map.geometry.gates){
    const r=tileRectangle(gate.tiles,map.geometry.tileSize)
    const panels=waterGatePanels(r)
    const vertical=r.height>=r.width
    for(const panel of panels){
      assert.ok(Math.abs(panel.width/panel.height-92/91)<1e-8)
      assert.ok(Math.abs(panel.x)+(vertical?panel.height:panel.width)/2<=r.width/2)
      assert.ok(Math.abs(panel.y)+(vertical?panel.width:panel.height)/2<=r.height/2)
      assert.equal(panel.rotation,vertical?Math.PI/2:0)
    }
    assert.ok(Math.abs(panels.reduce((sum,p)=>sum+p.x,0))<1e-8)
    assert.ok(Math.abs(panels.reduce((sum,p)=>sum+p.y,0))<1e-8)
    total++
  }
  assert.equal(total,40)
})
