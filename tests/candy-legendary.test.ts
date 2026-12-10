import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { CandyLegendaryCombat, candyPulseTargets, type CandyCast } from '../src/domain/candy-legendary.ts'

test('La Espada aplica prima una vez por lanzamiento efectivo y por héroe', () => {
  const skill = new CandyLegendaryCombat<object,object>()
  const hero = {}, teammate = {}, enemy = {}
  const cast: CandyCast = {}
  const step = (owner: object, event: CandyCast, time: number, damage = 30, visible = true) =>
    skill.impact(owner,event,enemy,'sugarblade','basic',time,damage,visible)
  assert.equal(step(hero,cast,0,0),undefined)
  assert.equal(step(hero,cast,0,30,false),undefined)
  assert.equal(step(hero,cast,0)?.bonusFactor,.25)
  assert.equal(step(hero,cast,1800),undefined)
  assert.equal(step(hero,{},1799)?.bonusFactor,0)
  assert.equal(step(teammate,{},1799)?.bonusFactor,.25)
  assert.equal(step(hero,{},1800)?.bonusFactor,.25)
})

test('El Arco acumula tres lanzamientos, no sus proyectiles ni el mismo arquetipo', () => {
  const skill = new CandyLegendaryCombat<object,object>()
  const hero = {}, target = {}, sameType = {}
  const cast: CandyCast = {}
  const step = (enemy:object, event:CandyCast, time:number) => skill.impact(hero,event,enemy,'royal-licorice-bow','basic',time,30,true)
  assert.equal(step(target,cast,50)?.state.count,1)
  assert.equal(step(target,cast,100),undefined)
  assert.equal(step(target,{},400)?.state.count,2)
  assert.equal(step(sameType,{},800)?.state.count,1)
  assert.equal(step(target,{},1200)?.state.count,1)
  assert.equal(step(target,{},1500)?.state.count,2)
  assert.equal(step(target,{},2000)?.bonusFactor,.35)
})

test('El Grimorio se activa en el especial y el pulso solo alcanza a dos objetivos únicos y visibles', () => {
  const skill = new CandyLegendaryCombat<object,object>()
  const hero = {}, primary = {position:{x:0,y:0},alive:true,canBeTargeted:true}
  assert.equal(skill.impact(hero,{},primary,'abyssal-cocoa-grimoire','basic',0,30,true)?.bonusFactor,0)
  const cast: CandyCast = {}
  const result = skill.impact(hero,cast,primary,'abyssal-cocoa-grimoire','special',0,30,true)!
  assert.deepEqual([result.bonusFactor,result.extraTargets,result.extraFactor],[.15,2,.15])
  assert.equal(skill.impact(hero,cast,{},'abyssal-cocoa-grimoire','special',20,30,true),undefined)
  const actor = (x:number,y:number,alive=true,canBeTargeted=true) => ({position:{x,y},alive,canBeTargeted})
  const near=actor(12,0), next=actor(18,0), farther=actor(66,0), hidden=actor(2,2)
  assert.deepEqual(candyPulseTargets(primary,[primary,near,near,hidden,actor(4,0,false),actor(3,0,true,false),farther,next,actor(72,0)],
    70,result.extraTargets,(_,p)=>p!==hidden.position),[near,next])
})

test('El Cetro prepara un único golpe de criatura del mismo dueño, incluso con invocaciones que ya atacaron', () => {
  const skill = new CandyLegendaryCombat<object,object>()
  const hero = {}, teammate = {}, enemy = {}
  const summonCast: CandyCast = {}
  const step = (owner:object,event:CandyCast,kind:'basic'|'special'|'companion',time:number) =>
    skill.impact(owner,event,enemy,'nightmare-scepter',kind,time,30,true)
  assert.equal(step(hero,summonCast,'companion',0)?.bonusFactor,0)
  assert.equal(step(hero,{},'basic',300)?.state.expires,2100)
  assert.equal(step(hero,{},'special',500)?.bonusFactor,0)
  assert.equal(step(teammate,{},'companion',501)?.bonusFactor,0)
  assert.equal(step(hero,summonCast,'companion',560)?.bonusFactor,.25)
  assert.equal(step(hero,summonCast,'companion',561)?.bonusFactor,0)
  assert.equal(step(hero,{},'basic',2559)?.state.expires,undefined)
  assert.equal(step(hero,{},'basic',2560)?.state.expires,4360)
  assert.equal(step(hero,summonCast,'companion',4361)?.bonusFactor,0)
})
