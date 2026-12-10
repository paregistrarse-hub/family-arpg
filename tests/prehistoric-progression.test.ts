import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PREHISTORIC_PHASES, PREHISTORIC_STARS } from '../src/content/prehistoric/catalog.ts'
import { FOREST_DIFFICULTIES, FOREST_PHASES } from '../src/content/forest-campaign.ts'
import { WATER_PHASES } from '../src/content/water/catalog.ts'
import { DESERT_PHASES } from '../src/content/desert/catalog.ts'
import { CANDY_PHASES } from '../src/content/candy/catalog.ts'
import { dungeonMap } from '../src/content/maps/index.ts'
import { campaignMapId } from '../src/content/worlds.ts'
import { campaignUnlocked, challengeDungeon } from '../src/domain/campaign.ts'
import { dungeonParty, dungeonXp, packArchetypes, retryDungeon, startDungeon } from '../src/domain/dungeon.ts'
import { activeSkill, selectSkill, xpToNext } from '../src/domain/progression.ts'
import { goldOf } from '../src/domain/village.ts'
import { addCharacter, type Character, type PlayerProfile } from '../src/domain/roster.ts'
import { collectDungeonLoot, findDungeonCheckpoint, legacySave, parseImport, parseSave, recordDungeon, recordMastery } from '../src/persistence/schema.ts'

const ids = (xs: readonly {id:string}[])=>xs.map(x=>x.id)
function hero(id: string, role:Character['role'] = 'warrior'):Character {
  return {id,name:id,role,species:'panda',color:'#c4a4fd',skills:{},attributes:{},equipment:{},
    progression:{level:32,xp:0,points:62}}
}
function profile(id:string, ...characters:Character[]):PlayerProfile {
  return {id,name:id,characters,forestVictories:ids(FOREST_PHASES),waterVictories:ids(WATER_PHASES),
    desertVictories:ids(DESERT_PHASES),candyVictories:ids(CANDY_PHASES)}
}
const clone = <T>(x:T):T => JSON.parse(JSON.stringify(x))

test('las cinco fases de Aventurero llevan del 32 al 40 con 112200 XP obligatorias, sin cofres ni repetición',()=>{
  let reference=0
  for(let level=32;level<40;level++) reference+=xpToNext(level)
  assert.equal(reference,112200)
  const members=[hero('warrior'),hero('archer','archer'),hero('mage','mage')]
  const group=ids(members)
  const observer=hero('observer','summoner')
  let data=parseSave({...legacySave(),version:14,profiles:[profile('first',...members.slice(0,2)),profile('second',members[2]!,observer)]})!
  assert.ok(data)
  let total=0
  const exitLevels=[]
  for(const phase of PREHISTORIC_PHASES){
    const map=dungeonMap(phase.id)!
    assert.ok(campaignUnlocked(data.profiles,group,map.id))
    const now=startDungeon(map,group.length,phase.id+'-run')
    assert.deepEqual(now.chests,[])
    for(const [index,zone] of map.zones.entries()){
      now.checkpoint=index
      now.players=dungeonParty(zone.checkpoint,group.length)
      now.cleared.push(...zone.required)
      const delta=dungeonXp(map,now)-totalForCheckpoint(data,map.id,group)
      assert.equal(delta,zone.xp+(index===map.zones.length-1?map.victoryXp:0))
      total+=delta
      data=parseSave(clone(recordDungeon(data,map,group,now)))!
      assert.ok(data)
    }
    const participants=data.profiles.flatMap(p=>p.characters).filter(c=>group.includes(c.id))
    assert.ok(participants.every(c=>c.progression.level===participants[0]!.progression.level))
    exitLevels.push(participants[0]!.progression.level)
    assert.ok(data.profiles.every(p=>p.prehistoriaVictories?.includes(phase.id)))
  }
  assert.equal(total,reference)
  assert.deepEqual(exitLevels,[33,35,36,38,40])
  for(const c of data.profiles.flatMap(p=>p.characters)){
    if(c.id===observer.id) assert.deepEqual(c.progression,observer.progression)
    else assert.deepEqual(c.progression,{level:40,xp:0,points:78})
  }
  const low=hero('still-low')
  assert.equal(selectSkill(low,'basic','crushing-blow'),low)
  const high=selectSkill(data.profiles[0]!.characters[0]!,'basic','crushing-blow')
  assert.equal(activeSkill(high,'basic').id,'crushing-blow')
})

function totalForCheckpoint(data:ReturnType<typeof legacySave>,id:string,group:string[]){
  const checkpoint=findDungeonCheckpoint(data,id,group)
  return checkpoint?dungeonXp(dungeonMap(id)!,checkpoint.dungeon):0
}

test('reintentar, exportar, importar y reconfirmar no duplica XP, oro, victorias ni objetos cobrados',()=>{
  const map=dungeonMap(PREHISTORIC_PHASES[0].id)!
  const group=['hero']
  let data={...legacySave(),profiles:[profile('team',hero(group[0]!))]}
  const state=startDungeon(map,1,'stable-run')
  const pack=map.encounters[0]!
  state.cleared.push(pack.id)
  state.defeats={[pack.id]:(1<<packArchetypes(pack,1).length)-1}
  state.chests.push(map.chests[0]!.id)
  data=recordDungeon(data,map,group,state)
  const earned=data.profiles[0]!.characters[0]!
  const checkpoint=findDungeonCheckpoint(data,map.id,group)!
  const firstDrop=checkpoint.loot![0]!
  assert.ok(firstDrop && checkpoint.loot!.length>=2)
  assert.ok(goldOf(earned)>goldOf(hero(group[0]!)))
  data=collectDungeonLoot(data,map.id,group,group[0]!,firstDrop.item.id)!
  const imported=parseImport(JSON.stringify(data),legacySave()).data
  const again=recordDungeon(imported,map,group,retryDungeon(map,findDungeonCheckpoint(imported,map.id,group)!.dungeon))
  assert.deepEqual(again.profiles,imported.profiles)
  assert.deepEqual(again.dungeons?.[0]?.loot,imported.dungeons?.[0]?.loot)
  assert.equal(collectDungeonLoot(again,map.id,group,group[0]!,firstDrop.item.id),undefined)

  const final=clone(findDungeonCheckpoint(again,map.id,group)!.dungeon)
  final.cleared=map.zones.flatMap(z=>z.required)
  final.checkpoint=2
  final.players=dungeonParty(map.zones[2]!.checkpoint,1)
  const won=recordDungeon(again,map,group,final)
  assert.deepEqual(won.profiles[0]!.prehistoriaVictories,[map.id])
  assert.deepEqual(recordDungeon(won,map,group,final),won)
})

test('cofres y dificultades mantienen sus reglas; las maestrías no pagan XP y su premio no se acumula',()=>{
  for(const phase of PREHISTORIC_PHASES){
    const base=dungeonMap(phase.id)!
    for(const [tier,f] of Object.entries(FOREST_DIFFICULTIES)){
      const map=dungeonMap(campaignMapId(phase.id,tier as keyof typeof FOREST_DIFFICULTIES))!
      assert.deepEqual(map.zones.map(z=>z.xp),base.zones.map(z=>Math.round(z.xp*f.xp)))
      assert.equal(map.victoryXp,Math.round(base.victoryXp*f.xp))
      assert.deepEqual(map.chests.map(c=>c.xp),base.chests.map(c=>Math.round(c.xp*f.xp)))
    }
  }
  const participant=profile('team',hero('first'),hero('reserve'))
  participant.prehistoriaVictories=ids(PREHISTORIC_PHASES)
  const observer=profile('visitor',hero('observer'))
  let data={...legacySave(),profiles:[participant,observer]}
  for(const star of PREHISTORIC_STARS){
    const map=challengeDungeon(dungeonMap(star.mapId)!,star.id)
    const group=star.minimum===2?['first','reserve']:['first']
    const state=startDungeon(map,group.length,'challenge')
    Object.assign(state,{cleared:map.zones.flatMap(z=>z.required),chests:ids(map.chests),
      herdEventsCompleted:3,herdHits:0,completedNestIds:['nest-1','nest-2','nest-3'],nestsDestroyed:0,
      trialEncounterIds:['trial-dimetrodon','trial-triceratops-elite','trial-ankylo']})
    assert.equal(dungeonXp(map,state),0)
    data=recordMastery(data,group,star.id,map,state)!
    assert.ok(data)
    assert.deepEqual(recordMastery(data,group,star.id,map,state),data)
  }
  assert.equal(data.dungeons,undefined)
  assert.deepEqual(data.profiles[1],observer)
  for(const c of data.profiles[0]!.characters){
    assert.equal(c.prehistoriaMastery,true)
    assert.equal(c.progression.xp,0)
    assert.equal(c.gold,undefined)
    assert.equal(c.items,undefined)
  }
  const restored=parseSave(clone(data))!
  const created=addCharacter(restored.profiles,'team',{name:'Nuevo',species:'panda',color:'#c4a4fd',role:'mage'},'new')
  assert.equal(created[0]!.characters.at(-1)!.prehistoriaMastery,true)
})
