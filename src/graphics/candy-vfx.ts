import Phaser from 'phaser'
import type { Point } from '../content/maps/types.ts'
import manifest from '../../art-reference/candy-092/candidates-K01/manifest.json'
import { candidateFrame, compileFrameTimeline } from './candidate-timing.ts'

const assets = import.meta.glob<string>('/art-reference/candy-092/candidates-K01/vfx/*.{png,json}', { eager:true,import:'default',query:'?url' })
const path = '/art-reference/candy-092/candidates-K01/'
const filtered = new WeakSet<Phaser.Textures.Texture>()
const clips = new Map<string,{key:string;frames:readonly string[];timeline:ReturnType<typeof compileFrameTimeline>}>()
for(const atlas of manifest.vfx)for(const [id,clip] of Object.entries(atlas.clips))
  clips.set(id,{key:'candy-fx-'+atlas.group,frames:clip.frames,timeline:compileFrameTimeline(clip.frameMs)})

export function preloadCandyVfx(scene:Phaser.Scene) {
  function add(key:string,image:string,data:string){
    const tex=assets[path+image],atlas=assets[path+data]
    if(tex&&atlas&&!scene.textures.exists(key))scene.load.atlas(key,tex,atlas)
  }
  for(const a of manifest.vfx)add('candy-fx-'+a.group,a.image,a.data)
  add('candy-telegraphs',manifest.telegraphs.image,manifest.telegraphs.data)
}
function sprite(scene:Phaser.Scene,key:string,frame:string,point:Point,size:number){
  if(!scene.textures.exists(key))return
  const tex=scene.textures.get(key)
  if(!tex.has(frame))return
  if(!filtered.has(tex)){tex.setFilter(Phaser.Textures.FilterMode.NEAREST);filtered.add(tex)}
  return scene.add.image(point.x,point.y,key,frame).setDisplaySize(size,size).setDepth(3.2)
}
export function candyBurst(scene:Phaser.Scene,id:string,point:Point,size=100,duration=540):void {
  const clip=clips.get(id)
  if(!clip||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const image=sprite(scene,clip.key,clip.frames[0]!,point,size)
  if(!image)return
  scene.tweens.addCounter({from:0,to:clip.timeline.duration,duration,onUpdate:tween=>{
    if(!image.scene)return
    const elapsed=tween.getValue()??0
    const frame=clip.frames[candidateFrame(clip.timeline,elapsed,false)]!
    if(image.frame.name!==frame)image.setFrame(frame)
  },onComplete:()=>image.destroy()})
}
export function candyLoop(scene:Phaser.Scene,id:string,point:Point,size:number) {
  const clip=clips.get(id)
  if(!clip)return
  const image=sprite(scene,clip.key,clip.frames[0]!,point,size)
  if(!image)return
  return {image,setTime(elapsed:number){
    const frame=clip.frames[candidateFrame(clip.timeline,elapsed,true)]!
    if(image.frame.name!==frame)image.setFrame(frame)
  }}
}
export function candyTelegraph(scene:Phaser.Scene,shape:string,point:Point,size:number){
  return sprite(scene,'candy-telegraphs',shape,point,size)?.setDepth(2.45).setAlpha(.38)
}
