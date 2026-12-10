import Phaser from 'phaser'
import type { CandyBody } from '../content/candy/bestiary.ts'
import type { DungeonMap, Point } from '../content/maps/types.ts'
import { actorDepth } from './animation.ts'
import { compileFrameTimeline, candidateFrame, candidatePhaseFrame } from './candidate-timing.ts'
import manifest from '../../art-reference/candy-092/candidates-I01/manifest.json'
import j01 from '../../art-reference/candy-092/candidates-J01/manifest.json'

const urls = import.meta.glob<string>([
  '/art-reference/candy-092/candidates-D01/assets/bestiary/*.{png,json}',
  '/art-reference/candy-092/candidates-I01/*.{png,json}',
  '/art-reference/candy-092/candidates-J01/{clips,variants}/*.{png,json}',
  '/art-reference/candy-092/candidates-K01/interactives/*.{png,json}',
],{ eager:true,import:'default',query:'?url' })
const base='/art-reference/candy-092/candidates-'
const loaded=new WeakSet<Phaser.Textures.Texture>()
const states = manifest.enemies
type AnimatedBody = CandyBody | 'golem-caramelizado'
const caramelizedSource = j01.contents.variants['golem-caramelizado']
// J01's variant manifest retained the I01 source names. The variant atlas
// renamed the body, but not the pose, frame number, timing or pivot.
const caramelizedFrames = new Map(Object.entries(caramelizedSource.clips)
  .map(([pose, clip]) => [pose, clip.frames.map(frame =>
    frame.replace(/^golem-chocolate\//, 'golem-caramelizado/'))]))

const attacksByBody = new Map<AnimatedBody,{key:string;resource:string;frames:number;pivot:readonly number[];cell:number;frameMs:readonly number[]}>()
for (const clip of j01.contents.attacks) {
  attacksByBody.set(clip.id as AnimatedBody,{...clip,key:'candy-attack-'+clip.id,resource:'J01/'+clip.image.slice(0,-4)})
}

function tex(scene: Phaser.Scene,key:string) {
  if(!scene.textures.exists(key))return
  const t=scene.textures.get(key)
  if(!loaded.has(t)){t.setFilter(Phaser.Textures.FilterMode.NEAREST);loaded.add(t)}
  return t
}
export function preloadCandy(scene:Phaser.Scene,map:DungeonMap) {
  function atlas(key:string,asset:string) {
    if(scene.textures.exists(key))return
    const png=urls[base+asset+'.png'], data=urls[base+asset+'.json']
    if(png&&data)scene.load.atlas(key,png,data)
  }
  atlas('candy-bestiary','D01/assets/bestiary/bestiario-candidato')
  atlas('candy-interactives','K01/interactives/states')
  const ids = new Set<AnimatedBody>(['gominola','mago-donut','chaman-piruleta','unicornio-malvado'])
  if(map.encounters.some(e=>e.boss?.appearance==='nightmare-king')) ids.add('rey-pesadillas-dulces')
  if(map.encounters.some(e=>e.boss?.appearance==='chocolate-golem-molten')) ids.add('golem-chocolate')
  if(map.encounters.some(e=>e.boss?.appearance==='chocolate-golem-caramel')) ids.add('golem-caramelizado')
  for(const id of ids){
    atlas('candy-body-'+id,id==='golem-caramelizado'?'J01/variants/'+id:'I01/'+id)
    const attack=attacksByBody.get(id)
    if(attack)atlas(attack.key,attack.resource)
  }
}
export function candyImage(scene:Phaser.Scene,point:Point,key:'interactives',frame:string,size:number) {
  const texture=tex(scene,'candy-'+key)
  if(!texture?.has(frame))return
  const img=scene.add.image(point.x,point.y,texture.key,frame)
  if(key==='interactives')img.setOrigin(.5,.875)
  return img.setDisplaySize(size,size*img.height/img.width)
}

export type CandyPoseSlice = 'warning'|'active'|'recovery'
const phaseFrames:Readonly<Record<CandyPoseSlice,readonly [number,number]>> = {warning:[0,2],active:[2,4],recovery:[4,6]}
type Pose = 'idle'|'move'|'hurt'|'death'|'attack'
const compiled = new Map<string,ReturnType<typeof compileFrameTimeline>>()
const attackNames = new Map<string,readonly string[]>()
export class CandyView {
  private image?: Phaser.GameObjects.Image
  constructor(private scene:Phaser.Scene,private id:AnimatedBody,private boss:boolean){}
  draw(at:Point,pose:Pose,elapsed:number,facing:number,duration?:number,phase?:CandyPoseSlice):boolean {
    const source=this.id==='golem-caramelizado'?caramelizedSource:states[this.id]
    let key='candy-body-'+this.id, pivot:readonly number[]=source.pivot, cell=source.cell, frame='', frameMs:readonly number[]
    const attack=pose==='attack'?attacksByBody.get(this.id):undefined
    if(attack && this.scene.textures.exists(attack.key)){
      key=attack.key;pivot=attack.pivot;cell=attack.cell;frameMs=attack.frameMs
      let names=attackNames.get(key)
      if(!names){names=this.scene.textures.get(key).getFrameNames().sort();attackNames.set(key,names)}
      const timeline=this.timeline(key,frameMs)
      const slice=phase&&phaseFrames[phase]
      frame=names[slice&&duration
        ? candidatePhaseFrame(timeline,elapsed,duration,slice[0],slice[1])
        : candidateFrame(timeline,elapsed*(duration?timeline.duration/duration:1),false)]??''
    } else {
      const state=pose==='attack'?'idle':pose
      const clip=source.clips[state]
      const timeline=this.timeline(key+'-'+state,clip.frameMs)
      const frames=this.id==='golem-caramelizado'?caramelizedFrames.get(state):clip.frames
      frame=frames?.[candidateFrame(timeline,elapsed,clip.loop)]??''
    }
    let body=tex(this.scene,key)
    if(!body?.has(frame)){
      body=tex(this.scene,'candy-bestiary')
      frame=(this.id==='golem-caramelizado'?'golem-chocolate':this.id)+'/idle/candidate/00'
      pivot=[.5,.8];cell=1
    }
    if(!body?.has(frame)){this.hide();return false}
    const size=this.boss?150:96
    this.image ??= this.scene.add.image(at.x,at.y,body.key,frame)
    if(this.image.texture.key!==body.key || this.image.frame.name!==frame)this.image.setTexture(body.key,frame)
    const depth=actorDepth(at.y)
    if(this.image.depth!==depth)this.image.setDepth(depth)
    this.image.setDisplaySize(size,size).setOrigin(pivot[0]!/cell,pivot[1]!/cell)
      .setPosition(at.x,at.y+8).setFlipX(facing<0).setVisible(true)
    return true
  }
  private timeline(key:string,ms:readonly number[]) {
    let v=compiled.get(key)
    if(!v){v=compileFrameTimeline(ms);compiled.set(key,v)}
    return v
  }
  hide(){this.image?.setVisible(false)}
  destroy(){this.image?.destroy()}
}
