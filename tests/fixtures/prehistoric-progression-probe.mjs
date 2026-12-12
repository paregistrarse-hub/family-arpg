import { exerciseDungeon } from './dungeon-probe.mjs'
import { PREHISTORIC_PHASES } from '../../src/content/prehistoric/catalog.ts'
import { FOREST_PHASES } from '../../src/content/forest-campaign.ts'
import { WATER_PHASES } from '../../src/content/water/catalog.ts'
import { DESERT_PHASES } from '../../src/content/desert/catalog.ts'
import { CANDY_PHASES } from '../../src/content/candy/catalog.ts'
import { dungeonMap } from '../../src/content/maps/index.ts'
import { campaignUnlocked } from '../../src/domain/campaign.ts'
import { legacySave, parseSave, recordDungeon } from '../../src/persistence/schema.ts'

const ids = xs => xs.map(x => x.id)

export async function playPrehistoricProgression() {
  const allocations = [
    {vitality:22,defense:10,strength:22,power:8},
    {vitality:26,defense:18,strength:18},
    {vitality:22,defense:12,power:28},
  ]
  const characters = ['archer','warrior','mage'].map((role,index) => ({
    id:role,name:role,role,species:'panda',color:'#67edbc',skills:{},attributes:allocations[index],equipment:{},
    progression:{level:32,xp:0,points:0},
  }))
  const roster = { id:'party',name:'Equipo prueba',characters,forestVictories:ids(FOREST_PHASES),waterVictories:ids(WATER_PHASES),
    desertVictories:ids(DESERT_PHASES),candyVictories:ids(CANDY_PHASES) }
  let save = parseSave({...legacySave(),version:14,profiles:[roster]})
  if (!save) throw Error('No se pudo migrar la copia v14 de prueba')
  const rows = []
  for (const phase of PREHISTORIC_PHASES) {
    const map = dungeonMap(phase.id)
    if (!campaignUnlocked(save.profiles,ids(characters),map.id)) throw Error('La fase no está desbloqueada: '+map.id)
    const entering = save.profiles[0].characters
    const result = await exerciseDungeon(entering.map(c=>c.role), {
      mapId:map.id,characters:entering,normal:true,metrics:true,gateAudit:true,actorAudit:true,maxSteps:17000,
    })
    const {snapshot,invalid} = result
    const stored = parseSave(recordDungeon(save,map,ids(characters),snapshot))
    if (!stored) throw Error('No se pudo guardar '+map.id)
    const exits = stored.profiles[0].characters.map(c=>c.progression)
    rows.push({ id:map.id, outcome:result.phase, enter:entering[0].progression.level, exits, live:result.characters.map(c=>c.progression),
      xp:result.xp, chests:snapshot.chests, invalid, downs:snapshot.stats.map(p=>p.downs), cleared:snapshot.cleared,
      checkpoints:result.checkpoints, gates:result.gates, bossMovement:result.bossMovement, seconds:Math.round(snapshot.elapsed/1000),
    })
    if (result.phase !== 'victory') break
    if (JSON.stringify(exits)!==JSON.stringify(result.characters.map(c=>c.progression))) throw Error('El guardado y la arena discrepan '+map.id)
    save=stored
  }
  return rows
}
