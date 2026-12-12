import { hostileLane, magicBloom } from '../graphics/combat-magic.ts'
import { qa02ThreatLayer, qa02Threat, qa02Lane } from '../graphics/qa02-art.ts'
import type Phaser from 'phaser'
import { candyBurst, candyTelegraph } from '../graphics/candy-vfx.ts'
import { sound } from '../audio/game-audio.ts'
import { CandyBossClock, candyHit, CANDY_THREAT, type CandyBossId } from '../content/candy/rules.ts'
import { canOccupy, clearPath, clipPath, type CollisionMap, type Point } from './arena.ts'
import { Enemy, nearest } from './enemy.ts'
import { Navigation } from './navigation.ts'
import { distance } from '../domain/combat.ts'
import type { Player } from './player.ts'
import { floatDamage } from './skills.ts'
import type { BossBehavior } from './water-boss.ts'

type Cue = ReturnType<CandyBossClock['update']>
const names:Record<string,string> = {
  'molten-punch':'Puño de cacao','molten-wave':'Onda de chocolate','caramel-break':'Fractura de caramelo',
  'crystal-impact':'Impacto de cristal','scepter-sweep':'Barrido de cetro','sugar-fracture':'Fractura de azúcar',
  'nightmare-bolts':'Descarga de pesadilla','candy-retaliation':'Contraataque',
}
export class CandyBoss implements BossBehavior {
  private clock:CandyBossClock
  private graphic:Phaser.GameObjects.Graphics
  private qa02Outline:Phaser.GameObjects.Graphics
  private decal?:Phaser.GameObjects.Image
  private hit=new Set<Player|Enemy>()
  private serial=-1
  private readonly navigation:Navigation
  private phaseTwo=false
  private cueStage='rest'
  phase=1
  tell:string|undefined
  constructor(private scene:Phaser.Scene,private actor:Enemy,private id:CandyBossId,private scale:number,
    private map:CollisionMap,private onHit:()=>void,private onPattern:(id:string)=>void,recoveryScale=1) {
    this.clock=new CandyBossClock(id,recoveryScale)
    this.navigation=new Navigation(map,actor.hitRadius)
    this.graphic=scene.add.graphics().setDepth(2.5)
    this.qa02Outline=qa02ThreatLayer(scene)
  }
  update(players:readonly Player[],allies:readonly Enemy[],time:number,delta:number) {
    this.graphic.clear()
    this.qa02Outline.clear()
    this.decal?.setVisible(false)
    const origin={...this.actor.position}
    const activated=this.actor.alive&&this.actor.canBeTargeted&&players.some(p=>p.alive)
    if(!activated){this.actor.body.stop();this.tell=undefined;this.clock.update(time,false,1,origin,[]);this.cueStage='rest';return}
    this.actor.updateSlow(time)
    const cue=this.clock.update(time,activated,this.actor.life/this.actor.maxLife,origin,
      players.map(p=>({x:p.position.x,y:p.position.y,alive:p.alive,visible:clearPath(origin,p.position,0,this.map),
        lastHitAt:this.actor.wasHitBy(p,time,CANDY_THREAT.windowMs)?time:undefined})))
    this.phase=cue.phase
    if(this.phase===2&&!this.phaseTwo&&this.id==='nightmare-king'){
      this.phaseTwo=true;candyBurst(this.scene,'king-phase-two',origin,155);sound('candy-rey-fase-dos',{priority:4,gain:.62})
    }
    const previous=this.cueStage
    this.cueStage=cue.stage
    if(cue.pattern&&cue.target&&cue.stage!=='rest'&&previous!==cue.stage) {
      const ms=cue.stage==='warning'?cue.pattern.warningMs:cue.stage==='active'?cue.pattern.activeMs:cue.pattern.recoverMs
      this.actor.candySwing(cue.target,time,ms,cue.stage)
    }
    if(cue.stage==='rest'||cue.stage==='recovery'){
      this.tell=undefined;this.pursue(players,delta);return
    }
    this.actor.body.stop()
    if(!cue.pattern||!cue.target){this.tell=undefined;return}
    if(this.serial!==cue.serial){
      this.serial=cue.serial;this.hit.clear()
      sound(this.id==='nightmare-king'?'candy-rey-aviso':'boss-warning',{priority:4,gain:.58})
    }
    this.tell=names[cue.pattern.id]
    const end=this.draw(cue,origin)
    if(cue.stage!=='active')return
    if(previous!=='active'){
      if(!cue.remote&&this.id==='nightmare-king')this.onPattern(cue.pattern.id)
      sound(this.id==='nightmare-king'?'candy-rey-cetro':cue.pattern.id==='caramel-break'||cue.pattern.id==='crystal-impact'?'candy-golem-fractura':'candy-golem-onda',{priority:4,gain:.6})
      // Visuals are keyed to the real impact, not to an atlas timer.
      const at=end?{x:(origin.x+end.x)/2,y:(origin.y+end.y)/2}:cue.target
      candyBurst(this.scene,cue.pattern.id,at,Math.min(180,cue.pattern.radius*2),cue.pattern.activeMs)
    }
    for(const actor of [...players,...allies]){
      if(!actor.alive||this.hit.has(actor))continue
      if(!candyHit(cue,origin,actor.position,clearPath(origin,actor.position,0,this.map)))continue
      if(end){
        const dx=end.x-origin.x,dy=end.y-origin.y
        if((actor.position.x-origin.x)*dx+(actor.position.y-origin.y)*dy>dx*dx+dy*dy)continue
      }
      this.hit.add(actor)
      const amount=(this.actor.definition?.damage??23)*this.scale*(cue.remote?CANDY_THREAT.damageFactor:1)
      const byEnemy=actor instanceof Enemy
      const dealt=byEnemy?actor.hit(amount,time):actor.hurt(amount,time)
      if(!byEnemy&&dealt>0)this.onHit()
      floatDamage(this.scene,actor.position,dealt,false,true)
    }
  }
  private pursue(players:readonly Player[],delta:number):void {
    const living=players.filter(p=>p.alive), origin=this.actor.position
    const target=nearest(origin,living)
    if(!target){this.actor.body.stop();return}
    const king=this.id==='nightmare-king', white=this.id==='chocolate-golem-caramel'
    // The white golem must get close enough for its 100px ring.
    const standOff=white?87:king?160:120
    const range=distance(origin,target.position), radius=this.actor.hitRadius
    if(range<=standOff&&clearPath(origin,target.position,0,this.map)){this.actor.body.stop();return}
    const ratio=Math.max(0,1-standOff/Math.max(1,range))
    const preferred={x:origin.x+(target.position.x-origin.x)*ratio,y:origin.y+(target.position.y-origin.y)*ratio}
    this.navigation.update(living.map(p=>p.position))
    const goal=range>standOff&&canOccupy(preferred,radius,this.map)&&clearPath(origin,preferred,radius,this.map)
      ?preferred:this.navigation.waypoint(origin)
    if(!goal){this.actor.body.stop();return}
    const safe=clipPath(origin,goal,radius,this.map)
    if(distance(origin,safe)<1){this.actor.body.stop();return}
    const speed=king?(this.phase===2?108:82):white?76:65
    this.actor.moveToward(safe,speed,delta)
  }
  private draw(cue:Cue,origin:Point):Point|undefined {
    const p=cue.pattern!, at=cue.target!, active=cue.stage==='active', color=active?0xff785c:0xffd57b
    const g=this.graphic
    if(p.shape!=='lane'&&!active){
      this.decal??=candyTelegraph(this.scene,p.shape,at,p.radius*2)
      this.decal?.setFrame(p.shape).setPosition(at.x,at.y).setDisplaySize(p.radius*2,p.radius*2).setVisible(true)
    }
    if(p.shape==='lane'){
      const d=Math.hypot(at.x-origin.x,at.y-origin.y)
      if(!d)return
      const end=clipPath(origin,{x:origin.x+(at.x-origin.x)*p.reach/d,y:origin.y+(at.y-origin.y)*p.reach/d},0,this.map)
      g.lineStyle(p.radius*2,color,active?.39:.18).lineBetween(origin.x,origin.y,end.x,end.y)
      g.lineStyle(5,0x211522,.87).lineBetween(origin.x,origin.y,end.x,end.y)
        .lineStyle(2,0xffedc4,1).lineBetween(origin.x,origin.y,end.x,end.y)
      if (active) hostileLane(g,origin,end,p.radius,p.id==='molten-wave'?'ember':'sugar')
      qa02Threat(this.qa02Outline,color,active,out=>qa02Lane(out,origin,end,p.radius,false))
      return end
    }
    g.fillStyle(color,active?.38:.16).fillCircle(at.x,at.y,p.radius)
      .lineStyle(6,0x211522,.87).strokeCircle(at.x,at.y,p.radius)
      .lineStyle(3,color,1).strokeCircle(at.x,at.y,p.radius)
      .lineStyle(1,0xfff0d7,.78).strokeCircle(at.x,at.y,p.radius-7)
    if (active) magicBloom(g,at,p.radius,p.id==='crystal-impact'?'ice':p.id==='caramel-break'?'earth':'sugar',.75)
    qa02Threat(this.qa02Outline,color,active,out=>out.strokeCircle(at.x,at.y,p.radius))
  }
  destroy(){this.qa02Outline.destroy();this.graphic.destroy();this.decal?.destroy();this.hit.clear()}
}
