import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PREHISTORIC_PHASES, PREHISTORIC_VARIANTS, PREHISTORIC_TRIAD, PREHISTORIC_STARS, prehistoricUnlocked, withPrehistoricNests } from '../src/content/prehistoric/catalog.ts'
import { campaignIdentity } from '../src/content/worlds.ts'
import { CANDY_PHASES } from '../src/content/candy/catalog.ts'
import { FOREST_PHASES } from '../src/content/forest-campaign.ts'
import { WATER_PHASES } from '../src/content/water/catalog.ts'
import { DESERT_PHASES } from '../src/content/desert/catalog.ts'
import { activeGates, dungeonWalls, startDungeon } from '../src/domain/dungeon.ts'
import { campaignUnlocked, challengeCharacter, challengeDungeon, dungeonRouteUnlocked } from '../src/domain/campaign.ts'
import { dungeonCollision, walkableTile } from '../src/domain/map-geometry.ts'
import { canOccupy, PLAYER_RADIUS } from '../src/game/arena.ts'
import { legacySave, parseSave, recordDungeon } from '../src/persistence/schema.ts'
import type { Character, PlayerProfile } from '../src/domain/roster.ts'

const ids = (list: readonly {id:string}[]) => list.map(p=>p.id)
const hero: Character = {
  id:'hero-a', name:'Héroe', species:'tiger', role:'warrior', color:'#c4a4fd',
  progression:{level:32,xp:0,points:62}, attributes:{}, skills:{}, equipment:{},
}
const profile:PlayerProfile={
  id:'profile-a',name:'Equipo',characters:[hero],forestVictories:ids(FOREST_PHASES),waterVictories:ids(WATER_PHASES),
  desertVictories:ids(DESERT_PHASES),candyVictories:ids(CANDY_PHASES),
}

test('Prehistoria registra veinte rutas ordenadas y la Tríada no concede avance de campaña',()=>{
  assert.equal(PREHISTORIC_VARIANTS.length,20)
  assert.equal(new Set(ids(PREHISTORIC_VARIANTS)).size,20)
  const won:string[]=[]
  for(const tier of ['adventurer','veteran','heroic','legendary']) {
    const next=PREHISTORIC_VARIANTS.filter(map=>campaignIdentity(map.id)?.difficulty===tier)
    assert.equal(next.length,5)
    for(const map of next) {
      assert.equal(prehistoricUnlocked(map.id,won,true),true)
      assert.equal(prehistoricUnlocked(map.id,won,false),false)
      won.push(map.id)
    }
  }
  assert.equal(campaignIdentity(PREHISTORIC_TRIAD.id),undefined)
  const cleared={...profile,prehistoriaVictories:ids(PREHISTORIC_PHASES)}
  assert.equal(dungeonRouteUnlocked([cleared],[hero.id],{mapId:PREHISTORIC_TRIAD.id}),false)
  assert.equal(dungeonRouteUnlocked([cleared],[hero.id],{mapId:PREHISTORIC_TRIAD.id,star:'prehistoria-dominio'}),true)
  const visitor={...profile,id:'profile-b',characters:[{...hero,id:'hero-b'}],candyVictories:[]}
  assert.equal(campaignUnlocked([profile,visitor],[hero.id,'hero-b'],PREHISTORIC_PHASES[0].id),false)
  assert.equal(campaignUnlocked([profile],[hero.id],PREHISTORIC_PHASES[0].id),true)
})

test('cinco mapas: cámaras conectadas, posiciones válidas y puertas en cada corte',()=>{
  for(const map of PREHISTORIC_VARIANTS.filter(map=>campaignIdentity(map.id)?.difficulty==='adventurer')) {
    const save=startDungeon(map,3,'geometry')
    const open=dungeonCollision(map.geometry,dungeonWalls(map))
    for(const p of [...map.zones.map(z=>z.checkpoint),...map.chests.map(chest=>chest.position),...map.encounters.map(pack=>pack.position)])
      assert.ok(canOccupy(p,PLAYER_RADIUS,open),`${map.id} ${JSON.stringify(p)}`)
    assert.equal(activeGates(map,save).size,2)
    const size=map.geometry.tileSize
    const visit=(blocked:ReadonlySet<string>)=>{
      const toTile=(p:{x:number,y:number})=>[Math.floor(p.x/size),Math.floor(p.y/size)]
      const key=(x:number,y:number)=>x+':'+y
      const start=toTile(map.zones[0]!.checkpoint) as [number,number]
      const todo=[start],seen=new Set<string>()
      for(let i=0;i<todo.length;i++){
        const [x,y]=todo[i]!, k=key(x,y)
        if(seen.has(k)||blocked.has(k)||!walkableTile(map.geometry,x,y))continue
        seen.add(k);todo.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])
      }
      return map.zones.map(z=>seen.has(key(...toTile(z.checkpoint) as [number,number])))
    }
    const blocked=new Set<string>()
    for(const {tiles:[x,y,w,h]} of map.geometry.gates) for(let j=0;j<h;j++) for(let i=0;i<w;i++)blocked.add((x+i)+':'+(y+j))
    assert.deepEqual(visit(blocked),[true,false,false],map.id)
    assert.deepEqual(visit(new Set()),[true,true,true],map.id)
  }
})

test('snapshot v14 se migra; un triunfo Prehistoria persiste y no se acepta como v14',()=>{
  const base={...legacySave(),profiles:[profile]}
  const old=parseSave({...base,version:14})
  assert.ok(old)
  assert.deepEqual(old.profiles[0]!.candyVictories,ids(CANDY_PHASES))
  const map=PREHISTORIC_VARIANTS[0]!
  const state=startDungeon(map,1,'roundtrip')
  state.cleared.push(...map.zones.flatMap(zone=>zone.required))
  state.checkpoint=2
  const won=recordDungeon(old,map,[hero.id],state)
  assert.deepEqual(won.profiles[0]!.prehistoriaVictories,[map.id])
  assert.deepEqual(parseSave(won)?.dungeons?.[0]?.dungeon.cleared,state.cleared)
  assert.equal(parseSave({...won,version:14}),undefined)
  const challenge=challengeCharacter({...hero,prehistoriaMastery:true},PREHISTORIC_STARS[0].id)
  assert.equal(challenge.progression.level,40)
  assert.equal(challenge.progression.points,0)
  assert.equal(challenge.prehistoriaMastery,undefined)
  const swamp=PREHISTORIC_VARIANTS.find(map=>map.id==='prehistoria-fase-2-heroic')!
  assert.equal(withPrehistoricNests(swamp).encounters.filter(p=>p.id.includes('-wave-')).length,6)
  assert.equal(challengeDungeon(swamp,'prehistoria-cooperacion').victoryXp,0)
})

test('Prehistoria escala vida y daño en las cuatro dificultades sin cambiar el trazado', () => {
  const tiers = ['adventurer','veteran','heroic','legendary'] as const
  for (const phase of PREHISTORIC_PHASES) {
    const variants = tiers.map(tier => PREHISTORIC_VARIANTS.find(map =>
      map.id === (tier === 'adventurer' ? phase.id : phase.id + '-' + tier))!)
    for (let i = 1; i < variants.length; i++) {
      const current = variants[i]!, previous = variants[i - 1]!
      assert.deepEqual(current.geometry, previous.geometry)
      assert.deepEqual(current.encounters, previous.encounters)
      assert.deepEqual(current.prehistoricHazards, previous.prehistoricHazards)
      for (const [j, zone] of current.zones.entries()) {
        assert.ok(zone.life > previous.zones[j]!.life, current.id)
        assert.ok(zone.damage > previous.zones[j]!.damage, current.id)
      }
    }
  }
})
