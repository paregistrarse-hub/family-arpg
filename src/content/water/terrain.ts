/** Canvas compositor for immutable water chunks. The game supplies decoded atlas frames.
 * This module draws at the same native resolution as DungeonTerrain; no per-frame canvas allocation.
 * Keep world-space geometry unchanged; blocked visual boundaries are softened by organic trim.
 */
export interface WaterFrame { image: CanvasImageSource; x:number;y:number;width:number;height:number }
export type WaterFrameLookup = (id:string)=>WaterFrame|undefined
export type TileRect = readonly [number,number,number,number]
export type WaterGeometry = {columns:number;rows:number;tileSize:number;walkable:readonly TileRect[];obstacles:readonly TileRect[]}
export interface WaterBiomeArt {floor:string;edge:string;blocked:readonly string[];small:readonly string[]}
export const WATER_BIOME_ART:Record<string,WaterBiomeArt>={
 reef:{floor:'floor-sand',edge:'reef-border',blocked:['reef-ledge','coral-pink','coral-brain','coral-yellow','coral-red'],small:['shell-fan','shell-conch','starfish','coral-small','tube-orange']},
 kelp:{floor:'floor-kelp',edge:'kelp-border',blocked:['kelp-tall','kelp-medium','rock-stack','rock-moss','seaweed-round'],small:['plant-rosette','plant-blue','seaweed-small','debris','shell-fan']},
 ruins:{floor:'floor-ruins',edge:'ruin-border',blocked:['column-broken','ruin-balustrade','statue-fish','ruin-rubble','column-moss'],small:['rune-stone','pot','barrel','crate','debris']},
 abyss:{floor:'floor-abyss',edge:'abyss-border',blocked:['abyss-crystal','abyss-ledge','abyss-spires','bones','abyss-boulders'],small:['abyss-mushrooms','abyss-coral','abyss-flora','crystal-purple','debris']},
 temple:{floor:'floor-temple',edge:'temple-border',blocked:['temple-crystal-blue','temple-crystal-purple','temple-crystal-cluster','statue-seahorse','column-gold'],small:['crystal-blue','shell-pink','temple-banner','pearl-fountain','rune-stone']},
}
const seed=(x:number,y:number,s:number)=>{let n=Math.imul(x+391,374761393)^Math.imul(y+71,668265263)^Math.imul(s+7,1274126177);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0}
const inRect=(x:number,y:number,r:TileRect)=>x>=r[0]&&x<r[0]+r[2]&&y>=r[1]&&y<r[1]+r[3]
export function waterTileOpen(g:WaterGeometry,x:number,y:number):boolean{return g.walkable.some(r=>inRect(x,y,r))&&!g.obstacles.some(r=>inRect(x,y,r))}
export function drawWaterChunk(ctx:CanvasRenderingContext2D,geometry:WaterGeometry,biome:string,frames:WaterFrameLookup,startX:number,startY:number,columns:number,rows:number,side:number,paths:readonly (readonly {x:number;y:number}[])[]):void{
 const art=WATER_BIOME_ART[biome];if(!art)return
 const originX=startX*side,originY=startY*side,scale=side/geometry.tileSize
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(-originX,-originY)
 function stamp(id:string,x:number,y:number,w:number,h?:number,rotate=0,alpha=1){const f=frames(id);if(!f)return;const hh=h??w*f.height/f.width;ctx.save();ctx.translate(x,y);ctx.rotate(rotate);ctx.globalAlpha=alpha;ctx.drawImage(f.image,f.x,f.y,f.width,f.height,-w/2,-hh/2,w,hh);ctx.restore()}
 // Fill and texture all tiles before decorations; identical neighbors on chunk boundaries.
 for(let y=startY;y<startY+rows;y++)for(let x=startX;x<startX+columns;x++){
  const open=waterTileOpen(geometry,x,y),px=x*side,py=y*side,n=seed(x,y,0),floor=frames(art.floor)
  ctx.fillStyle=biome==='abyss'?'#24334d':'#315563';ctx.fillRect(px,py,side,side)
  if(floor)ctx.drawImage(floor.image,floor.x,floor.y,floor.width,floor.height,px,py,side,side)
  if(!open){ctx.fillStyle='rgba(6,21,39,.32)';ctx.fillRect(px,py,side,side)}
  // Variable sparse seabed speckles; no bright clutter around battle cues.
  for(let i=0;i<9;i++){const k=seed(x,y,i+1);ctx.fillStyle=k&1?'rgba(181,226,217,.07)':'rgba(6,20,37,.10)';ctx.fillRect(px+(k%side),py+((k>>>8)%side),1+(k%3),1+(k%2))}
  if(n%7===0&&open){ctx.fillStyle='rgba(185,235,229,.055)';ctx.beginPath();ctx.ellipse(px+side*.48,py+side*.47,side*.30,side*.14,n%7,0,Math.PI*2);ctx.fill()}
 }
 // Deliberately subtle, organic navigation cues; no solid rectangular road stripe.
 ctx.save();const path=new Path2D();for(const line of paths)for(const [i,p]of line.entries()){if(i===0)path.moveTo(p.x*scale,p.y*scale);else path.lineTo(p.x*scale,p.y*scale)}
 ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='rgba(176,216,199,.09)';ctx.lineWidth=side*.51;ctx.stroke(path);ctx.strokeStyle='rgba(184,222,210,.05)';ctx.lineWidth=side*.69;ctx.stroke(path);ctx.restore()
 // Include a one-tile halo so graphics crossing a chunk boundary match exactly.
 for(let y=startY-1;y<=startY+rows;y++)for(let x=startX-1;x<=startX+columns;x++){
  if(x<0||y<0||x>=geometry.columns||y>=geometry.rows)continue
  const n=seed(x,y,17),open=waterTileOpen(geometry,x,y),px=x*side,py=y*side,cx=px+side*.5,cy=py+side*.5
  if(!open){
   ctx.save();ctx.fillStyle='rgba(9,24,39,.24)';ctx.beginPath();ctx.ellipse(cx,cy,side*.59,side*.43,0,0,Math.PI*2);ctx.fill();ctx.restore()
   stamp(art.blocked[n%art.blocked.length]!,cx+(n%7-3)*side*.018,cy,side*(.70+(n%4)*.06))
   for(const [dx,dy,angle]of [[0,-1,0],[1,0,Math.PI/2],[0,1,Math.PI],[-1,0,-Math.PI/2]] as const){
    if(waterTileOpen(geometry,x+dx,y+dy)){
     const sway=((n>>>5)%7-3)*side*.024
     stamp(art.edge,cx+dx*side*.41+dy*sway,cy+dy*side*.41+dx*sway,side*(1.07+n%3*.065),side*.26,angle+(n%5-2)*.052,.96)
     stamp(art.small[(n>>>9)%art.small.length]!,cx+dx*side*.62+dy*sway,cy+dy*side*.62+dx*sway,
      side*(.16+n%4*.025),undefined,(n%7-3)*.10,.85)
    }
   }
  }else if(n%5<2){stamp(art.small[(n>>>3)%art.small.length]!,px+side*(.25+(n%6)*.09),py+side*(.25+((n>>>7)%6)*.09),
    side*(.13+(n%3)*.033),undefined,(n%9-4)*.08,.67)}
 }
 ctx.restore()
}
