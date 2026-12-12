import { PLANET_PHASES, planetPatrol, PLANET_DESIGN, PLANET_ROUTES } from './catalog.ts'
import type { DungeonMap, MapEncounter, MapGeometry, TileRect } from '../maps/types.ts'
import type { EnemyId } from '../combat.ts'
import type { ForestDifficulty } from '../forest-campaign.ts'

const tileRect = (rect: readonly number[]): TileRect => {
  if (rect.length !== 4 || !rect.every(Number.isInteger)) throw new Error('Invalid Space tile rectangle')
  return [rect[0]!, rect[1]!, rect[2]!, rect[3]!]
}
const archetypes = ['shooter', 'caller', 'healer', 'charger', 'swift'] as const satisfies readonly EnemyId[]
const routeXp=[[8600,9000,9400,11600],[9000,9400,10000,12800],[9600,10600,11600,15100],[10500,11500,13300,16500],[11000,13000,15200,19300]] as const
const bossLife: Record<string,number> = {'forge-colossus':6400,'sentinel-overseer':7600,'mechanical-emperor':9600}
export function planetPilotMap(party: 1 | 2 | 3, phase = 1, difficulty: ForestDifficulty = 'adventurer', campaign = false): DungeonMap {
  const phaseId = PLANET_PHASES[phase-1]?.id
  const route=PLANET_ROUTES.find(route=>route.phase.id===phaseId&&route.difficulty===difficulty)
  if(!route)throw new Error('Invalid Space route')
  const candidate=route.phase
  const xp=routeXp[phase-1]!
  const scaleXp=(base:number)=>campaign?Math.round(base*route.modifiers.xp):0
  const geometry: MapGeometry = {
    ...candidate.geometry, walkable: candidate.geometry.walkable.map(tileRect),
    obstacles: candidate.geometry.obstacles.map(tileRect),
    gates: candidate.geometry.gates.map(gate => ({ ...gate, tiles: tileRect(gate.tiles) })),
  }
  return {
    id: route.id, name: candidate.name, ...(campaign?{bestiary:'planet' as const}:{}),planetBiome: candidate.biome, geometry, wildlife: false,
    regions: [{ bounds: [0,0,geometry.columns,geometry.rows], palette:candidate.palette }], paths: candidate.paths,
    landmarks: candidate.landmarks.map(mark => ({ position: mark.position, kind: 'crystals', color: 0x43d3ea, assetId: mark.id })),
    encounters: candidate.encounters.map((pack):MapEncounter => {
      if ('boss' in pack && pack.boss) {
        const boss=PLANET_DESIGN.bosses.find(row=>row.id===pack.boss)
        if(!boss)throw new Error('Unknown Space boss')
        return {id:pack.id,zone:pack.zone,position:pack.position,requires:pack.requires,enemies:[],
          boss:{appearance:'planet-boss',archetype:'tank',name:boss.name,life:bossLife[boss.id]!*(campaign?1:route.modifiers.life),soloRecovery:1.28},
          fixedPatrol:[{enemyId:boss.id,position:pack.position,archetype:'tank',radius:boss.radius,life:1,damage:1}]}
      }
      return {id:pack.id,zone:pack.zone,position:pack.position,enemies:[],
        fixedPatrol:planetPatrol(pack, party).map((member,index,members) => {
          const enemy = PLANET_DESIGN.enemies.find(enemy => enemy.id === member.enemyId)
          const archetype = archetypes.find(kind => kind === enemy?.archetype)
          if (!enemy || !archetype) throw new Error('Invalid Space enemy: ' + member.enemyId)
          return { enemyId: member.enemyId, position: member.position, archetype, radius: enemy.radius,
            life: enemy.lifeMultiplier ?? 1, damage: enemy.damageMultiplier ?? 1,
            reinforcement:member.reinforcement?index-members.filter(m=>!m.reinforcement).length+2:undefined }
        })}
    }),
    zones: candidate.zones.map((zone,index) => ({ ...zone, hint: candidate.objective,
      life:(11+(phase-1)*.52)*route.modifiers.life,damage:(1.4+(phase-1)*.09)*route.modifiers.damage,xp:scaleXp(xp[index]!) })),
    chests: candidate.chests.map(chest => ({ ...chest, name: 'Suministros de la expedición', xp: scaleXp(720+phase*100) })),
    victoryXp: scaleXp(xp[3]),
  }
}

export const PLANET_VARIANTS = PLANET_ROUTES.map(route=>planetPilotMap(3,PLANET_PHASES.indexOf(route.phase)+1,route.difficulty,true))
