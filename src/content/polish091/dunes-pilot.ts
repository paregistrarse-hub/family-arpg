import type { DetailGeometry, DetailLookup } from './terrain.ts'

interface Point { x: number; y: number }
const within = (x: number, y: number, rect: readonly number[]) =>
  x >= rect[0]! && x < rect[0]! + rect[2]! && y >= rect[1]! && y < rect[1]! + rect[3]!
const open = (g: DetailGeometry, x: number, y: number) =>
  g.walkable.some(r => within(x,y,r)) && !g.obstacles.some(r => within(x,y,r))
const hash = (x:number,y:number) => (Math.imul(x+41, 73856093) ^ Math.imul(y+71, 19349663)) >>> 0

/** Candidate for Las dunas del exilio only. Runs once per immutable terrain chunk.
 * Context already translated into world-space texture pixels by drawDetailChunk.
 * All art is decorative and clipped to authoritative walkable cells.
 */
export function paintDunesPilot(ctx: CanvasRenderingContext2D, g: DetailGeometry,
  frames: DetailLookup, startX: number, startY: number, cols: number, rows: number, side: number,
  paths: readonly (readonly Point[])[], landmarks: readonly Point[]): void {
  const scale = side / g.tileSize
  ctx.save()
  const clip = new Path2D()
  for(let y=startY;y<startY+rows;y++) for(let x=startX;x<startX+cols;x++) {
    if(open(g,x,y)) clip.rect(x*side,y*side,side,side)
  }
  ctx.clip(clip)
  // Irregular, world-anchored fields of packed sand / dusty stone; broad and subdued.
  // Include neighboring cells so a gradient never terminates at a chunk edge.
  for(let y=startY-3;y<startY+rows+3;y++) for(let x=startX-3;x<startX+cols+3;x++) {
    if(!open(g,x,y)) continue
    const n=hash(x,y)
    if(n%7!==0) continue
    const cx=(x+.2+(n%5)*.12)*side, cy=(y+.2+((n>>>5)%5)*.12)*side
    const r=side*(1.35+(n%4)*.22)
    const grad=ctx.createRadialGradient(cx,cy,0,cx,cy,r)
    grad.addColorStop(0,n&8?'rgba(105,92,77,.27)':'rgba(237,205,158,.22)')
    grad.addColorStop(.55,n&8?'rgba(105,92,77,.13)':'rgba(237,205,158,.10)')
    grad.addColorStop(1,'rgba(0,0,0,0)')
    ctx.fillStyle=grad;ctx.fillRect(cx-r,cy-r,r*2,r*2)
  }
  // Continuous, world-space material field. Sampling at 8 texels per tile and
  // padding by one sample produces soft shoulders without visible concentric bands.
  // Scratch canvas is not a Phaser texture, and never survives chunk creation.
  const segments: {ax:number;ay:number;bx:number;by:number}[]=[]
  for(const route of paths)for(let i=1;i<route.length;i++) {
    const p=route[i-1]!,q=route[i]!
    segments.push({ax:p.x*scale,ay:p.y*scale,bx:q.x*scale,by:q.y*scale})
  }
  if(segments.length) {
    // The entrance route starts at a checkpoint inside the first chamber, not at a wall.
    // Extend its purely decorative sand trail toward the western map margin.
    const first=segments[0]!
    if(first.bx>first.ax&&Math.abs(first.by-first.ay)<side*.5)segments.unshift({ax:0,ay:first.ay,bx:first.ax,by:first.ay})
    const step=side/8, mask=document.createElement('canvas')
    mask.width=cols*8+2;mask.height=rows*8+2
    const m=mask.getContext('2d')
    if(m){
      const image=m.createImageData(mask.width,mask.height)
      const smooth=(x:number)=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)}
      for(let y=0;y<mask.height;y++)for(let x=0;x<mask.width;x++){
        const wx=startX*side+(x-.5)*step,wy=startY*side+(y-.5)*step
        const wobble=side*(.14*Math.sin(wx/(side*1.52))+.08*Math.sin(wx/(side*.63)+.7))
        let d=Infinity
        for(const {ax,ay,bx,by}of segments){const dx=bx-ax,dy=by-ay;const t=Math.max(0,Math.min(1,((wx-ax)*dx+(wy+wobble-ay)*dy)/(dx*dx+dy*dy||1)));d=Math.min(d,Math.hypot(wx-ax-t*dx,wy+wobble-ay-t*dy))}
        const width=side*(1.20+.13*Math.cos(wx/(side*1.7))+.10*Math.sin(wx/(side*.91)))
        const shoulder=smooth((width+side*.69-d)/(side*.82))
        const core=smooth((width+side*.19-d)/(side*.83))
        const grain=.92+.08*Math.cos(wx/(side*.48)+wy/(side*.92))
        const alpha=core*.41*grain+Math.max(0,shoulder-core)*.10
        const k=(y*mask.width+x)*4
        image.data[k]=Math.round(140+core*86);image.data[k+1]=Math.round(108+core*90);image.data[k+2]=Math.round(78+core*85);image.data[k+3]=Math.round(alpha*255)
      }
      m.putImageData(image,0,0)
      ctx.save();ctx.imageSmoothingEnabled=true
      ctx.drawImage(mask,startX*side-step,startY*side-step,cols*side+2*step,rows*side+2*step)
      ctx.restore()
      mask.width=mask.height=0
    }
  }
  // Dust on the traversable side of true margins. No additional hitboxes.
  for(let y=startY;y<startY+rows;y++) for(let x=startX;x<startX+cols;x++) {
    if(!open(g,x,y)) continue
    const edges=[!open(g,x,y-1),!open(g,x+1,y),!open(g,x,y+1),!open(g,x-1,y)]
    const px=x*side,py=y*side
    for(let edge=0;edge<4;edge++) {
      if(!edges[edge]) continue
      const horizontal=edge===0||edge===2, reverse=edge===1||edge===2
      const ax=horizontal?px:px+(reverse?side:0), ay=horizontal?py+(reverse?side:0):py
      const depth=side*.38, dx=horizontal?0:(reverse?-depth:depth),dy=horizontal?(reverse?-depth:depth):0
      const grad=ctx.createLinearGradient(ax,ay,ax+dx,ay+dy)
      grad.addColorStop(0,'rgba(78,57,43,.32)');grad.addColorStop(.35,'rgba(108,79,53,.15)');grad.addColorStop(1,'rgba(108,79,53,0)')
      ctx.fillStyle=grad
      if(horizontal)ctx.fillRect(px,Math.min(ay,ay+dy),side,depth)
      else ctx.fillRect(Math.min(ax,ax+dx),py,depth,side)
    }
  }
  const stamp=(id:string,x:number,y:number,w:number,h:number,alpha:number)=>{
    const f=frames(id);if(!f)return
    const s=Math.min(w/f.width,h/f.height), ww=f.width*s,hh=f.height*s
    ctx.globalAlpha=alpha;ctx.drawImage(f.image,f.x,f.y,f.width,f.height,x-ww/2,y-hh/2,ww,hh);ctx.globalAlpha=1
  }
  // Muted, low-profile detail near the flanks, not throughout the combat core.
  // Keep the density low and use already-loaded terrain frames.
  for(let y=startY-1;y<=startY+rows;y++) for(let x=startX-1;x<=startX+cols;x++) {
    if(!open(g,x,y))continue
    const n=hash(x+83,y+39);if(n%5!==0)continue
    const cx=(x+.24+(n%5)*.12)*side,cy=(y+.24+((n>>>5)%5)*.12)*side
    const near=paths.some(route=>route.some((p,i)=>{const q=route[i+1];if(!q)return false;const ax=p.x*scale,ay=p.y*scale,dx=(q.x-p.x)*scale,dy=(q.y-p.y)*scale;const t=Math.max(0,Math.min(1,((cx-ax)*dx+(cy-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(cx-ax-t*dx,cy-ay-t*dy)<side*1.25}))
    if(!near)stamp(n&4?'scattered-stones':'sand-ripple',cx,cy,side*.50,side*.23,.47)
  }
  // One readable, partly buried skeleton at the existing first landmark. No glowing ring,
  // new interaction, reward or collider. It must not be mistaken for a chest.
  const first=landmarks[0]
  if(first&&open(g,Math.floor(first.x/g.tileSize),Math.floor(first.y/g.tileSize))) {
    const x=first.x*scale,y=first.y*scale
    const r=side*.76,grad=ctx.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,'rgba(99,84,66,.30)');grad.addColorStop(.7,'rgba(99,84,66,.12)');grad.addColorStop(1,'rgba(99,84,66,0)')
    ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2)
    stamp('skeleton-ribs',x,y,side*1.12,side*.50,.84)
    stamp('scattered-stones',x-side*.43,y+side*.20,side*.40,side*.18,.55)
  }
  ctx.restore()
}
