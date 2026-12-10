import { test } from 'node:test'
import assert from 'node:assert/strict'
import { prehistoricProfile, PREHISTORIC_BOSSES } from '../src/content/prehistoric/bestiary.ts'
import { prehistoricPatternContains, PrehistoricBossClock } from '../src/content/prehistoric/boss-rules.ts'

const origin = {x: 0,y: 0}
const hero = (x:number,y=0,extra?:{visible?:boolean;attackedRecently?:boolean}) => ({x,y,alive:true,visible:true,...extra})

test('prehistoric roster implements canonical overrides, including the élite as a charger',()=>{
  assert.equal(prehistoricProfile('swift').visual,'velociraptor')
  assert.equal(prehistoricProfile('shooter').projectileSpeed,395)
  assert.equal(prehistoricProfile('healer').visual,'pteranodon-hostigador')
  assert.equal(prehistoricProfile('caller').summon?.limit,2)
  assert.equal(prehistoricProfile('charger').charge?.range,205)
  const base = prehistoricProfile('charger')
  const elite = prehistoricProfile('charger','triceratops-elite')
  assert.equal(elite.visual,base.visual)
  assert.equal(elite.definition.life,base.definition.life*1.6)
  assert.equal(elite.definition.damage,base.definition.damage*1.1)
  assert.equal(Object.keys(PREHISTORIC_BOSSES).length,3)
})

test('boss has no tell while inactive; active warning fixes the target and observes both boundaries',()=>{
  const clock = new PrehistoricBossClock('dimetrodon-alfa')
  assert.deepEqual(clock.update(0,false,1,origin,[hero(80)]),{phase:1,stage:'rest'})
  const start = clock.update(500,true,1,origin,[hero(90,5)])
  assert.equal(start.stage,'warning')
  if(start.stage==='rest') throw new Error('Expected warning')
  assert.equal(start.pattern.id,'dimetrodon-bite')
  const lastWarning = clock.update(1899,true,1,origin,[hero(600,180)])
  assert.equal(lastWarning.stage,'warning')
  const active = clock.update(1900,true,1,origin,[hero(600,180)])
  assert.equal(active.stage,'active')
  if(active.stage==='rest') throw new Error('Expected active')
  assert.deepEqual(active.target,{x:90,y:5})
  assert.equal(clock.update(2250,true,1,origin,[hero(90,5)]).stage,'recovery')
  assert.equal(clock.update(2251,false,0,origin,[hero(90,5)]).stage,'rest')
})

test('no wall or free remote threat; nearby rotation overrides visible recent attackers',()=>{
  const clock = new PrehistoricBossClock('dimetrodon-alfa')
  assert.equal(clock.update(0,true,1,origin,[hero(550)]).stage,'rest')
  assert.equal(clock.update(1,true,1,origin,[hero(550,0,{visible:false,attackedRecently:true})]).stage,'rest')
  const far = clock.update(2,true,1,origin,[hero(550,0,{attackedRecently:true})])
  assert.equal(far.stage,'warning')
  if (far.stage==='rest') throw new Error('Expected remote warning')
  assert.equal(far.remote,true)
  const clock2 = new PrehistoricBossClock('dimetrodon-alfa')
  const close = clock2.update(2,true,1,origin,[hero(550,0,{attackedRecently:true}),hero(100)])
  if(close.stage==='rest') throw new Error('Expected close warning')
  assert.equal(close.remote,false)
})

test('Rex unlocks meteor exactly at 45%; lane is clipped rectangle and ring is a filled disk',()=>{
  const clock = new PrehistoricBossClock('rey-de-la-prehistoria')
  const cue = clock.update(0,true,.45,origin,[hero(280)])
  assert.equal(cue.phase,2)
  if (cue.stage==='rest') throw new Error('Expected meteor warning')
  assert.equal(cue.pattern.id,'rex-meteor')
  assert.equal(prehistoricPatternContains(cue.pattern,origin,{x:280,y:0},{x:280,y:100},true),true)
  assert.equal(prehistoricPatternContains(cue.pattern,origin,{x:280,y:0},{x:280,y:100},false),false)
  const ankylo = new PrehistoricBossClock('anquilosaurio-igneo')
  const ring = ankylo.update(0,true,1,origin,[hero(45)])
  if(ring.stage==='rest') throw new Error('Expected ring warning')
  assert.equal(ring.pattern.shape,'ring')
  assert.equal(prehistoricPatternContains(ring.pattern,origin,origin,origin,true),true)
  const dimetrodon = new PrehistoricBossClock('dimetrodon-alfa')
  const lane = dimetrodon.update(0,true,1,origin,[hero(90)])
  if(lane.stage==='rest') throw new Error('Expected lane warning')
  assert.equal(prehistoricPatternContains(lane.pattern,origin,{x:80,y:0},{x:60,y:40},true),true)
  assert.equal(prehistoricPatternContains(lane.pattern,origin,{x:80,y:0},{x:81,y:0},true),false)
})
