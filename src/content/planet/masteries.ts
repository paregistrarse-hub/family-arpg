import { PLANET_DESIGN } from './catalog.ts'
import type { DungeonMap, MapEncounter, PlanetPatrolMember } from '../maps/types.ts'
import type { DungeonSave } from '../../domain/dungeon.ts'
import { PREHISTORIC_NEST_IDS } from '../../domain/prehistoric-masteries.ts'
import type { EnemyId } from '../combat.ts'

export const PLANET_STARS=[
  {id:'planeta-habilidad',name:'Circuito intacto',mapId:'planeta-fase-1-heroic',minimum:1,
    description:'En Heroico, pisa los tres circuitos mientras no están disparando y vence sin impactos de láser ni caídas.'},
  {id:'planeta-cooperacion',name:'Red de generadores',mapId:'planeta-fase-4-heroic',minimum:2,
    description:'Proteged tres generadores durante dos oleadas cada uno sin que reciban daño. Venced sin caídas.'},
  {id:'planeta-dominio',name:'Supremacía mecánica',mapId:'planeta-fase-5-legendary',minimum:1,
    description:'Vence sin caer tras ver los cinco patrones del Emperador y una apertura del núcleo en su segunda fase.'},
] as const
export type PlanetStar=typeof PLANET_STARS[number]['id']
export const isPlanetStar=(id:unknown):id is PlanetStar=>PLANET_STARS.some(star=>star.id===id)
const circuits=['laser-grid-1','laser-grid-2','laser-grid-3']
const emperor=['emperor-sweep','emperor-core','emperor-cross','emperor-drones','emperor-shield','weakpoint-open']
export function planetMasteryPassed(star:PlanetStar,save:DungeonSave){
  if(save.stats.length<1||save.stats.length>3||save.stats.some(stats=>stats.downs))return false
  if(star==='planeta-habilidad')return !save.trapHits&&circuits.every(id=>save.safeCircuits?.includes(id))
  if(star==='planeta-cooperacion')return save.stats.length>=2&&save.nestsDestroyed===0&&save.generatorsDamaged===0&&
    PREHISTORIC_NEST_IDS.every(id=>save.completedNestIds?.includes(id))
  return emperor.every(id=>save.bossPatterns?.includes(id))
}

export function withPlanetGenerators(map:DungeonMap):DungeonMap{
  const generators=PLANET_DESIGN.masteries.find(m=>m.id==='planeta-cooperacion')?.generators
  if(!generators || generators.length!==3)throw new Error('Missing Space generators')
  const waves=generators.flatMap((generator,index)=>{
    const anchor=map.encounters.find(pack=>pack.zone===generator.zone&&!pack.boss)!
    const positions=anchor.fixedPatrol!.map(member=>member.position)
    return [1,2].map((wave):MapEncounter=>{
      const id=`nest-${index+1}-wave-${wave}`
      const fixedPatrol=generator.waveEnemyIds.map((enemyId,i):PlanetPatrolMember=>{
        const enemy=PLANET_DESIGN.enemies.find(e=>e.id===enemyId)!
        return {enemyId,archetype:enemy.archetype as EnemyId,position:positions[i]!,radius:enemy.radius,
          life:enemy.lifeMultiplier??1,damage:enemy.damageMultiplier??1}
      })
      return {id,zone:generator.zone,position:anchor.position,enemies:[],fixedPatrol,
        ...(wave===2?{requires:[`nest-${index+1}-wave-1`]}:{})}
    })
  })
  return {...map,planetGenerators:generators.map(g=>g.position),
    encounters:[...waves,...map.encounters.map(pack=>pack.boss?pack:{...pack,requires:[
      ...pack.requires??[],...waves.filter(w=>w.zone===pack.zone).slice(-1).map(w=>w.id),
    ]})],
    zones:map.zones.map(zone=>({...zone,required:[...waves.filter(w=>w.zone===zone.id).map(w=>w.id),...zone.required]}))}
}
