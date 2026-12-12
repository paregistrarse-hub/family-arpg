import Phaser from 'phaser'
import { SKILLS } from '../../src/content/skills.ts'
import { Player } from '../../src/game/player.ts'
import { Enemy } from '../../src/game/enemy.ts'
import { Skills } from '../../src/game/skills.ts'
import { ENEMY_LIFE } from '../../src/game/arena.ts'

const scope = {width:700,height:430,cellSize:60,obstacles:[]}

export async function inspectMagic(role, id, capture = false) {
  const skill = SKILLS[role].find(x => x.id===id)
  const scene = new Phaser.Scene('combat-magic-probe')
  const ready = new Promise(resolve => { scene.create = resolve })
  const game = new Phaser.Game({type:Phaser.CANVAS,scene:[scene],width:scope.width,height:scope.height,
    physics:{default:'arcade'},input:{keyboard:false,mouse:false,touch:false},banner:false,backgroundColor:'#172a35'})
  let now=0
  const tick=(dt=1000/60)=>{game.headlessStep(now+=dt,dt);return now}
  const rng=Math.random
  try{
    await ready
    game.loop.sleep()
    let seed=169; Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}
    const character={id:role,name:role,role,species:'tiger',color:'#67edbc',skills:{[skill.kind]:id},
      equipment:{},attributes:{},progression:{level:40,xp:0,points:78}}
    const origin={x:248,y:211}
    const isClose=['arc','ring','buff'].includes(skill.shape)
    const player=new Player(scene,{...origin,heading:0,life:100,mana:100},0xaaffff,1,character)
    const enemies=[{x:origin.x+(isClose?52:108),y:origin.y},
      {x:origin.x+(isClose?62:154),y:origin.y+23},{x:origin.x+(isClose?68:190),y:origin.y-24}].map(at=>
      new Enemy(scene,{...at,life:ENEMY_LIFE,archetype:'basic'},13))
    let delivered=0
    const summons=[]
    const skills=new Skills(scene,(at,ally,life,color)=>{
      const actor=new Enemy(scene,{...at,life:ENEMY_LIFE,archetype:'basic'},.8,ally,color)
      summons.push(actor)
      return actor
    },()=>{},()=>false,()=>true,undefined,(_p,damage)=>{delivered+=damage},scope)
    const manaBefore=player.mana
    const at=tick()
    if(!skills.attack(player,enemies,skill.kind,at))throw Error('La habilidad no se ejecutó: '+id)
    const art=()=>scene.children.list.filter(x=>x.name?.startsWith('combat-magic:'))
    let seen=art().map(x=>[x.name,x.commandBuffer?.length??0,x.depth])
    let screenshot
    const snap=()=>{
      game.renderer.preRender();game.scene.render(game.renderer);game.renderer.postRender()
      return game.canvas.toDataURL('image/png').split(',')[1]
    }
    const scenery=scene.add.graphics().setDepth(-3)
    for(let i=0;i<scope.width;i+=25)scenery.lineStyle(1,0x8293a2,.12).lineBetween(i,0,i,scope.height)
    for(let i=0;i<scope.height;i+=25)scenery.lineStyle(1,0x8293a2,.12).lineBetween(0,i,scope.width,i)
    scene.add.circle(origin.x,origin.y,14,0x7ed7b6).setStrokeStyle(2,0xd1ffee).setDepth(3.2)
    for(const enemy of enemies)scene.add.circle(enemy.position.x,enemy.position.y,13,0x944c65).setStrokeStyle(2,0xc17781)
    if(capture&&seen.length)screenshot=snap()
    for(let i=0;i<85;i++){
      const time=tick()
      skills.update(enemies,time,1000/60)
      if(!seen.length && art().length){
        seen=art().map(x=>[x.name,x.commandBuffer?.length??0,x.depth])
        if(capture)screenshot=snap()
      }
    }
    // Allow effects to finish their own finite visual lifetime.
    game.loop.wake()
    for (let i=0;i<28 && art().length;i++) await new Promise(resolve=>setTimeout(resolve,25))
    game.loop.sleep()
    return {accepted:true,spent:manaBefore-player.mana,damage:enemies.map(e=>e.maxLife-e.life),delivered,
      summons:summons.length,seen,expiry:art().length,screenshot}
  }finally{Math.random=rng;game.destroy(true);tick()}
}
