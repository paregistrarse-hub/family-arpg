/** Water-only frame repairs, applied once at texture load.
 * Full-body source poses retain armour, crown, staff and limbs; no new assets
 * or changes to the manifest cell, pivot, FPS or scale. */
type Repair = { frame:number; source:number; angle:number; sy:number; dx?:number; shade?:number }
const fall = (source:number, direction=1):Repair[] =>
  [0,1,2,3,4,5].map(i=>({frame:18+i,source,
    angle:direction*[0,.12,.27,.43,.57,.67][i]!,
    sy:[1,1,.96,.89,.83,.78][i]!,shade:[0,0,.03,.07,.11,.14][i]!}))
const lean=(frames:number[],sources:number[],angles:number[]):Repair[] =>
  frames.map((frame,i)=>({frame,source:sources[i%sources.length]!,angle:angles[i%angles.length]!,sy:1,dx:i%2?2:0}))
const repairs:Readonly<Record<string,readonly Repair[]>>={
  axolotl:[...lean([15,16],[12,13],[.12,.18]),...fall(0)],
  archerfish:fall(6),
  'jelly-shaman':[...lean([13,14,15,16],[0,1,2,3],[-.08,-.13,.07,.12]),...fall(0)],
  crab:[...lean([6,7,8,9,10,11,13,14,15,16],[0,1,2,3,4,5],[.04,-.04,.06,-.06]),...fall(0)],
  jellyling:fall(0,-1),
  'crab-captain':[...lean([6,7,8,9,10,11,13,14,15,16],[0,1,2,3,4,5],[.04,-.04,.06,-.06]),...fall(0)],
  shark:[{frame:19,source:0,angle:.16,sy:1}],
}
/** Copy authored full-body art into repaired cells. The scratch area is deliberately
 * larger than the cell; measure alpha before fitting so no extremity is clipped. */
export function repairWaterSheet(id:string,source:CanvasImageSource,w:number,h:number):HTMLCanvasElement|undefined {
  const plan=repairs[id]
  if(!plan)return
  const out=document.createElement('canvas');out.width=w*6;out.height=h*4
  const g=out.getContext('2d')
  const scratch=document.createElement('canvas');scratch.width=w*3;scratch.height=h*3
  const ctx=scratch.getContext('2d',{willReadFrequently:true})
  const base=document.createElement('canvas');base.width=w;base.height=h
  const b=base.getContext('2d',{willReadFrequently:true})
  if(!g||!ctx||!b)return
  g.imageSmoothingEnabled=false;ctx.imageSmoothingEnabled=false;b.imageSmoothingEnabled=false
  g.drawImage(source,0,0)
  function bounds(c:CanvasRenderingContext2D,width:number,height:number){
    const data=c.getImageData(0,0,width,height).data
    let l=width,r=-1,t=height,d=-1
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]!>0){
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);d=Math.max(d,y)
    }
    return {l,r,t,d,width:r-l+1,height:d-t+1}
  }
  for(const p of plan){
    b.clearRect(0,0,w,h)
    b.drawImage(source,(p.source%6)*w,Math.floor(p.source/6)*h,w,h,0,0,w,h)
    const original=bounds(b,w,h)
    if(original.width<=0||original.height<=0)continue
    ctx.clearRect(0,0,scratch.width,scratch.height)
    ctx.save();ctx.translate(w*1.5,h*1.5);ctx.rotate(p.angle);ctx.scale(1,p.sy)
    ctx.drawImage(base,-(original.l+original.r+1)/2,-(original.t+original.d+1)/2)
    ctx.restore()
    if(p.shade){ctx.save();ctx.globalCompositeOperation='source-atop';ctx.fillStyle='rgba(20,25,48,'+p.shade+')';ctx.fillRect(0,0,scratch.width,scratch.height);ctx.restore()}
    const a=bounds(ctx,scratch.width,scratch.height)
    if(a.width<=0||a.height<=0)continue
    const scale=Math.min(1,(w-4)/a.width,(h-4)/a.height)
    const dw=Math.max(1,Math.floor(a.width*scale)),dh=Math.max(1,Math.floor(a.height*scale))
    const x=Math.max(2,Math.min(w-2-dw,Math.round((original.l+original.r+1-dw)/2+(p.dx??0))))
    const y=Math.max(2,Math.min(h-2-dh,original.d+1-dh))
    const ox=(p.frame%6)*w,oy=Math.floor(p.frame/6)*h
    g.clearRect(ox,oy,w,h)
    g.drawImage(scratch,a.l,a.t,a.width,a.height,ox+x,oy+y,dw,dh)
  }
  return out
}
export function waterRepairFrames(id:string):readonly number[]{return repairs[id]?.map(p=>p.frame)??[]}
