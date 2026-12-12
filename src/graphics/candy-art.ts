import Phaser from 'phaser'
import type { CandyBody } from '../content/candy/bestiary.ts'
import type { DungeonMap, Point } from '../content/maps/types.ts'
import { actorDepth } from './animation.ts'
import { candyGateLayout } from '../content/candy/presentation.ts'
import type { Rectangle } from '../content/maps/types.ts'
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

/** The J01 attack cells contain extra transparent padding for effects, not larger bodies.
 * Preserve the I01 pixel-to-world ratio, including the neutral entry/exit poses. */
export function candyDisplaySize(id:AnimatedBody,bodyCell:number,poseCell:number,boss:boolean):number {
  const size=id==='rey-pesadillas-dulces'?240:id==='unicornio-malvado'?116:boss?150:96
  return id==='gominola'?size:size*poseCell/bodyCell
}

/** Palette swap once per source texture; all poses and original alpha are retained. */
function chocolateTexture(scene:Phaser.Scene,source:Phaser.Textures.Texture,white:boolean) {
  const key=source.key+(white?'-white-chocolate':'-dark-chocolate')
  if(scene.textures.exists(key))return tex(scene,key)
  try {
    const original=source.getSourceImage() as HTMLImageElement|HTMLCanvasElement
    const canvas=document.createElement('canvas')
    canvas.width=original.width;canvas.height=original.height
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    if(!ctx)return source
    ctx.drawImage(original,0,0)
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),d=pixels.data
    for(let i=0;i<d.length;i+=4){
      if(!d[i+3])continue
      const r=d[i]!,g=d[i+1]!,b=d[i+2]!,l=(.299*r+.587*g+.114*b)/255
      // Keep molten fissures and eyes warm; remap solid chocolate and highlights.
      if(r>215&&g>95&&g<r*.93&&b<g*.56)continue
      if(white){
        const t=Math.min(1,Math.pow(l,.66)*1.12)
        d[i]=Math.round(75+180*t);d[i+1]=Math.round(55+192*t);d[i+2]=Math.round(48+177*t)
      }else{
        d[i]=Math.round(r*.68);d[i+1]=Math.round(g*.60);d[i+2]=Math.round(b*.67)
      }
    }
    ctx.putImageData(pixels,0,0)
    const texture=scene.textures.addCanvas(key,canvas)
    if(!texture)return source
    for(const name of source.getFrameNames()){
      const frame=source.get(name)
      texture.add(name,0,frame.cutX,frame.cutY,frame.cutWidth,frame.cutHeight)
    }
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
    return texture
  }catch{
    if(scene.textures.exists(key))scene.textures.remove(key)
    return source
  }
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
    if(this.id==='golem-chocolate'||this.id==='golem-caramelizado')body=chocolateTexture(this.scene,body,this.id==='golem-caramelizado')??body
    const size=candyDisplaySize(this.id,source.cell,cell===1?source.cell:cell,this.boss)
    this.image ??= this.scene.add.image(at.x,at.y,body.key,frame)
    if(this.image.texture.key!==body.key || this.image.frame.name!==frame)this.image.setTexture(body.key,frame)
    const depth=actorDepth(at.y)
    if(this.image.depth!==depth)this.image.setDepth(depth)
    this.image.setDisplaySize(size,size).setOrigin(facing<0?1-pivot[0]!/cell:pivot[0]!/cell,pivot[1]!/cell)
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


/** Candy barricade, drawn top-down to fit either corridor orientation without warping an atlas. */
export function candyGate(scene:Phaser.Scene,gate:Rectangle,closed=true) {
  const {x,y,rotation,length,depth,count,span,rail}=candyGateLayout(gate)
  const g=scene.add.graphics({x,y}).setName(closed?'candy-gate':'candy-gate-posts').setRotation(rotation).setDepth(closed?1:-.65)
  const post=Math.min(rail*.38,span*.22)
  if(closed){
    g.fillStyle(0x581b3e,.18).fillRect(-length/2,-depth/2,length,depth)
    g.lineStyle(2,0xf3b5ae,.64).strokeRect(-length/2+1,-depth/2+1,length-2,depth-2)
    g.fillStyle(0x50203f,1).fillRoundedRect(-length/2+3,-rail/2,length-6,rail,9)
    for(let i=0;i<count;i++){
      const left=-length/2+i*span+3,w=span-6
      g.fillStyle(0xb22f66).fillRoundedRect(left,-rail/2+4,w,rail-8,8)
      g.fillStyle(0xe56c93).fillRoundedRect(left+3,-rail/2+7,w-6,rail-14,6)
      for(let j=1;j<5;j++){
        const px=left+w*j/5
        g.lineStyle(2,0x9e315f,.8).lineBetween(px-6,-rail/2+10,px+6,rail/2-10)
      }
      g.lineStyle(3,0xffcf70).strokeRoundedRect(left+1,-rail/2+4,w-2,rail-8,7)
      const cx=left+w/2
      g.fillStyle(0x66203e).fillCircle(cx,0,Math.min(11,rail/5))
      g.fillStyle(0xffeed1).fillCircle(cx,0,Math.min(8,rail/6))
      g.lineStyle(3,0xf14179).beginPath().arc(cx,0,5,0,Math.PI*1.6).strokePath()
    }
  }
  for(const px of [-length/2+post+2,length/2-post-2]){
    g.fillStyle(0x59203c).fillCircle(px,0,post+1)
    g.fillStyle(0xd88032).fillCircle(px,0,post-1)
    g.fillStyle(0xffe6a3).fillCircle(px-2,-2,post*.68)
    g.fillStyle(0xec4778).fillCircle(px,0,post*.4)
  }
  return g
}
