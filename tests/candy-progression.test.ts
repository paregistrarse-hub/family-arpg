import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { CANDY_CAMPAIGN_STARS, CANDY_PHASES } from '../src/content/candy/catalog.ts'
import { CANDY_BOSSES, CANDY_LEGENDARIES, CANDY_SET } from '../src/content/candy/rules.ts'
import { DESERT_PHASES } from '../src/content/desert/catalog.ts'
import { FOREST_PHASES } from '../src/content/forest-campaign.ts'
import { WATER_PHASES } from '../src/content/water/catalog.ts'
import { dungeonMap } from '../src/content/maps/index.ts'
import { campaignUnlocked, challengeCharacter, challengeDungeon, challengePassed, challengeUnlocked } from '../src/domain/campaign.ts'
import { dungeonXp, parseDungeon, startDungeon } from '../src/domain/dungeon.ts'
import { itemName, parseItem } from '../src/domain/inventory.ts'
import { enemyRewardSource, generateItem, lootRarityWeight, rollLoot } from '../src/domain/loot.ts'
import { deriveStats, grantXp, pointBudget } from '../src/domain/progression.ts'
import type { Character, PlayerProfile } from '../src/domain/roster.ts'
import { legacySave, parseImport, parseSave, recordDungeon, recordMastery, SAVE_VERSION } from '../src/persistence/schema.ts'

const hero: Character = { id:'candy-hero', name:'Coral', role:'archer', species:'monkey', color:'#67edbc',
  progression:{ level:24, xp:0, points:pointBudget(24) }, attributes:{}, skills:{}, equipment:{} }
const home: PlayerProfile = {
  id:'candy-profile', name:'Familia', characters:[hero],
  forestVictories:FOREST_PHASES.map(p=>p.id), waterVictories:WATER_PHASES.map(p=>p.id),
  desertVictories:DESERT_PHASES.map(p=>p.id),
}
const guestHero = { ...hero, id: 'guest-hero' }
const guest = { ...home, id:'guest', characters:[guestHero] }

test('Dulces: botín de nivel correcto y cuatro armas exclusivas de su clase', () => {
  const end = 'dulces-fase-5-legendary'
  assert.equal(lootRarityWeight(end, 'legendary', 5), 15)
  assert.equal(lootRarityWeight(end, 'common', 50), 50)
  assert.equal(enemyRewardSource('chocolate-golem-molten'), 'miniboss')
  assert.equal(enemyRewardSource('chocolate-golem-caramel'), 'miniboss')
  assert.equal(enemyRewardSource('nightmare-king'), 'boss')
  for (const weapon of CANDY_LEGENDARIES) {
    const member = { ...hero, role: weapon.role, progression:{level:32,xp:0,points:pointBudget(32)} }
    const items = Array.from({length:500},(_,n)=>rollLoot(`candy-roll-${n}`,member,1,2,'boss',end)!)
    const chosen = items.find(item=>item.variant===weapon.id)!
    assert.ok(chosen)
    assert.equal(chosen.kind,weapon.kind)
    assert.equal(itemName(parseItem(chosen)!),weapon.name)
    const equipped = deriveStats({ ...member, equipment:{weapon:chosen.id}, items:[chosen] })
    assert.equal(equipped.candyLegendary?.id,weapon.id)
    assert.equal(equipped.legendary,undefined)
    assert.equal(equipped.tideLegendary,undefined)
    assert.equal(equipped.sunLegendary,undefined)
    assert.ok(items.every(item=>item.rarity!=='legendary'||item.variant===weapon.id))
    assert.ok(items.every(item=>item.level===32))
    assert.ok(items.some(item=>item.set===CANDY_SET.id && CANDY_SET.pieces.includes(item.kind) && parseItem(item)))
    assert.equal(parseItem({...chosen,variant:CANDY_LEGENDARIES.find(v=>v.id!==weapon.id)!.id}),undefined)
  }
  assert.equal(rollLoot('cap',hero,1,2,'boss',end)?.level,24)
})

test('Corte de azúcar: activa solo umbrales de 2/3/5 piezas equipadas', () => {
  const items = CANDY_SET.pieces.map(kind=>({ ...generateItem('sugar-'+kind,kind,'rare',24,()=>.41),set:CANDY_SET.id }))
  const baseline = deriveStats({ ...hero, items })
  assert.equal(baseline.sugarCourt,0)
  assert.ok(items.every(parseItem))
  assert.equal(parseItem({ ...items[0], set:CANDY_SET.id, kind:'amulet' }),undefined)
  for(const count of [1,2,3,4,5]) {
    const gear = items.slice(0,count)
    const equipment = Object.fromEntries(gear.map(item=>[item.kind,item.id]))
    const current = deriveStats({...hero,items,equipment})
    const plain = deriveStats({...hero,items:items.map(item=>({...item,set:undefined})),equipment})
    assert.equal(current.sugarCourt,count)
    assert.equal(current.life-plain.life,count>=2?8:0)
    assert.ok(Math.abs(current.defense-plain.defense-(count>=3?.025:0))<1e-8)
    assert.equal(current.speed,baseline.speed*(count>=5?1.04:1))
    assert.equal(deriveStats({ ...hero, items, equipment, candyMastery: true }).speed, current.speed * 1.05)
  }
})

test('Dulces: v13 conserva Desierto al migrar; v14 valida acceso y guarda progreso, oro y botín una sola vez por evento', () => {
  const old = parseSave({...legacySave(), version:13, profiles:[home]})!
  assert.equal(old.version,SAVE_VERSION)
  assert.deepEqual(old.profiles[0]!.desertVictories,home.desertVictories)
  assert.equal(campaignUnlocked([home, {...guest,desertVictories:[]}],[hero.id,guestHero.id],CANDY_PHASES[0]!.id),false)
  let current = old
  let xp = 0
  for(const phase of CANDY_PHASES) {
    const map=dungeonMap(phase.id)!
    assert.ok(campaignUnlocked(current.profiles,[hero.id],map.id))
    const snapshot=startDungeon(map,1,'candy-rewards')
    snapshot.cleared=map.zones.flatMap(zone=>zone.required)
    xp+=dungeonXp(map,snapshot)
    current=recordDungeon(current,map,[hero.id],snapshot)
    const again=recordDungeon(current,map,[hero.id],snapshot)
    assert.deepEqual(again,current)
  }
  assert.equal(xp,64300)
  assert.equal(current.profiles[0]!.characters[0]!.progression.level,32)
  assert.deepEqual(current.profiles[0]!.characters[0]!.progression,grantXp(hero.progression,xp))
  assert.equal(current.profiles[0]!.candyVictories?.length,5)
  assert.deepEqual(parseImport(JSON.stringify(current),legacySave()).data,current)
  assert.equal(parseSave({...current,version:13}),undefined)
  assert.equal(parseSave({...current,profiles:[{...current.profiles[0]!,desertVictories:[]}]}),undefined)
})

test('Dulces: tres maestrías aisladas, validación de contadores y entrega idempotente', () => {
  const victories=CANDY_PHASES.map(p=>p.id)
  const party=[hero.id,guestHero.id]
  let save={...legacySave(),profiles:[{...home,candyVictories:victories},{...guest,candyVictories:victories}]}
  const normalized=challengeCharacter({...hero,candyMastery:true},CANDY_CAMPAIGN_STARS[0]!.id)
  assert.equal(normalized.progression.level,32)
  assert.equal(normalized.candyMastery,undefined)
  assert.equal(deriveStats(normalized).speed,deriveStats(hero).speed)
  for(const [index, star] of CANDY_CAMPAIGN_STARS.entries()) {
    assert.equal(challengeUnlocked(save.profiles,party,star.id),true)
    assert.equal(challengeUnlocked(save.profiles,[hero.id],star.id),star.minimum===1)
    const map=dungeonMap(star.mapId)!
    const snapshot=startDungeon(map,2,'candy-maestria')
    snapshot.cleared=map.zones.flatMap(zone=>zone.required)
    snapshot.chests=map.chests.map(chest=>chest.id)
    if(star.id==='dulces-dominio') snapshot.bossPatterns=CANDY_BOSSES['nightmare-king'].patterns.map(p=>p.id)
    assert.equal(challengePassed(star.id,map,snapshot),true)
    assert.equal(dungeonXp(challengeDungeon(map),snapshot),0)
    assert.ok(parseDungeon(snapshot,2))
    assert.equal(parseDungeon({...snapshot,bossHits:-1},2),undefined)
    assert.equal(parseDungeon({...snapshot,bossPatterns:['inventado']},2),undefined)
    if(star.id==='dulces-dominio') {
      assert.equal(challengePassed(star.id,map,{...snapshot,bossHits:1}),false)
      assert.equal(challengePassed(star.id,map,{...snapshot,bossPatterns:['scepter-sweep']}),false)
    } else if(star.id==='dulces-equipo') {
      assert.equal(challengePassed(star.id,map,{...snapshot,chests:snapshot.chests.slice(0,1)}),false)
    } else {
      assert.equal(challengePassed(star.id,map,{...snapshot,trapHits:1}),false)
      assert.equal(challengePassed(star.id,map,{...snapshot,trapHits:undefined}),false)
    }
    const awarded=recordMastery(save,party,star.id,map,snapshot)!
    assert.ok(awarded.profiles.every(p=>p.candyStars?.includes(star.id)))
    assert.equal(recordMastery(awarded,party,star.id,map,snapshot),awarded)
    for (const profile of awarded.profiles) {
      const stats = deriveStats(profile.characters[0]!)
      const withoutCandy = deriveStats({ ...profile.characters[0]!, candyMastery: undefined })
      assert.equal(stats.speed, withoutCandy.speed * (index === 2 ? 1.05 : 1))
      assert.deepEqual({ ...stats, speed: withoutCandy.speed },withoutCandy)
    }
    save=awarded as typeof save
  }
  assert.ok(save.profiles.every(p=>p.candyStars?.length===3 && p.characters[0]!.candyMastery))
  assert.deepEqual(parseImport(JSON.stringify(save),legacySave()).data.profiles.map(p=>p.candyStars),save.profiles.map(p=>p.candyStars))
})
