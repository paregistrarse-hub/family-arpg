import Phaser from 'phaser'
import { dungeonMap } from '../../src/content/maps/index.ts'
import { startDungeon } from '../../src/domain/dungeon.ts'
import { ArenaScene } from '../../src/game/arena-scene.ts'
import { canOccupy, clearPath, PLAYER_RADIUS } from '../../src/game/arena.ts'
const wait = ms => new Promise(resolve => setTimeout(resolve,ms))

export async function inspectPatrolGuide(mapId, fight = false) {
  const map = dungeonMap(mapId)
  const character = { id:'sol', name:'Sol', species:'tiger', role:'warrior', color:'#67edbc',
    skills:{}, attributes:{}, equipment:{}, progression:{level:50,xp:0,points:98} }
  const scene = new ArenaScene({ characters:[character],
    dungeon:{ map,state:startDungeon(map,1,'patrol-guide-test'), inhabited:false, recovered:false, save:async()=>true },
    commands:()=>[{x:0,y:0,basic:false,special:false,interact:false}], save:async()=>true },()=>{})
  const game = new Phaser.Game({ type:Phaser.CANVAS, width:960,height:480,scene:[scene],banner:false,
    physics:{default:'arcade'},input:{keyboard:false,mouse:false,touch:false} })
  try {
    for(let i=0;i<240&&!scene.dungeon;i++)await wait(25)
    if(!scene.dungeon)throw new Error(mapId+' no arrancó')
    await wait(100)
    const dungeon=scene.dungeon, player=scene.players[0]
    const arrow=scene.children.getByName('patrol-guide')
    const waypoint=dungeon.patrolWaypoint
    const ready=arrow.visible, a=arrow.alpha
    const legal=!!waypoint && clearPath(player.position,waypoint,PLAYER_RADIUS,dungeon.collision)
    await wait(190)
    const b=arrow.alpha
    let active=0, hiddenInFight, hiddenAfter
    if(fight){
      const zone=map.zones[0], pack=map.encounters.find(p=>zone.required.includes(p.id)&&!p.boss&&!p.requires?.length)
      const near=Array.from({length:16},(_,i)=>({x:pack.position.x+145*Math.cos(i*Math.PI/8),y:pack.position.y+145*Math.sin(i*Math.PI/8)}))
        .find(p=>canOccupy(p,PLAYER_RADIUS,dungeon.collision)&&clearPath(p,pack.position,0,dungeon.collision))
      if(!near)throw new Error('No hay posición segura cerca de la patrulla')
      player.body.reset(near.x,near.y)
      dungeon.beforeCombat(scene.players,[],500)
      active=dungeon.combatCount
      dungeon.drawPatrolGuide(scene.players,true)
      hiddenInFight=!arrow.visible
      dungeon.drawPatrolGuide(scene.players,false)
      hiddenAfter=!arrow.visible
    }
    return { ready,legal,a,b,active,hiddenInFight,hiddenAfter }
  } finally { game.destroy(true); await wait(40) }
}
