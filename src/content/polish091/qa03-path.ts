import { detailOpen, type DetailGeometry, type DetailLookup } from './terrain.ts'
import type { Point, Rectangle } from '../maps/types.ts'

/** One padded, low-resolution opacity field per immutable chunk; neighboring chunks share samples. */
export function paintQa03Path(ctx: CanvasRenderingContext2D, g: DetailGeometry, frames: DetailLookup,
  startX: number, startY: number, cols: number, rows: number, side: number,
  paths: readonly (readonly Point[])[], kind: 'silk' | 'oasis', hazards: readonly Rectangle[]): boolean {
  const silk = kind === 'silk', id = silk ? 'qa03/forest-silk/path/' : 'qa03/oasis/path/'
  const materials = [frames(id + 0), frames(id + 1)]
  if (!materials[0] || !materials[1]) return false
  const scale = side / g.tileSize
  const segments = paths.flatMap(route => route.slice(1).map((b, i) => {
    const a = route[i]!, dx = (b.x-a.x)*scale, dy = (b.y-a.y)*scale
    return {x:a.x*scale,y:a.y*scale,dx,dy,length2:dx*dx+dy*dy || 1}
  }))
  if (!segments.length) return false
  const mask = document.createElement('canvas'), layer = document.createElement('canvas')
  mask.width = cols*8+2; mask.height = rows*8+2
  layer.width = cols*side; layer.height = rows*side
  const m = mask.getContext('2d'), output = layer.getContext('2d')
  if (!m || !output) return false
  const image = m.createImageData(mask.width,mask.height)
  const step = side / 8, core = silk ? .38 : .60, edge = silk ? .72 : 1.05
  for (let y=0;y<mask.height;y++) for (let x=0;x<mask.width;x++) {
    const wx=startX*side+(x-.5)*step, wy=startY*side+(y-.5)*step
    const wobble = Math.sin(wx/(side*1.52)+wy/(side*2.7))*side*(silk?.06:.10)
    let dist2 = Infinity
    for (const s of segments) {
      const px=wx-s.x, py=wy+wobble-s.y
      const t=Math.max(0,Math.min(1,(px*s.dx+py*s.dy)/s.length2))
      dist2=Math.min(dist2,(px-t*s.dx)**2+(py-t*s.dy)**2)
    }
    const a=Math.max(0,Math.min(1,(edge-Math.sqrt(dist2)/side)/(edge-core)))
    image.data[(y*mask.width+x)*4+3]=Math.round(255*a*a*(3-2*a)*(silk?.72:.67))
  }
  m.putImageData(image,0,0)
  output.imageSmoothingEnabled=false
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){
    const col=x+startX,row=y+startY
    if(!detailOpen(g,col,row)) continue
    const n=(Math.imul(col+41,73856093)^Math.imul(row+71,19349663))>>>0
    const f=materials[(n^(n>>>9))&1]!
    output.drawImage(f.image,f.x,f.y,f.width,f.height,x*side,y*side,side,side)
  }
  output.globalCompositeOperation='destination-in'
  output.imageSmoothingEnabled=true
  output.drawImage(mask,-step,-step,layer.width+2*step,layer.height+2*step)
  for(const {x,y,width,height} of hazards) output.clearRect((x-width/2)*scale-startX*side,
    (y-height/2)*scale-startY*side,width*scale,height*scale)
  ctx.drawImage(layer,startX*side,startY*side)
  mask.width=mask.height=layer.width=layer.height=0
  return true
}
