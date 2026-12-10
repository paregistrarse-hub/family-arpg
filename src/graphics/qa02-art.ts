import type Phaser from 'phaser'
import type { Skill } from '../content/combat.ts'
import { QA02_CLIPS } from './qa02-clips.ts'

type Point = { x: number; y: number }
type G = Phaser.GameObjects.Graphics
type ClipId = keyof typeof QA02_CLIPS
const key = (role: string) => 'qa02-' + role
const reduce = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const TAU = Math.PI * 2
// Artwork is presentation-only. Timings and destinations belong to Skills.
export function preloadQa02(scene: Phaser.Scene, roles: readonly string[]): void {
  for (const role of new Set(roles)) {
    if (!['warrior','archer','mage','summoner'].includes(role) || scene.textures.exists(key(role))) continue
    const base = new URL(`art/shared/qa02/${role}`, document.baseURI).href
    scene.load.atlas(key(role), base + '.png', base + '.json')
  }
}
function sprite(scene: Phaser.Scene, id: ClipId, at: Point, scale: number, heading = 0, depth = 4.85) {
  const c = QA02_CLIPS[id], k = key(c.role)
  if (!scene.textures.exists(k)) return
  const tex = scene.textures.get(k)
  if (!c.frames.every(f => tex.has(f))) return
  // FilterMode.NEAREST = 1 (Phaser 3.90); do not change another atlas.
  tex.setFilter(1)
  return scene.add.image(at.x, at.y, k, c.frames[0]).setOrigin(c.pivot[0], c.pivot[1])
    .setScale(scale).setRotation(heading).setAlpha(c.alpha).setDepth(depth).setName('qa02:' + id)
}
export function qa02Burst(scene: Phaser.Scene, id: ClipId, at: Point, scale: number, duration: number, heading = 0): boolean {
  const image = sprite(scene,id,at,scale,heading)
  if (!image) return false
  const c = QA02_CLIPS[id]
  if (reduce()) {
    image.setFrame(c.frames[Math.min(2,c.frames.length-1)]!)
    scene.tweens.add({targets:image,alpha:0,duration,onComplete:()=>image.destroy()})
  } else {
    scene.tweens.addCounter({from:0,to:c.frames.length-.001,duration,onUpdate:tween=>{
      const frame = c.frames[Math.min(c.frames.length-1,Math.floor(tween.getValue()!))]!
      if(image.frame.name!==frame)image.setFrame(frame)
    },onComplete:()=>image.destroy()})
  }
  return true
}
const FLIGHT = { 'spectral-arrow':['spectral-arrow-flight',.83], 'arcane-orb':['arcane-orb-flight',.54], 'wandering-souls':['wandering-souls-flight',.65] } as const
export function qa02Flight(scene: Phaser.Scene, skill: Skill, at: Point, heading: number, started: number) {
  if (!Object.hasOwn(FLIGHT,skill.id)) return
  const [id,scale] = FLIGHT[skill.id as keyof typeof FLIGHT], c=QA02_CLIPS[id]
  const image=sprite(scene,id,at,scale,heading,5)
  if(!image)return
  const still=reduce()
  return {move(position:Point,time:number){image.setPosition(position.x,position.y);const i=still?0:Math.floor(Math.max(0,time-started)/c.frameMs)%c.frames.length;const f=c.frames[i]!;if(image.frame.name!==f)image.setFrame(f)},destroy(){image.destroy()}}
}
export function qa02BoltHit(scene: Phaser.Scene, skill: Skill, at: Point): boolean {
  if(skill.id==='spectral-arrow')return qa02Burst(scene,'spectral-arrow-hit',at,.40,190)
  if(skill.id==='wandering-souls')return qa02Burst(scene,'wandering-souls-hit',at,.40,190)
  // Arcane orb's splash is already drawn by impact(), avoid a duplicate impact.
  if(skill.id==='arcane-orb'&&scene.textures.exists(key('mage'))) {
    const tex=scene.textures.get(key('mage'));return QA02_CLIPS['arcane-orb-impact'].frames.every(f=>tex.has(f))
  }
  return false
}
export function allyColor(skill: Skill): number {
  // Visual-only distinction from the orange hostile meteors.
  return skill.id==='meteor-shower'||skill.id==='arcane-orb'?0xbda1ff:skill.id==='steel-fury'?0x9bd5f7:skill.color
}
function arc(g:G,x:number,y:number,r:number,a:number,b:number):void {g.beginPath().arc(x,y,r,a,b).strokePath()}
export function allySegments(g:G,x:number,y:number,r:number,color:number,count=4,alpha=.72,width=2):void {
  if (!(r>0)) return
  // Empty centre and discontinuous perimeter; always at the authoritative radius.
  g.lineStyle(width,color,alpha)
  for(let i=0;i<count;i++){const a=i*TAU/count;arc(g,x,y,r,a+.13*TAU/count,a+.70*TAU/count)}
}
export function qa02Mark(g:G,at:Point,skill:Skill):void {
  const r=skill.radius!,c=allyColor(skill),count=skill.shape==='rain'?6:4
  g.setDepth(2).setName('qa02:ally-mark')
  allySegments(g,at.x,at.y,r,c,count,.76,2)
  if(skill.shape==='rain'){
    g.lineStyle(2,c,.66)
    for(const x of [-7,7])g.lineBetween(at.x+x-3,at.y-6,at.x+x+2,at.y+4)
  }else if(skill.id==='meteor-shower'){
    g.lineStyle(2,c,.74).strokePoints([{x:at.x,y:at.y-7},{x:at.x+7,y:at.y},{x:at.x,y:at.y+7},{x:at.x-7,y:at.y}],true)
  }
}
export function qa02Sweep(scene:Phaser.Scene,skill:Skill,at:Point,heading:number):boolean {
  if(skill.id==='crushing-blow')return qa02Burst(scene,'crushing-blow-fracture',at,skill.range/68,245,heading)
  if(skill.id==='steel-fury')return qa02Burst(scene,'steel-fury-cast',at,skill.range/68,245)
  return false
}
export function qa02AreaBurst(scene:Phaser.Scene,skill:Skill,at:Point):boolean {
  const scale=skill.radius!/68
  if(skill.id==='arrow-storm')return qa02Burst(scene,'arrow-storm-volley',at,scale,280)
  if(skill.id==='arcane-orb')return qa02Burst(scene,'arcane-orb-impact',at,scale,250)
  if(skill.id==='meteor-shower')return qa02Burst(scene,'meteor-shower-impact',at,scale,320)
  return false
}
export function qa02FallbackImpact(g:G,skill:Skill):void {
  const r=skill.radius!,c=allyColor(skill)
  g.setName('qa02:ally-impact')
  allySegments(g,0,0,r,c,skill.shape==='rain'?6:4,.64,2)
  g.lineStyle(2,c,.8)
  // Six local strokes instead of multiple complete rings and opaque fill.
  for(let i=0;i<6;i++){
    const a=TAU*i/6,x=Math.cos(a)*r*.58,y=Math.sin(a)*r*.58
    if(skill.shape==='rain')g.lineBetween(x-6,y-12,x+3,y+3)
    else g.lineBetween(x,y,x+Math.cos(a)*r*.18,y+Math.sin(a)*r*.18)
  }
}
// Meteor approach follows the real scheduled impact. No independent timer or extra damage.
export function qa02Meteor(scene:Phaser.Scene,at:Point,remaining:number,prior?:Phaser.GameObjects.Image) {
  if(reduce()||remaining>220||remaining<=0){prior?.destroy();return undefined}
  const t=1-remaining/220
  const p={x:at.x-65*(1-t),y:at.y-110*(1-t)}
  const image=prior??sprite(scene,'meteor-shower-fall',p,.80,0,4.9)
  if(!image)return
  const frames=QA02_CLIPS['meteor-shower-fall'].frames
  image.setPosition(p.x,p.y).setFrame(frames[Math.min(frames.length-1,Math.floor(t*frames.length))]!)
  return image
}
// Hostile contours: never paint a large opaque fill above heroes. Reuse the same geometry/state.
export function qa02ThreatLayer(scene:Phaser.Scene):G {return scene.add.graphics().setName('qa02:hostile-contour').setDepth(6)}
export function qa02Threat(g:G,color:number,active:boolean,shape:(g:G)=>void):void {
  g.lineStyle(active?7:6,0x211522,.94);shape(g)
  g.lineStyle(active?3:2.5,color,1);shape(g)
}
export function qa02Lane(g:G,from:Point,to:Point,r:number,rounded=true):void {
  const a=Math.atan2(to.y-from.y,to.x-from.x),dx=to.x-from.x,dy=to.y-from.y
  if(dx===0&&dy===0){if(rounded)g.strokeCircle(from.x,from.y,r);return}
  const nx=-Math.sin(a)*r,ny=Math.cos(a)*r
  if(!rounded){g.strokePoints([{x:from.x+nx,y:from.y+ny},{x:to.x+nx,y:to.y+ny},{x:to.x-nx,y:to.y-ny},{x:from.x-nx,y:from.y-ny}],true);return}
  g.lineBetween(from.x+nx,from.y+ny,to.x+nx,to.y+ny).lineBetween(from.x-nx,from.y-ny,to.x-nx,to.y-ny)
  arc(g,to.x,to.y,r,a-Math.PI/2,a+Math.PI/2);arc(g,from.x,from.y,r,a+Math.PI/2,a+3*Math.PI/2)
}
