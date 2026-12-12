import Phaser from 'phaser'
import { PLANET_PHASES, PLANET_DESIGN } from '../content/planet/catalog.ts'
import type { Rectangle } from '../content/maps/types.ts'
import { clipPath, clearPath, type CollisionMap } from './arena.ts'
import { threatContour, threatContourLayer } from './prehistoric-threat-art.ts'
import type { Player } from './player.ts'

const rule=PLANET_DESIGN.patterns['laser-grid']
const flip = (axis: boolean, n: number) => axis ? {x:n,y:0} : {x:0,y:n}
type Laser = (typeof PLANET_PHASES)[number]['hazards'][number]
export class PilotLasers {
  private readonly outlines: Phaser.GameObjects.Graphics
  private readonly fill: Phaser.GameObjects.Graphics
  private readonly icon: Phaser.GameObjects.Image
  private readonly rules: readonly Laser[]
  private readonly hit = new Set<Player>()
  private lastKey=''
  private clockOrigin=0
  private zone=''
  constructor(private readonly scene: Phaser.Scene, mapId: string, private readonly collision: CollisionMap,private readonly record:()=>void) {
    this.rules=PLANET_PHASES.find(phase=>phase.id===mapId)?.hazards.filter(p=>p.kind==='laser-grid')??[]
    this.outlines=threatContourLayer(scene)
    this.fill=scene.add.graphics().setDepth(-.15)
    this.icon=scene.add.image(0,0,'planet-laser','warning/00').setDepth(-.12).setVisible(false)
  }
  update(players: readonly Player[], zone: string, time: number) {
    if(this.zone!==zone){this.zone=zone;this.clockOrigin=time}
    this.fill.clear()
    this.outlines.clear()
    this.icon.setVisible(false)
    const p=this.rules.find(hazard=>hazard.zone===zone)
    if(!p)return
    const wait=1000+(p.offsetMs??0)
    const elapsed=time-this.clockOrigin-wait
    if(elapsed<0)return
    const period=rule.warningMs+rule.activeMs+rule.recoveryMs
    const age=elapsed%period
    if(age>=rule.warningMs+rule.activeMs)return
    const impact=age>=rule.warningMs
    const name=impact?'impact':'warning'
    const key=p.id+'/'+Math.floor(elapsed/period)
    if(!this.lastKey.startsWith(key+':'))this.hit.clear()
    if(this.lastKey!==key+':'+name){
      this.lastKey=key+':'+name
      if(this.scene.sound.get('planet-pilot-music')?.isPlaying)
        this.scene.sound.play('planet-laser-'+name,{volume:impact?.35:.5})
    }
    const axis=p.axis==='horizontal'
    const shift=flip(axis,rule.reach/2)
    const origin=p.position, padding=rule.radiusOrHalfWidth
    const a=clipPath(origin,{x:origin.x-shift.x,y:origin.y-shift.y},padding,this.collision)
    const b=clipPath(origin,{x:origin.x+shift.x,y:origin.y+shift.y},padding,this.collision)
    const area:Rectangle={x:axis?a.x:origin.x-padding,y:axis?origin.y-padding:a.y,
      width:axis?b.x-a.x:2*padding,height:axis?padding*2:b.y-a.y}
    const color=impact?0xff654b:0xffd06a
    this.fill.fillStyle(color,impact?.34:.12).fillRect(area.x,area.y,area.width,area.height)
    threatContour(this.outlines,color,impact,g=>g.strokeRect(area.x,area.y,area.width,area.height))
    const local=impact?age-rule.warningMs:age
    const ms=impact?rule.activeMs:rule.warningMs
    const frame=String(Math.min(5,Math.floor(local*6/ms))).padStart(2,'0')
    this.icon.setVisible(true).setFrame(name+'/'+frame).setPosition(origin.x,origin.y).setDisplaySize(60,60)
      .setAlpha(.68).setRotation(axis?0:Math.PI/2)
    if(!impact)return
    for(const player of players){
      if(!player.alive||this.hit.has(player))continue
      const {x,y}=player.position
      if(x<area.x||x>area.x+area.width||y<area.y||y>area.y+area.height||!clearPath(origin,player.position,0,this.collision))continue
      if(player.hurt(18,time,'environment')>0){this.hit.add(player);this.record()}
    }
  }
}
