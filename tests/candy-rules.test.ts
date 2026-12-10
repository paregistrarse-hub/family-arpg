import test from 'node:test'
import assert from 'node:assert/strict'
import { CandyBossClock,candyHit,CANDY_BOSSES,CANDY_LEGENDARIES,CANDY_SET,candyProc,candyChallengePassed } from '../src/content/candy/rules.ts'
import { ITEMS } from '../src/content/items.ts'
const origin={x:0,y:0}
const hero={x:460,y:0,alive:true,visible:true,lastHitAt:0}
test('jefe inactivo y ataque lejano no reciente: sin aviso',()=>{
  const b=new CandyBossClock('nightmare-king')
  assert.equal(b.update(0,false,1,origin,[hero]).stage,'rest')
  assert.equal(b.update(3000,true,1,origin,[hero]).stage,'rest')
  assert.equal(b.update(3001,true,1,origin,[{...hero,lastHitAt:3000,visible:false}]).stage,'rest')
})
test('los tres jefes responden al atacante lejano; aviso fijo, esquiva y cobertura',()=>{
  for(const id of Object.keys(CANDY_BOSSES) as (keyof typeof CANDY_BOSSES)[]){
    const b=new CandyBossClock(id),t={...hero}
    const warn=b.update(0,true,1,origin,[t]);assert.equal(warn.stage,'warning');assert(warn.remote)
    t.y=150
    assert.deepEqual(b.update(1000,true,1,origin,[t]).target,{x:460,y:0})
    assert(!candyHit(warn,origin,hero,true))
    const hit=b.update(1550,true,1,origin,[t])
    assert(candyHit(hit,origin,hero,true))
    assert(!candyHit(hit,origin,t,true));assert(!candyHit(hit,origin,hero,false))
    assert.equal(b.update(1830,true,1,origin,[t]).stage,'recovery')
    assert.equal(b.update(3680,true,1,origin,[t]).stage,'rest')
  }
})
test('jefe prioriza héroe cercano, mantiene la rotación y desbloquea tercera técnica en fase 2',()=>{
  const b=new CandyBossClock('nightmare-king'),near={...hero,x:200}
  let c=b.update(0,true,1,origin,[hero,near]);assert(!c.remote);assert.equal(c.pattern?.id,'scepter-sweep')
  c=b.update(1550,true,1,origin,[near]);assert(candyHit(c,origin,near,true));assert(!candyHit(c,origin,{x:200,y:90},true))
  b.update(2050,true,1,origin,[near]);c=b.update(3700,true,.4,origin,[near]);assert.equal(c.phase,2);assert.equal(c.pattern?.id,'sugar-fracture')
  b.update(5250,true,.4,origin,[near]);b.update(5600,true,.4,origin,[near])
  c=b.update(7300,true,.4,origin,[near]);assert.equal(c.pattern?.id,'nightmare-bolts')
})
const event={time:0,target:'boss',kind:'basic' as const,firstEffectiveHit:true,visible:true,damage:100}
test('legendarios candidatos: cuatro clases, tipos correctos, conjunto 2/3/5',()=>{
  assert.equal(new Set(CANDY_LEGENDARIES.map(x=>x.role)).size,4)
  assert.equal(new Set(CANDY_LEGENDARIES.map(x=>x.icon)).size,4)
  for(const item of CANDY_LEGENDARIES)assert.equal(ITEMS[item.kind].role,item.role)
  assert.equal(new Set(CANDY_SET.pieces).size,5)
  assert.deepEqual(CANDY_SET.bonuses.map(x=>x.pieces),[2,3,5])
})
test('espada y grimorio funcionan contra jefe aislado sin multiplicar un cast',()=>{
  const s=candyProc('sugarblade',{readyAt:0},event);assert.equal(s.bonusFactor,.25)
  assert.equal(candyProc('sugarblade',s.state,{...event,time:1799}).bonusFactor,0)
  assert.equal(candyProc('sugarblade',{readyAt:0},{...event,firstEffectiveHit:false}).bonusFactor,0)
  const g=candyProc('abyssal-cocoa-grimoire',{readyAt:0},{...event,kind:'special'})
  assert.equal(g.bonusFactor,.15);assert.equal(g.extraTargets,2)
  assert.equal(candyProc('abyssal-cocoa-grimoire',g.state,{...event,kind:'special',time:500}).bonusFactor,0)
})
test('arco requiere tres impactos efectivos en el mismo objetivo; cambiar objetivo reinicia',()=>{
  let s=candyProc('royal-licorice-bow',{readyAt:0},event)
  assert.equal(s.bonusFactor,0)
  s=candyProc('royal-licorice-bow',s.state,{...event,time:300,target:'other'});assert.equal(s.bonusFactor,0)
  s=candyProc('royal-licorice-bow',s.state,{...event,time:600,target:'other'});assert.equal(s.bonusFactor,0)
  s=candyProc('royal-licorice-bow',s.state,{...event,time:900,target:'other'});assert.equal(s.bonusFactor,.35)
  assert.equal(candyProc('royal-licorice-bow',s.state,{...event,time:1200,target:'other'}).bonusFactor,0)
})
test('cetro premia coordinación básico-invocación sin crear criaturas',()=>{
  const s=candyProc('nightmare-scepter',{readyAt:0},event);assert.equal(s.bonusFactor,0)
  const hit=candyProc('nightmare-scepter',s.state,{...event,time:500,kind:'companion'});assert.equal(hit.bonusFactor,.25)
  assert.equal(candyProc('nightmare-scepter',hit.state,{...event,time:600,kind:'companion'}).bonusFactor,0)
  assert.equal(candyProc('nightmare-scepter',s.state,{...event,time:1801,kind:'companion'}).bonusFactor,0)
})
test('maestrías exigen victoria y métricas explícitas; dominio no acepta patrones omitidos',()=>{
  const a={mapId:'dulces-fase-3-heroic',won:true,stats:[{downs:0}],chests:[],trapHits:0}
  assert(candyChallengePassed('dulces-sin-quemaduras',a,[]))
  assert(!candyChallengePassed('dulces-sin-quemaduras',{...a,trapHits:undefined},[]))
  const b={...a,mapId:'dulces-fase-4-heroic',stats:[{downs:0},{downs:0}],chests:['c1','c2']}
  assert(candyChallengePassed('dulces-equipo',b,['c1','c2']))
  assert(!candyChallengePassed('dulces-equipo',{...b,stats:[{downs:0}]},['c1','c2']))
  const c={...a,mapId:'dulces-fase-5-heroic',bossHits:0,bossPatterns:['scepter-sweep','sugar-fracture','nightmare-bolts']}
  assert(candyChallengePassed('dulces-dominio',c,[]))
  assert(!candyChallengePassed('dulces-dominio',{...c,bossPatterns:c.bossPatterns.slice(0,2)},[]))
  assert(!candyChallengePassed('dulces-dominio',{...c,bossHits:undefined},[]))
  assert(!candyChallengePassed('dulces-dominio',{...c,stats:[{downs:1}]},[]))
})
test('el gólem caramelizado usa la técnica normal que alcance y conserva su anillo cuerpo a cuerpo',()=>{
  const b=new CandyBossClock('chocolate-golem-caramel'), medium={...hero,x:173,lastHitAt:undefined}
  let c=b.update(0,true,1,origin,[medium])
  assert.equal(c.pattern?.id,'crystal-impact')
  assert.equal(c.remote,false)
  b.update(1450,true,1,origin,[medium]);b.update(1730,true,1,origin,[medium])
  c=b.update(3480,true,1,origin,[{...medium,x:80}])
  assert.equal(c.pattern?.id,'caramel-break')
})
test('la recuperación solo alarga la pausa y conserva tiempos de aviso e impacto',()=>{
  const b=new CandyBossClock('chocolate-golem-molten',1.45),close={...hero,x:205}
  const cue=b.update(0,true,1,origin,[close])
  assert.equal(cue.pattern?.warningMs,1400)
  assert.equal(cue.pattern?.activeMs,280)
  assert.equal(b.update(1400,true,1,origin,[close]).stage,'active')
  assert.equal(b.update(1680,true,1,origin,[close]).stage,'recovery')
  assert.equal(b.update(3999,true,1,origin,[close]).stage,'recovery')
  assert.equal(b.update(4000,true,1,origin,[close]).stage,'warning')
})
