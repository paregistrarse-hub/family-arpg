/** Native-detail immutable chunk compositor. Integrate with DungeonTerrain, not the per-frame update.
 * Geometry and collision remain authoritative. Art lookup resolves Phaser atlas frames.
 * Prefer side=120–144 (adaptive memory budget), no bilinear scaling of pixel-art props.
 */
import { paintQa03Path } from './qa03-path.ts'
import { paintDesertRoute, type DesertPolish } from '../desert/route-art.ts'
import type { Rectangle } from '../maps/types.ts'
import { paintDunesPilot } from './dunes-pilot.ts'

export interface DetailFrame { image: CanvasImageSource; x:number; y:number; width:number; height:number }
export type DetailLookup = (id:string)=>DetailFrame|undefined
export type TileRect = readonly [number,number,number,number]
export interface DetailGeometry { columns:number;rows:number;tileSize:number;walkable:readonly TileRect[];obstacles:readonly TileRect[] }
export interface DetailBiome { floor:string; margin:readonly string[]; obstacles:readonly string[]; scatter:readonly string[]; shade:string }
const seed=(x:number,y:number,s:number)=>{let n=Math.imul(x+391,374761393)^Math.imul(y+71,668265263)^Math.imul(s+7,1274126177);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0}
const inside=(x:number,y:number,r:TileRect)=>x>=r[0]&&x<r[0]+r[2]&&y>=r[1]&&y<r[1]+r[3]
export const detailOpen=(g:DetailGeometry,x:number,y:number)=>g.walkable.some(r=>inside(x,y,r))&&!g.obstacles.some(r=>inside(x,y,r))
export const DETAIL_BIOMES:Readonly<Record<string,DetailBiome>>={
 'glade':{floor:'forest-glade',margin:['forest-tree-oak','forest-tree-ancient','forest-pine','forest-bush'],obstacles:['forest-tree-oak','forest-boulder','forest-log'],scatter:['forest-fern','forest-flowers','forest-stones'],shade:'#172e20'},
 'trail':{floor:'forest-trail',margin:['forest-tree-oak','forest-tree-autumn','forest-pine','forest-bush'],obstacles:['forest-boulder','forest-log','forest-stump'],scatter:['forest-fern','forest-flowers','forest-stones'],shade:'#322b21'},
 'hollow':{floor:'forest-hollow',margin:['forest-wisteria','forest-tree-dead','forest-magic-tree'],obstacles:['forest-root','forest-boulder','forest-magic-tree'],scatter:['forest-mushrooms','forest-fern','forest-crystal'],shade:'#182d23'},
 'silk':{floor:'forest-silk',margin:['forest-tree-dead','forest-root','forest-log'],obstacles:['forest-boulder','forest-root','forest-stump'],scatter:['forest-stones','forest-mushrooms'],shade:'#282629'},
 'runes':{floor:'forest-runes',margin:['forest-tree-ancient','forest-arch','forest-magic-tree','forest-rune'],obstacles:['forest-boulder','forest-rune','forest-crystal'],scatter:['forest-flowers','forest-stones','forest-fern'],shade:'#24332b'},
 'reef':{floor:'water-sand',margin:['water-coral-pink','water-arch','water-shell','water-coral-purple'],obstacles:['water-rocks','water-arch','water-coral-blue'],scatter:['water-crystal','water-kelp','water-shell'],shade:'#244650'},
 'kelp':{floor:'water-kelp',margin:['water-kelp','water-arch','water-coral-blue','water-clam'],obstacles:['water-rocks','water-kelp','water-arch'],scatter:['water-crystal','water-kelp','water-rocks'],shade:'#223c43'},
 'ruins':{floor:'water-ruins',margin:['water-column','water-statue','water-arch','water-lantern'],obstacles:['water-column','water-statue','water-bones'],scatter:['water-rocks','water-crystal','water-kelp'],shade:'#24374d'},
 'abyss':{floor:'water-abyss',margin:['water-bones','water-coral-purple','water-arch','water-crystal'],obstacles:['water-rocks','water-bones','water-statue'],scatter:['water-crystal','water-kelp','water-coral-purple'],shade:'#19253b'},
 'temple':{floor:'water-temple',margin:['water-statue','water-column','water-lantern','water-arch'],obstacles:['water-statue','water-column','water-crystal'],scatter:['water-rocks','water-crystal','water-shell'],shade:'#282940'},
}
export function drawDetailChunk(ctx:CanvasRenderingContext2D,g:DetailGeometry,biome:(column:number,row:number)=>DetailBiome,frames:DetailLookup,startX:number,startY:number,cols:number,rows:number,side:number,paths: readonly (readonly { x: number; y: number }[])[],salt=0, dunesPilot?: readonly { x: number; y: number }[],qa03?: {kind:'silk'|'abyss'|'oasis';hazards:readonly Rectangle[];sand?:Rectangle},desertPolish?:DesertPolish):void{
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(-startX*side,-startY*side);
 const materials=new Map<string, DetailFrame | undefined>();
 for(let y=startY;y<startY+rows;y++)for(let x=startX;x<startX+cols;x++){
  const art=biome(x,y);
  if(!materials.has(art.floor))materials.set(art.floor,frames(art.floor));
  const variant = qa03?.kind==='abyss' && art.floor==='water-abyss'
    ? 'qa03/water-abyss/ground/' + seed(x,y,101)%3 : undefined
  if(variant&&!materials.has(variant))materials.set(variant,frames(variant))
  const floor=(variant&&materials.get(variant)) || materials.get(art.floor);
  const px=x*side,py=y*side,open=detailOpen(g,x,y);ctx.fillStyle=art.shade;ctx.fillRect(px,py,side,side);
  if(floor)ctx.drawImage(floor.image,floor.x,floor.y,floor.width,floor.height,px,py,side,side);
  if(!open&&!((art.floor.startsWith('forest-')||qa03?.kind==='abyss'||!!desertPolish)&&g.obstacles.some(r=>inside(x,y,r))&&g.walkable.some(r=>inside(x,y,r)))){ctx.globalAlpha=.50;ctx.fillStyle=art.shade;ctx.fillRect(px,py,side,side);ctx.globalAlpha=1}
 }
 if(dunesPilot)paintDunesPilot(ctx,g,frames,startX,startY,cols,rows,side,paths,dunesPilot);
 const hasPath = (qa03 && qa03.kind!=='abyss' && paintQa03Path(ctx,g,frames,startX,startY,cols,rows,side,paths,qa03.kind,qa03.hazards)) ||
  (desertPolish && paintDesertRoute(ctx,g,frames,startX,startY,cols,rows,side,paths,desertPolish));
 const scale = side / g.tileSize;
 if(hasPath && qa03?.kind==='oasis') {
  const clipped = new Path2D();
  for(let y=startY;y<startY+rows;y++)for(let x=startX;x<startX+cols;x++){
   if(detailOpen(g,x,y))clipped.rect(x*side,y*side,side,side);
  }
  ctx.save();ctx.clip(clipped);
  if(qa03.sand){
   const {x,y,width,height}=qa03.sand, left=(x-width/2)*scale, top=(y-height/2)*scale;
   ctx.fillStyle='rgba(101,71,45,.20)';ctx.fillRect(left,top,width*scale,height*scale);
   ctx.strokeStyle='rgba(56,43,36,.85)';ctx.lineWidth=5*scale;ctx.strokeRect(left,top,width*scale,height*scale);
   ctx.strokeStyle='rgba(243,203,134,.95)';ctx.lineWidth=2*scale;ctx.strokeRect(left,top,width*scale,height*scale);
  }
  ctx.restore();
 }
 const guides = new Path2D();
 for (const route of paths) for (const [index, point] of route.entries()) {
  if (index === 0) guides.moveTo(point.x * scale, point.y * scale);
  else guides.lineTo(point.x * scale, point.y * scale);
 }
 ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = side * .41;
 ctx.strokeStyle = 'rgba(248,216,156,.11)'; if(!hasPath)ctx.stroke(guides);
 // Passable scattered decoration first. Avoid oversized clutter. Stable across all visits and chunk boundaries.
 function stamp(id:string,x:number,base:number,w:number,hmax:number,alpha=1){const f=frames(id);if(!f)return;const s=Math.min(w/f.width,hmax/f.height),ww=f.width*s,hh=f.height*s;ctx.globalAlpha=alpha;ctx.drawImage(f.image,f.x,f.y,f.width,f.height,x-ww/2,base-hh,ww,hh);ctx.globalAlpha=1}
 for(let y=startY-1;y<=startY+rows;y++)for(let x=startX-1;x<=startX+cols;x++){
  if(x<0||y<0||x>=g.columns||y>=g.rows||!detailOpen(g,x,y))continue;const art=biome(x,y),n=seed(x,y,salt+6);
  if(desertPolish?.hazards.some(r=>Math.abs((x+.5)*g.tileSize-r.x)<r.width/2+g.tileSize*.5&&Math.abs((y+.5)*g.tileSize-r.y)<r.height/2+g.tileSize*.5))continue;
  const fern=hasPath&&qa03?.kind==='silk'&&(n>>>4)%4===0&&
   [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>!detailOpen(g,x+dx!,y+dy!));
  if(n%4===0)stamp(fern?'forest-fern':art.scatter[n%art.scatter.length]!,x*side+side*(.18+(n%7)*.10),y*side+side*(.28+((n>>>8)%6)*.10),side*(fern?.20:.17+(n%3)*.06),side*.26,fern?.75:1);
 }
 // Draw in world-row order, with halo. No rotated/stretched strips. Vary density and art independently.
 for(let y=startY-2;y<=startY+rows+1;y++)for(let x=startX-1;x<=startX+cols;x++){
  if(x<0||y<0||x>=g.columns||y>=g.rows||detailOpen(g,x,y))continue;
  const n=seed(x,y,salt+17),inner=g.obstacles.some(r=>inside(x,y,r));
  const near=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>detailOpen(g,x+dx!,y+dy!));
  if(!near&&!inner&&n%4!==0)continue;const art=biome(x,y),a=inner?art.obstacles:art.margin;
  // ground shadow is subtle; visible sprite silhouette, never a dark square.
  const cx=x*side+side*(.46+(n%5)*.02),base=(y+1)*side-side*.12;ctx.fillStyle='rgba(0,0,0,.17)';ctx.beginPath();ctx.ellipse(cx,base-side*.03,side*.36,side*.12,0,0,Math.PI*2);ctx.fill();
  const prop=a[n%a.length]!;
  stamp(prop,cx,base,side*(inner?.85:1.04+(n%3)*.08),side*(inner?1.02:1.35));
  if(qa03?.kind==='abyss'&&inner&&prop==='water-bones'&&x===4&&(y===7||y===8)){
   stamp('water-rocks',cx-side*.27,base,side*.22,side*.18,.70);
   stamp('water-kelp',cx+side*.27,base,side*.22,side*.18,.70);
  }
 }
 ctx.restore();
}
