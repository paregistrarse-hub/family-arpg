/** Elemental defeat at atlas-load time. The creature remains its original art
 * while it breaks into locally sampled fragments; never rotate, mirror or
 * rescale a complete living frame to impersonate a death pose. */
type Style = { kind: 'sand' | 'cloth' | 'stone' | 'water' | 'foam'; cell: number; tint: readonly [number, number, number]; source?: number }
const desert = {
  'ant-soldier': {kind:'sand',cell:3,tint:[217,150,76]},
  scorpion: {kind:'sand',cell:4,tint:[220,158,87]},
  'mummy-priest': {kind:'cloth',cell:6,tint:[217,196,151]},
  'armored-scarab': {kind:'stone',cell:5,tint:[189,150,91]},
  'sand-larva': {kind:'sand',cell:3,tint:[236,185,111]},
  'ant-queen': {kind:'sand',cell:4,tint:[205,136,104]},
  'temple-guardian': {kind:'stone',cell:6,tint:[131,156,151]},
  'eternal-pharaoh': {kind:'cloth',cell:7,tint:[228,181,99]},
} satisfies Record<string, Style>
const water = {
  axolotl: {kind:'foam',cell:3,tint:[117,201,246]},
  archerfish: {kind:'water',cell:3,tint:[139,220,246],source:6},
  'jelly-shaman': {kind:'water',cell:4,tint:[178,175,252]},
  crab: {kind:'foam',cell:4,tint:[119,211,228]},
  jellyling: {kind:'water',cell:3,tint:[156,180,250]},
  'crab-captain': {kind:'foam',cell:5,tint:[159,202,233]},
} satisfies Record<string, Style>

export function enemyDefeatKind(world:string,id:string): Style | undefined {
  const group: Record<string,Style> | undefined = world==='desert'?desert:world==='water'?water:undefined
  return group && Object.hasOwn(group,id) ? group[id] : undefined
}

const seed = (x:number,y:number) => {
  const h=Math.imul(x+41,374761393)+Math.imul(y+101,668265263)|0
  return ((Math.imul(h^(h>>>13),1274126177)^h)>>>0)/4294967296
}

export function paintEnemyDefeat(
  ctx:CanvasRenderingContext2D, width:number,height:number, style:Style,
):void {
  const ii=style.source??0
  // Read once. Nothing mutates frames 0–17.
  const source=ctx.getImageData(ii%6*width,Math.floor(ii/6)*height,width,height)
  const rgba=source.data
  let left=width, right=-1, top=height, floor=-1
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(rgba[(y*width+x)*4+3]!>=120){
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);floor=Math.max(floor,y)
  }
  if(right<=left||floor<=top)return
  const depth=floor-top, middle=(left+right)/2
  // Three spatial patterns: linen frays into ribbons, stone fractures into
  // chunks, and sand/water erode along uneven fronts. Different motion by
  // material: heavier pieces settle while air bubbles rise and break.
  const cols=style.cell, rows=style.kind==='cloth'?2:cols
  const wet=style.kind==='water'||style.kind==='foam'
  const fade=[0,.18,.39,.61,.8,1.04]
  for(let i=0;i<6;i++){
    const ox=i*width, oy=height*3
    if(i===0){ctx.putImageData(source,ox,oy);continue}
    const frame=ctx.createImageData(width,height), pixels=frame.data, progress=fade[i]!
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const n=(y*width+x)*4, a=rgba[n+3]!
      if(!a)continue
      const u=Math.floor((x+(style.kind==='cloth'?y*.32:0))/cols), v=Math.floor(y/rows)
      const random=seed(u,v)
      const z=1-Math.max(0,Math.min(1,(y-top)/depth))
      const inner=1-Math.min(1,Math.abs(x-middle)/Math.max(1,(right-left)/2))
      const front=style.kind==='water' ? .48*inner+.52*random : .59*(1-z)+.41*random
      if(front>=progress){
        // Keep surviving artwork at native scale and its exact original position.
        pixels[n]=rgba[n]!;pixels[n+1]=rgba[n+1]!;pixels[n+2]=rgba[n+2]!;pixels[n+3]=a
      }
    }
    const plot=(x:number,y:number,r:number,g:number,b:number,a:number)=>{
      if(x<4||x>=width-4||y<4||y>=height-4)return
      const n=(y*width+x)*4
      if(pixels[n+3]!>a)return
      pixels[n]=r;pixels[n+1]=g;pixels[n+2]=b;pixels[n+3]=a
    }
    for(let yy=top;yy<=floor;yy+=rows)for(let xx=left;xx<=right;xx+=cols){
      const x=Math.min(right,xx+Math.floor(cols/2)),y=Math.min(floor,yy+Math.floor(rows/2)),n=(y*width+x)*4
      if(rgba[n+3]!<155)continue
      const u=Math.floor((x+(style.kind==='cloth'?y*.32:0))/cols),v=Math.floor(y/rows),
        random=seed(u,v)
      const z=1-(y-top)/depth, inner=1-Math.min(1,Math.abs(x-middle)/Math.max(1,(right-left)/2))
      const front=style.kind==='water' ? .48*inner+.52*random : .59*(1-z)+.41*random
      const age=progress-front
      if(age<=0||age>(wet?.62:.79)||seed(u+91,v+9)<(style.kind==='cloth'?.44:.64))continue
      const life=age/(wet?.62:.79)
      const sign=x<middle?-1:1, drift=(wet?(random-.5)*24:sign*(5+random*13))*life
      const px=Math.round(x+drift)
      const weight=style.kind==='stone'?2.4:1.55
      const py=Math.round(wet && style.kind==='water'
        ? y-depth*(.36+random*.27)*life
        : y+(Math.min(height-8,floor+3)-y)*Math.min(1,life*weight)-Math.sin(life*Math.PI)*(wet?12:5)*random)
      const tint=style.tint, mix=wet?.66:.43
      const r=rgba[n]!*(1-mix)+tint[0]*mix,g=rgba[n+1]!*(1-mix)+tint[1]*mix,b=rgba[n+2]!*(1-mix)+tint[2]*mix
      const a=Math.round((1-life*.78)*(i===5?150:230))
      const size=style.kind==='stone'?4:cols>4||wet?3:2
      if(wet && random>.77){
        const radius=1+(random>.85?1:0)
        for(let q=-radius;q<=radius;q++){plot(px+q,py-radius,r,g,b,a);plot(px+q,py+radius,r,g,b,a)}
        for(let q=-radius+1;q<radius;q++){plot(px-radius,py+q,r,g,b,a);plot(px+radius,py+q,r,g,b,a)}
        plot(px-radius+1,py-radius,r+20,g+20,b+20,a)
      }else{
        for(let q=0;q<size;q++)for(let j=0;j<(style.kind==='cloth'?1:size);j++)plot(px+q,py+j,r,g,b,a)
      }
    }
    ctx.putImageData(frame,ox,oy)
  }
}
