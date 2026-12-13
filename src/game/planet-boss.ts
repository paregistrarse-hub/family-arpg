import Phaser from 'phaser'
import { PLANET_DESIGN } from '../content/planet/catalog.ts'
import type { Point } from '../content/maps/types.ts'
import { distance,traceFraction } from '../domain/combat.ts'
import { canOccupy,clearPath,clipPath,ENEMY_LIFE, type CollisionMap } from './arena.ts'
import { Enemy } from './enemy.ts'
import type { Player } from './player.ts'
import type { BossBehavior } from './water-boss.ts'
import { PlanetCue,planetContains,planetLane,type PlanetArea } from './planet-cues.ts'

const rules=PLANET_DESIGN.patterns
type Pattern=keyof typeof rules
const labels:Partial<Record<Pattern,string>>={
  'forge-slam':'Golpe de la forja','forge-charge':'Carga industrial','forge-vent':'Escape de plasma',
  'overseer-laser':'Láser del Centinela','overseer-drones':'Despliegue de drones','overseer-shield':'Escudo del Centinela',
  'emperor-sweep':'Barrido imperial','emperor-core':'Nova del núcleo','emperor-cross':'Cruce imperial',
  'emperor-drones':'Enjambre imperial','emperor-shield':'Escudo imperial',
}
type Move={id:Pattern;origin:Point;target:Point;areas:PlanetArea[];started:number;impact:boolean;previous:Point;hit:Set<Player>}
export class PlanetBoss implements BossBehavior{
  private readonly config
  private readonly cue
  private move?:Move
  private ready=-1
  private sequence=0
  private recoveryLabel?:string
  private readonly army:Enemy[]=[]
  private readonly dronesFallen:Enemy[]=[]
  get adds(){return this.army}
  get phase(){return this.actor.life/this.actor.maxLife<=this.config.threshold?2:1}
  get tell(){return this.move?labels[this.move.id]:this.recoveryLabel}
  constructor(private readonly scene:Phaser.Scene,private readonly actor:Enemy,private readonly scale:number,
    private readonly map:CollisionMap,private readonly walls:Phaser.Physics.Arcade.StaticGroup,
    private readonly soloRecovery:number,private readonly home:Point,private readonly mark:(id:Pattern|'weakpoint-open',hit?:boolean)=>void){
    const config=PLANET_DESIGN.bosses.find(row=>row.id===actor.planetId)
    if(!config)throw new Error('Unregistered Space boss')
    this.config=config
    this.cue=new PlanetCue(scene)
  }
  update(players:readonly Player[],_allies:readonly Enemy[],time:number,delta:number){
    for(let i=this.army.length-1;i>=0;i--){
      const drone=this.army[i]!
      if(!drone.alive){drone.releaseCollider();this.droneFell(this.army.splice(i,1)[0]!)}
      else if(time>=drone.expiresAt){this.army.splice(i,1);drone.destroy()}
    }
    for(let i=this.dronesFallen.length-1;i>=0;i--){
      const drone=this.dronesFallen[i]!
      drone.render(time,delta)
      if(drone.deathFinished(time)){this.dronesFallen.splice(i,1);drone.destroy()}
    }
    this.actor.updateSlow(time)
    this.cue.clear()
    if(!this.actor.alive)return
    if(this.ready<0)this.ready=time+750
    if(this.move){this.execute(this.move,players,time,delta);return}
    const origin=this.actor.position
    const target=players.filter(p=>p.alive).sort((a,b)=>distance(origin,a.position)-distance(origin,b.position))[0]
    if(!target){this.actor.body.stop();return}
    const range=distance(origin,target.position)
    if(distance(origin,this.home)>340&&clearPath(origin,this.home,this.actor.hitRadius,this.map)){
      this.actor.moveToward(this.home,this.config.speed[this.phase-1]!,delta)
      return
    }
    const dx=target.position.x-origin.x,dy=target.position.y-origin.y
    const heading=Math.atan2(dy,dx)
    const close=range<=this.config.standOff
    const step=close?60:Math.min(100,range-this.config.standOff)
    const side=this.sequence%2===0?1:-1
    const angles=close?[side*1.72,-side*1.72,side*2.35,-side*2.35]:[0,.8,-.8,1.52,-1.52]
    const choices=angles.map(turn=>({x:origin.x+Math.cos(heading+turn)*step,y:origin.y+Math.sin(heading+turn)*step}))
    const next=choices.find(p=>distance(p,this.home)<=345&&canOccupy(p,this.actor.hitRadius,this.map)&&
      clearPath(origin,p,this.actor.hitRadius,this.map))
    if(next)this.actor.moveToward(next,this.config.speed[this.phase-1]!,delta);else this.actor.body.stop()
    if(time<this.ready||range>360||!clearPath(origin,target.position,0,this.map))return
    const pool=this.config.patterns.filter(id=>this.phase===2||!this.config.phase2Only.includes(id))
    // Preserve the phase-two signature on the first opening after that transition.
    const extra=this.config.phase2Only[0]
    const chosen=this.phase===2&&extra&&!this.secondShown?extra:pool[this.sequence++%pool.length]!
    if(chosen===extra)this.secondShown=true
    const id=chosen as Pattern
    const rule=rules[id],at={...target.position},from={...origin}
    const theta=Math.atan2(at.y-from.y,at.x-from.x)
    const offset=(point:Point,angle:number,n:number)=>({x:point.x+Math.cos(angle)*n,y:point.y+Math.sin(angle)*n})
    let areas:PlanetArea[]
    if(rule.shape==='lane')areas=[planetLane(from,offset(from,theta,rule.reach),rule.radiusOrHalfWidth,this.map)]
    else if(rule.shape==='cross')areas=[0,Math.PI/2,Math.PI,3*Math.PI/2].map(angle=>planetLane(at,offset(at,angle,rule.reach/2),rule.radiusOrHalfWidth,this.map))
    else areas=[{center:id.endsWith('shield')||id==='forge-slam'?from:at,radius:rule.radiusOrHalfWidth}]
    this.actor.body.stop()
    this.actor.planetSwing(at,time,rule.warningMs,id!=='forge-slam'&&id!=='forge-charge'&&id!=='emperor-sweep')
    this.move={id,origin:from,target:at,areas,started:time,impact:false,previous:from,hit:new Set()}
    this.recoveryLabel=undefined
    this.cue.sound(id,'warning')
  }
  private secondShown=false
  private execute(move:Move,players:readonly Player[],time:number,delta:number){
    const rule=rules[move.id],age=time-move.started,active=age>=rule.warningMs,elapsed=age-rule.warningMs
    if(elapsed>=rule.activeMs){
      this.actor.body.stop();this.move=undefined;this.ready=time+rule.recoveryMs*this.soloRecovery
      if(move.id==='emperor-core'&&this.phase===2){
        this.mark('weakpoint-open')
        this.recoveryLabel='Núcleo expuesto'
        this.actor.planetExposedUntil=this.ready
      }
      return
    }
    this.cue.draw(move.id,move.areas,active,rule.damage,active?elapsed/rule.activeMs:age/rule.warningMs)
    if(!active)return
    if(!move.impact){
      move.impact=true;this.cue.sound(move.id,'impact');this.mark(move.id)
      this.actor.planetSwing(move.target,time,rule.activeMs,move.id!=='forge-slam'&&move.id!=='forge-charge'&&move.id!=='emperor-sweep')
      if(move.id.endsWith('shield'))this.actor.planetShieldUntil=time+rule.activeMs
      if(move.id.endsWith('drones'))this.deploy(time)
    }
    const charge=move.id==='forge-charge'
    if(charge){
      const a=move.areas[0]
      if(a&&'to'in a){
        const offset={x:a.to.x-this.home.x,y:a.to.y-this.home.y}
        const d=Math.hypot(offset.x,offset.y)
        const goal=d<=340?a.to:{x:this.home.x+offset.x*340/d,y:this.home.y+offset.y*340/d}
        const at=clipPath(this.actor.position,goal,this.actor.hitRadius,this.map)
        this.actor.moveToward(at,rule.reach/(rule.activeMs/1000),delta)
      }
    }
    if(rule.damage)for(const p of players){
      if(!p.alive||move.hit.has(p))continue
      const hit=charge
        ? (distance(this.actor.position,p.position)<=this.actor.hitRadius+10||
          traceFraction(move.previous,this.actor.position,p.position,this.actor.hitRadius+10)!==undefined)
          &&clearPath(this.actor.position,p.position,0,this.map)
        : move.areas.some(area=>planetContains(p.position,area,this.map))
      if(hit&&p.hurt((move.id==='emperor-cross'?29:23)*this.scale,time)>0){move.hit.add(p);this.mark(move.id,true)}
    }
    move.previous={...this.actor.position}
  }
  private deploy(time:number){
    const at=this.actor.position
    for(const angle of [0,Math.PI,Math.PI/2,-Math.PI/2]){
      if(this.army.length>=2)break
      const pos={x:at.x+Math.cos(angle)*100,y:at.y+Math.sin(angle)*100}
      if(!canOccupy(pos,14,this.map)||!clearPath(at,pos,14,this.map)||
        this.army.some(d=>distance(d.position,pos)<32))continue
      const member={enemyId:'pulse-drone',position:pos,archetype:'shooter' as const,radius:12,damage:1,life:1}
      const drone=new Enemy(this.scene,{...pos,archetype:'shooter',life:ENEMY_LIFE},3,false,undefined,undefined,this.map,undefined,undefined,member)
      drone.expiresAt=time+8500
      drone.collider=this.scene.physics.add.collider(drone.sprite,this.walls)
      this.army.push(drone)
    }
  }
  private droneFell(drone:Enemy){this.dronesFallen.push(drone)}
  destroy(){for(const drone of [...this.army,...this.dronesFallen])drone.destroy();this.army.length=0;this.dronesFallen.length=0;this.cue.destroy()}
}
