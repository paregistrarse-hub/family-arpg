import type { Point, Rectangle } from '../maps/types.ts'
import type { DetailGeometry, DetailLookup } from '../polish091/terrain.ts'

export type DesertRouteStyle = 'necropolis' | 'hive' | 'temple'
export interface DesertPolish {
  style?: DesertRouteStyle
  hazards: readonly Rectangle[]
  landmarks: readonly Point[]
}
const palette = {
  necropolis: { r: 201, g: 171, b: 125, relief: 'scarab-relief' },
  hive: { r: 183, g: 138, b: 95, relief: 'skeleton-ribs' },
  temple: { r: 205, g: 182, b: 138, relief: 'scarab-relief' },
} as const

/** Visual only: clip to the current geometry, exclude actual hazard footprints,
 * and sample in world coordinates so adjacent immutable chunks agree. */
export function paintDesertRoute(ctx: CanvasRenderingContext2D, g: DetailGeometry,
  frames: DetailLookup, startX: number, startY: number, cols: number, rows: number,
  side: number, paths: readonly (readonly Point[])[], polish: DesertPolish): boolean {
  if (!polish.style) return false
  const colors = palette[polish.style], scale = side / g.tileSize
  const inside = (x:number,y:number,r:readonly number[]) =>
    x >= r[0]! && x < r[0]!+r[2]! && y >= r[1]! && y < r[1]!+r[3]!
  const open = (x:number,y:number) => g.walkable.some(r=>inside(x,y,r)) && !g.obstacles.some(r=>inside(x,y,r))
  const segments = paths.flatMap(route => route.slice(1).map((b,i) => {
    const a=route[i]!, dx=(b.x-a.x)*scale, dy=(b.y-a.y)*scale
    return {x:a.x*scale,y:a.y*scale,dx,dy,length2:dx*dx+dy*dy||1}
  }))
  if (!segments.length) return false
  const mask=document.createElement('canvas'), layer=document.createElement('canvas')
  mask.width=cols*8+2; mask.height=rows*8+2
  layer.width=cols*side; layer.height=rows*side
  const m=mask.getContext('2d'), out=layer.getContext('2d')
  if(!m||!out) return false
  const pixels=m.createImageData(mask.width,mask.height), step=side/8
  for(let y=0;y<mask.height;y++) for(let x=0;x<mask.width;x++){
    const wx=startX*side+(x-.5)*step, wy=startY*side+(y-.5)*step
    const sway=Math.sin(wx/(side*1.52)+wy/(side*2.7))*side*.09
    let dist2=Infinity
    for(const s of segments){
      const px=wx-s.x, py=wy+sway-s.y
      const t=Math.max(0,Math.min(1,(px*s.dx+py*s.dy)/s.length2))
      dist2=Math.min(dist2,(px-t*s.dx)**2+(py-t*s.dy)**2)
    }
    const a=Math.max(0,Math.min(1,(1.08-Math.sqrt(dist2)/side)/.65))
    const offset=(y*mask.width+x)*4
    pixels.data[offset]=colors.r; pixels.data[offset+1]=colors.g; pixels.data[offset+2]=colors.b
    pixels.data[offset+3]=Math.round(255*a*a*(3-2*a)*.28)
  }
  m.putImageData(pixels,0,0)
  const clip=new Path2D()
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++)
    if(open(x+startX,y+startY)) clip.rect(x*side,y*side,side,side)
  out.save(); out.clip(clip); out.imageSmoothingEnabled=true
  out.drawImage(mask,-step,-step,layer.width+2*step,layer.height+2*step)
  // Low profile reliefs are floor decoration only, never new colliders or interactives.
  out.imageSmoothingEnabled=false
  const f=frames(colors.relief)
  if(f) for(const at of polish.landmarks){
    if(!open(Math.floor(at.x/g.tileSize),Math.floor(at.y/g.tileSize))) continue
    const x=at.x*scale-startX*side,y=at.y*scale-startY*side
    const factor=Math.min(side*.57/f.width,side*.30/f.height)
    const w=f.width*factor,h=f.height*factor
    out.globalAlpha=.58
    out.drawImage(f.image,f.x,f.y,f.width,f.height,x-w/2,y-h/2,w,h)
    out.globalAlpha=1
  }
  out.restore()
  for(const {x,y,width,height} of polish.hazards) out.clearRect(
    (x-width/2)*scale-startX*side,(y-height/2)*scale-startY*side,width*scale,height*scale)
  ctx.drawImage(layer,startX*side,startY*side)
  mask.width=mask.height=layer.width=layer.height=0
  return true
}
