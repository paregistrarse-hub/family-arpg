import Phaser from 'phaser'
import { PLANET_PHASES, PLANET_DESIGN } from '../content/planet/catalog.ts'
import { canOccupy,PLAYER_RADIUS,type CollisionMap } from './arena.ts'
import { PlanetCue,planetContains,planetLane,type PlanetArea } from './planet-cues.ts'
import type { Player } from './player.ts'
import type { Enemy } from './enemy.ts'

type Hazard = (typeof PLANET_PHASES)[number]['hazards'][number]
const rules=PLANET_DESIGN.patterns
export class PilotLasers {
  private readonly cue:PlanetCue
  private readonly hazards: readonly Hazard[]
  private readonly hit = new Set<Player>()
  private readonly shield=new Set<Enemy>()
  private lastCycle=''
  private clockOrigin=0
  private zone=''
  constructor(scene:Phaser.Scene, mapId:string, private readonly collision:CollisionMap,private readonly record:()=>void,private readonly cross:(id:string)=>void){
    this.hazards=PLANET_PHASES.find(p=>mapId===p.id||mapId.startsWith(p.id+'-'))?.hazards??[]
    this.cue=new PlanetCue(scene)
  }
  update(players:readonly Player[], enemies:readonly Enemy[], zone:string,time:number){
    for(const enemy of this.shield)enemy.planetFieldShield=false
    this.shield.clear()
    if(this.zone!==zone){this.zone=zone;this.clockOrigin=time}
    this.cue.clear()
    const p=this.hazards.find(h=>h.zone===zone)
    if(!p)return
    const rule=rules[p.pattern as keyof typeof rules]
    const elapsed=time-this.clockOrigin-1000-(p.offsetMs??0)
    if(elapsed<0)return
    const period=rule.warningMs+rule.activeMs+rule.recoveryMs,age=elapsed%period
    const cooling=age>=rule.warningMs+rule.activeMs
    if(cooling&&p.kind!=='laser-grid')return
    const impact=age>=rule.warningMs&&!cooling,name=impact?'impact':'warning'
    const cycle=p.id+'/'+Math.floor(elapsed/period)
    if(!this.lastCycle.startsWith(cycle+':'))this.hit.clear()
    if(!cooling&&this.lastCycle!==cycle+':'+name){this.lastCycle=cycle+':'+name;this.cue.sound(p.pattern,name)}
    const horizontal=p.axis==='horizontal',along=rule.reach/2,origin=p.position
    let areas:PlanetArea[]
    if(rule.shape==='lane'){
      const point=(d:number)=>({x:origin.x+(horizontal?d:0),y:origin.y+(horizontal?0:d)})
      areas=[planetLane(origin,point(-along),rule.radiusOrHalfWidth,this.collision),
        planetLane(origin,point(along),rule.radiusOrHalfWidth,this.collision)]
    }else areas=[{center:origin,radius:rule.radiusOrHalfWidth}]
    const inside=(at:Player|Enemy)=>areas.some(a=>planetContains(at.position,a,this.collision))
    if(!impact&&p.kind==='laser-grid'&&players.some(p=>p.alive&&inside(p)))this.cross(p.id)
    if(cooling)return
    this.cue.draw(p.pattern,areas,impact,rule.damage,impact?(age-rule.warningMs)/rule.activeMs:age/rule.warningMs)
    if(!impact)return
    if(p.kind==='shield-field'){
      for(const enemy of enemies)if(enemy.alive&&inside(enemy)){enemy.planetFieldShield=true;this.shield.add(enemy)}
    }else if(p.kind==='conveyor'){
      for(const player of players)if(player.alive&&inside(player)){
        const x=horizontal?55:0,y=horizontal?0:55
        if(canOccupy({x:player.position.x+x/16,y:player.position.y+y/16},PLAYER_RADIUS,this.collision))
          player.body.setVelocity(player.body.velocity.x+x,player.body.velocity.y+y)
      }
    }else if(rule.damage)for(const player of players)
      if(player.alive&&!this.hit.has(player)&&inside(player)&&player.hurt(18,time,'environment')>0){this.hit.add(player);this.record()}
  }
}
