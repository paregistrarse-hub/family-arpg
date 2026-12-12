import { exerciseDungeon } from './dungeon-probe.mjs'
import { PLANET_PHASES } from '../../src/content/planet/catalog.ts'
import { WORLDS } from '../../src/content/worlds.ts'
import { dungeonMap } from '../../src/content/maps/index.ts'
import { campaignUnlocked } from '../../src/domain/campaign.ts'
import { legacySave, parseSave, recordDungeon } from '../../src/persistence/schema.ts'

export async function playPlanetProgression() {
  const characters = ['warrior','archer','mage'].map((role,index) => ({
    id:role,name:role,role,species:['tiger','monkey','panda'][index],color:'#67edbc',skills:{},equipment:{},
    attributes:{vitality:26,defense:16,energy:6,strength:index<2?30:0,power:index===2?30:0},
    progression:{level:40,xp:0,points:0},
  }))
  const ids = characters.map(row => row.id)
  const victories = Object.fromEntries(Object.values(WORLDS).slice(0,5).map(world =>
    [world.victories,world.phases.map(phase => phase.id)]))
  let save = parseSave({...legacySave(),profiles:[{id:'pioneros',name:'Pioneros',characters,...victories}]})
  if (!save) throw Error('No se pudo iniciar el perfil de prueba')
  const rows = []
  for (const phase of PLANET_PHASES) {
    const map = dungeonMap(phase.id)
    if (!campaignUnlocked(save.profiles,ids,map.id)) throw Error('Fase bloqueada: '+map.id)
    const entering = save.profiles[0].characters
    const result = await exerciseDungeon(entering.map(c=>c.role), {
      mapId:map.id,characters:entering,normal:true,gateAudit:true,metrics:true,maxSteps:17000,
    })
    const {snapshot,invalid} = result
    const stored = parseSave(recordDungeon(save,map,ids,snapshot))
    if (!stored) throw Error('No se pudo guardar '+map.id)
    const exits = stored.profiles[0].characters.map(c=>c.progression)
    rows.push({id:map.id,outcome:result.phase,enter:entering[0].progression.level,exits,live:result.characters.map(c=>c.progression),
      xp:result.xp,chests:snapshot.chests,invalid,checkpoints:result.checkpoints,gates:result.gates,tells:result.tells})
    if (result.phase !== 'victory') break
    save=stored
  }
  return rows
}
