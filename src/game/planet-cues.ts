import { hostileLane, magicBloom } from '../graphics/combat-magic.ts'
import { sound as sharedSound } from '../audio/game-audio.ts'
import Phaser from 'phaser'
import type { Point } from '../content/maps/types.ts'
import { clearPath,clipPath, type CollisionMap } from './arena.ts'
import { threatContour,threatContourLayer } from './prehistoric-threat-art.ts'
export type PlanetArea = { center:Point; radius:number } | { from:Point; to:Point; width:number }

export function planetLane(from:Point,to:Point,width:number,map:CollisionMap):PlanetArea{
  return {from,to:clipPath(from,to,width,map),width}
}
const laneMath=(from:Point,to:Point)=>{
  const dx=to.x-from.x,dy=to.y-from.y
  const length=Math.hypot(dx,dy)
  if (!length) return { x: 0, y: 0, length: 0 }
  return {x:dx/length,y:dy/length,length}
}
export function planetContains(at:Point,area:PlanetArea,map:CollisionMap){
  if('center' in area)return Math.hypot(at.x-area.center.x,at.y-area.center.y)<=area.radius &&
    clearPath(area.center,at,0,map)
  const {x,y,length}=laneMath(area.from,area.to)
  // A wall may clip the whole lane. A zero direction projects every point to (0,0).
  if (!length) return false
  const dx=at.x-area.from.x,dy=at.y-area.from.y
  const along=dx*x+dy*y
  return along>=0&&along<=length&&Math.abs(dx*y-dy*x)<=area.width&&clearPath(area.from,at,0,map)
}
export class PlanetCue{
  private readonly outlines:Phaser.GameObjects.Graphics
  private readonly fill:Phaser.GameObjects.Graphics
  private readonly icon:Phaser.GameObjects.Image
  constructor(private readonly scene:Phaser.Scene){
    this.outlines=threatContourLayer(scene);this.fill=scene.add.graphics().setDepth(-.15)
    this.icon=scene.add.image(0,0,'__WHITE').setDepth(-.12).setVisible(false)
  }
  clear(){this.outlines.clear();this.fill.clear();this.icon.setVisible(false)}
  sound(id:string,cue:'warning'|'impact'){
    const key='planet-fx-'+id+'-'+cue
    if(!this.scene.cache.audio.exists(key)){sharedSound(`planet-${id}-${cue}`,{priority:cue==='warning'?4:2,gain:cue==='warning'?.61:.36,cooldownMs:180});return}
    if(this.scene.sound.get('planet-pilot-music')?.isPlaying&&this.scene.cache.audio.exists(key))
      this.scene.sound.play(key,{volume:cue==='warning'?.51:.32})
  }
  draw(id:string, areas:readonly PlanetArea[], impact:boolean, damaging:boolean, fraction:number){
    this.clear()
    const c=damaging?(impact?0xff654b:0xffd06a):0xbd8bff
    for(const a of areas){
      if('center' in a){
        this.fill.fillStyle(c,impact?.34:.12).fillCircle(a.center.x,a.center.y,a.radius)
        if (impact && damaging) magicBloom(this.fill,a.center,a.radius,id.includes('meteor')?'ember':'plasma',.72)
        threatContour(this.outlines,c,impact,g=>g.strokeCircle(a.center.x,a.center.y,a.radius))
      }else{
        const {x,y,length}=laneMath(a.from,a.to)
        if(!length)continue
        const offset={x:-y*a.width,y:x*a.width}
        const corners=[
          {x:a.from.x+offset.x,y:a.from.y+offset.y},{x:a.to.x+offset.x,y:a.to.y+offset.y},
          {x:a.to.x-offset.x,y:a.to.y-offset.y},{x:a.from.x-offset.x,y:a.from.y-offset.y},
        ]
        this.fill.fillStyle(c,impact?.34:.12).fillPoints(corners,true)
        if (impact && damaging && length > 0) hostileLane(this.fill,a.from,a.to,a.width,id.includes('laser')?'ice':'plasma')
        threatContour(this.outlines,c,impact,g=>g.strokePoints(corners,true))
      }
    }
    const a=areas.find(area=>'center' in area||laneMath(area.from,area.to).length>0),key='planet-fx-'+id
    if(!a||!this.scene.textures.exists(key))return
    const frame=(impact?'impact':'warning')+'/'+String(Math.max(0,Math.min(5,Math.floor(fraction*6)))).padStart(2,'0')
    if (!this.scene.textures.get(key).has(frame)) return
    const pos='center' in a?a.center:{x:(a.from.x+a.to.x)/2,y:(a.from.y+a.to.y)/2}
    this.icon.setTexture(key,frame).setPosition(pos.x,pos.y).setDisplaySize(64,64).setAlpha(.68).setVisible(true)
  }
  destroy(){this.outlines.destroy();this.fill.destroy();this.icon.destroy()}
}
