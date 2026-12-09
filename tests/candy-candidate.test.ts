import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dungeonCollision, mapWalls, walkableTile, inTiles } from '../src/domain/map-geometry.ts'
import { dungeonParty, encounterSpawn, packArchetypes, startDungeon, activeGates, dungeonWon, dungeonXp } from '../src/domain/dungeon.ts'
import { canOccupy, clearPath, PLAYER_RADIUS, ENEMY_RADIUS } from '../src/game/arena.ts'
import { grantXp, xpToNext } from '../src/domain/progression.ts'
import { dungeonMap } from '../src/content/maps/index.ts'
const proposal=JSON.parse(readFileSync(new URL('../art-reference/candy-092/maps-candidate.json',import.meta.url),'utf8'))
const cell=(p:any)=>[Math.floor(p.x/180),Math.floor(p.y/180)]
function flood(g:any,start:number[],closed:any[]=[]){
  const key=(x:number,y:number)=>x+','+y
  const queue=[start],seen=new Set([key(start[0]!,start[1]!)])
  for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i]!
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const a=x!+dx!,b=y!+dy!,k=key(a,b)
      if(!seen.has(k)&&walkableTile(g,a,b)&&!closed.some(r=>inTiles(a,b,r))){seen.add(k);queue.push([a,b])}
    }
  }
  return seen
}
for(const map of proposal.phases){
  test(map.id+' candidato: topología, puntos, puertas, cofres y spawns cooperativos',()=>{
    const g=map.geometry, collision=dungeonCollision(g,mapWalls(g)), key=(p:any)=>cell(p).join(',')
    assert.equal(map.zones.length,3);assert.equal(map.chests.length,2)
    assert.equal(new Set(map.encounters.map((e:any)=>e.id)).size,map.encounters.length)
    const all=flood(g,cell(map.zones[0].checkpoint))
    for(const zone of map.zones){
      assert(all.has(key(zone.checkpoint)))
      assert(zone.required.every((id:string)=>map.encounters.some((e:any)=>e.id===id&&e.zone===zone.id)))
      for(const player of dungeonParty(zone.checkpoint,3))assert(canOccupy(player,PLAYER_RADIUS,collision))
    }
    for(const e of map.encounters){
      assert(all.has(key(e.position)));assert(canOccupy(e.position,ENEMY_RADIUS,collision))
      // For the geometry check only, count a candidate boss as a large tank plus its escorts.
      const pack=e.bossCandidate?{...e,boss:{name:'Candidato',appearance:'guardian',archetype:'tank',life:1}}:e
      const spawns=encounterSpawn(pack,3,collision)
      assert.equal(spawns.length,packArchetypes(pack,3).length)
      assert.equal(new Set(spawns.map(p=>p.x+','+p.y)).size,spawns.length,e.id+' spawn overlap')
      assert(spawns.every(p=>canOccupy(p,ENEMY_RADIUS,collision)))
    }
    for(const c of map.chests){assert(all.has(key(c.position)));assert(canOccupy(c.position,PLAYER_RADIUS,collision))}
    for(const p of map.paths){
      for(const point of p)assert(all.has(key(point)))
      for(let i=1;i<p.length;i++)assert(clearPath(p[i-1],p[i],PLAYER_RADIUS,collision),'path crosses obstacle')
    }
    for(let i=0;i<2;i++){
      const reach=flood(g,cell(map.zones[0].checkpoint),g.gates.slice(i).map((gate:any)=>gate.tiles))
      assert(!reach.has(key(map.zones[i+1].checkpoint)))
      for(const e of map.encounters.filter((p:any)=>p.zone===map.zones[i].id))assert(reach.has(key(e.position)))
      for(const c of map.chests.filter((p:any)=>p.zone===map.zones[i].id))assert(reach.has(key(c.position)))
    }
    for(const h of map.hazards){
      assert(h.warningMs+h.activeMs<h.periodMs);assert(canOccupy(h.position,h.radius,collision))
      assert(map.zones.every((z:any)=>Math.hypot(z.checkpoint.x-h.position.x,z.checkpoint.y-h.position.y)>h.radius+PLAYER_RADIUS))
    }
    assert.equal(dungeonMap(map.id),undefined,'no registrar contenido provisional')
  })
}
test('candidato: XP obligatoria exacta con las reglas reales, sin cofres ni fauna',()=>{
  let progress={level:24,xp:0,points:46},total=0
  for(const map of proposal.phases){
    const state=startDungeon(map,3,'quality-candidate')
    assert.equal(dungeonXp(map,state),0)
    assert.equal(activeGates(map,state).size,2)
    for(const z of map.zones)state.cleared.push(...z.required)
    assert(dungeonWon(map,state));assert.equal(activeGates(map,state).size,0)
    const xp=dungeonXp(map,state)
    assert.equal(xp,map.victoryXp+map.zones.reduce((sum:number,z:any)=>sum+z.xp,0))
    total+=xp;progress=grantXp(progress,xp)
  }
  assert.equal(total,Array.from({length:8},(_,i)=>xpToNext(24+i)).reduce((a,b)=>a+b,0))
  assert.equal(total,64300);assert.equal(progress.level,32);assert.equal(progress.xp,0)
})
test('candidato conserva seis identidades y dos encuentros de minijefe',()=>{
  assert.equal(proposal.phases.length,5)
  assert.equal(new Set(proposal.phases.map((p:any)=>p.id)).size,5)
  assert.deepEqual(proposal.enemyRoles,{basic:'gominola',shooter:'mago-donut',healer:'chaman-piruleta',caller:'chaman-piruleta',tank:'unicornio-malvado',charger:'unicornio-malvado'})
  assert.equal(proposal.bosses.filter((b:any)=>b.role==='minijefe').length,2)
  assert.equal(proposal.bosses.filter((b:any)=>b.role==='jefe').length,1)
  assert.equal(proposal.bosses.find((b:any)=>b.role==='jefe').identity,'Rey de las pesadillas dulces')
  for(const boss of proposal.bosses){
    const map=proposal.phases[boss.phase-1]
    const encounter=map.encounters.find((e:any)=>e.bossCandidate===boss.id)
    assert(encounter);assert.equal(encounter.zone,'zona-3')
    assert.equal(encounter.requires.length,2)
    assert(encounter.requires.every((id:string)=>map.encounters.some((e:any)=>e.id===id&&e.zone===encounter.zone)))
  }
})
