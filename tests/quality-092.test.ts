import test from 'node:test'
import assert from 'node:assert/strict'
import { parseArena, compareArena } from '../scripts/compare-092.mjs'
import { checkInventory } from '../scripts/check-092.mjs'
const metrics={fps:60,frameP50:16.7,frameP95:16.8,frameP99:33.3,updateP95:2,renderP95:2,readyMs:500,heapActiveMiB:12,heapAfterDestroyMiB:8,rgbaMiB:20}
function log(patch={},headerPatch={}) {
  return [JSON.stringify({chromium:'159',renderer:'canvas',cases:[12,60],modes:['final'],warmupMs:3000,sampleMs:15000,...headerPatch}),
    ...[15,63].map(actors=>JSON.stringify({mode:'final',actors,hardware:'Canvas',frames:900,activity:100,peaks:{projectiles:5,areas:1,companions:2},...metrics,...patch}))].join('\n')
}
test('comparación de arena usa tres muestras y mediana',()=>{
  const base=[log(),log(),log({frameP95:33.3})].map(parseArena)
  const candidate=[log(),log({fps:59}),log()].map(parseArena)
  const r=compareArena(base,candidate)
  assert.equal(r.status,'within-thresholds')
  assert.equal(r.results[0].before.frameP95,16.8)
  assert.equal(r.results.length,2)
})
test('alerta regresión sostenida en FPS y p95',()=>{
  const base=Array.from({length:3},()=>parseArena(log()))
  const candidate=Array.from({length:3},()=>parseArena(log({fps:45,frameP95:25})))
  assert.equal(compareArena(base,candidate).status,'review-required')
  assert.equal(compareArena(base,candidate).results[0].flags.length,2)
})
test('rechaza muestras ausentes, workload distinto y valores inválidos',()=>{
  assert.throws(()=>parseArena(log().split('\n').slice(0,2).join('\n')))
  assert.throws(()=>parseArena(log({}, {renderer:'webgl'})))
  assert.throws(()=>parseArena(log({frameP95:null})))
  assert.throws(()=>compareArena([parseArena(log())],[]))
})
test('rechaza comparar navegadores o hardware distintos',()=>{
  const base=Array.from({length:3},()=>parseArena(log()))
  assert.throws(()=>compareArena(base,Array.from({length:3},()=>parseArena(log({}, {chromium:'160'})))))
  assert.throws(()=>compareArena(base,Array.from({length:3},()=>parseArena(log({hardware:'other'})))))
})
const identities={soldado:'gominola',tirador:'mago-donut',chaman:'chaman-piruleta',tanque:'unicornio-malvado',minijefe:'golem-chocolate',jefe:'rey-pesadillas-dulces'}
const roles=Object.keys(identities) as (keyof typeof identities)[]
const phases=Array.from({length:5},(_,i)=>'dulces-fase-'+(i+1))
const entry=(kind,path,extra={})=>({kind,path,bytes:100,sha256:'a'.repeat(64),credit:'Autor',license:'Original',...extra})
const image=(kind,path,extra={})=>entry(kind,path,{width:128,height:128,...extra})
const inventory=()=>({version:1,world:'dulces',phases,enemies:roles.map(role=>({id:identities[role],role})),
  files:[...roles.map(role=>image('sprite',identities[role]+'.png',{enemy:identities[role]})),...phases.map(phase=>entry('map',phase+'.json',{phase})),
    image('terrain','terrain.png'),image('props','props.png'),image('vfx','vfx.png'),image('icon','icon.png'),entry('music','music.ogg'),entry('sfx','sfx.ogg')]})
test('inventario completo: roles, fases y categorías',()=>assert.equal(checkInventory(inventory()).length,17))
test('inventario rechaza arte ausente, fase ausente y roles duplicados',()=>{
  const m=inventory();m.files=m.files.filter(f=>f.enemy!=='unicornio-malvado');assert.throws(()=>checkInventory(m))
  const n=inventory();n.files=n.files.filter(f=>f.phase!=='dulces-fase-5');assert.throws(()=>checkInventory(n))
  const o=inventory();o.enemies[0].role='jefe';assert.throws(()=>checkInventory(o))
})
test('inventario rechaza traversal, hash, dimensión, licencia y duplicados',()=>{
  for(const change of [{path:'../secret.png'},{sha256:'x'},{width:4096},{license:''},{path:'mago-donut.png'}]){
    const m=inventory();Object.assign(m.files[0],change);assert.throws(()=>checkInventory(m))
  }
})

test('B02 rechaza identidades retiradas y roles intercambiados',()=>{
  const m=inventory();m.enemies[1].id='mago-regaliz' as any;assert.throws(()=>checkInventory(m))
  const n=inventory();n.enemies[2].id='bruja-chocolate' as any;assert.throws(()=>checkInventory(n))
  const o=inventory();[o.enemies[1].id,o.enemies[2].id]=[o.enemies[2].id,o.enemies[1].id];assert.throws(()=>checkInventory(o))
})
