import type Phaser from 'phaser'
import type { DungeonMap, MapPalette, WorldId } from '../content/maps/types.ts'
import { inTiles, walkableTile } from '../domain/map-geometry.ts'

export function floorVariation(col: number, row: number): number {
  let n = Math.imul(col + 17, 0x9e3779b1) ^ Math.imul(row + 29, 0x85ebca77)
  n = Math.imul(n ^ n >>> 16, 0x7feb352d)
  return (n ^ n >>> 15) >>> 0
}

type Polygon = (xy: number[], color: string, alpha: number) => void
const edges = [[0,-1],[1,0],[0,1],[-1,0]] as const

// Authored relief shapes. They describe the material, not hazards or colliders.
const grain = {
  forest: [[0, 0, 12,-3, 22,-1, 10,2], [-3,4, 4,3, 9,5, 2,7]],
  water: [[0,0, 8,-3, 22,-2, 15,0, 6,1], [6,4, 15,2, 28,3, 22,4]],
  desert: [[0,0, 12,-2, 27,-1, 21,0, 8,2], [4,5, 13,3, 23,3, 17,5]],
  candy: [[0,-2, 3,1, 0,4, -3,1], [8,2, 11,1, 12,4, 10,6], [14,-5, 18,-5, 16,-2, 13,-2]],
  prehistoric: [[0,0, 6,-5, 15,-6, 18,-2, 11,1, 5,2], [12,3, 20,0, 29,0, 22,4]],
  planet: [[0,0, 22,0, 25,-2, 23,2, 0,2], [3,5, 24,5, 22,6, 3,6]],
} as const

function decorate(map: DungeonMap, col: number, row: number, side: number, x: number, y: number, fill: Polygon): void {
  if (!walkableTile(map.geometry,col,row)) return
  const world = map.bestiary ?? 'forest'
  const palette = (map.regions.find(region => inTiles(col,row,region.bounds)) ?? map.regions[0])?.palette
  if (!palette) return
  const seed = floorVariation(col,row)
  const unit = side / 100
  const draw: Polygon = (points,color,alpha) =>
    fill(points.map((n,i)=>(i % 2 ? y : x) + n * unit),color,alpha)

  // Irregular paired margin bands give depth without shifting the actual walkable edge.
  for (const [direction,[dx,dy]] of edges.entries()) {
    if (walkableTile(map.geometry,col+dx,row+dy)) continue
    const a=5+(seed >>> (direction * 4) & 7), b=4+(seed >>> (direction * 4 + 8) & 7)
    const rotate=(points:number[]) => {
      const result:number[]=[]
      for(let i=0;i<points.length;i+=2){
        const u=points[i]!,v=points[i+1]!
        result.push(...(direction===0?[u,v]:direction===1?[100-v,u]:direction===2?[100-u,100-v]:[v,100-u]))
      }
      return result
    }
    draw(rotate([0,0,100,0,100,5,77,a,53,6,29,b,0,5]),palette.shade,.24)
    if((seed >>> (direction * 6) & 3)!==0)
      draw(rotate([15,4,32,b,65,6,86,a,63,9,33,b+3]),palette.moss,.18)
  }

  materialMarks(world,palette,seed,draw)
}

function materialMarks(world: WorldId, palette: MapPalette, seed: number, draw: Polygon): void {
  // Sparse, locally varied motifs. Keep the centre calm and separate from bright attack cues.
  if ((seed & 7) === 0) return
  const materials = grain[world]
  const count = 1 + (seed >>> 6 & 1)
  for (let patch=0; patch<count; patch++) {
    const sx = patch ? 53+(seed >>> 12 & 15) : 30+(seed >>> 8 & 15)
    const sy = patch ? 56+(seed >>> 17 & 15) : 16+(seed >>> 21 & 15)
    const scale=.62+(seed >>> (patch*7+3) & 7)*.053
    const flip=world!=='planet' && !!(seed >>> (patch+4) & 1) ? -1 : 1
    for (const [index, points] of materials.entries()) {
      if (index>0 && !(seed >>> (index+patch*3) & 1)) continue
      const shape = points.map((n,i)=>(i%2?sy:sx) + n*scale*(i%2?1:flip))
      draw(shape.map((n,i)=>i%2 ? n+1.5 : n),palette.shade,.34)
      draw(shape,index===0 ? palette.light : palette.moss,index===0 ? .24 : .22)
    }
  }
}

// A continuous world-space wash breaks the repeating atlas grid at a scale of
// several tiles. Sample the same neighbouring patches in every chunk, in the
// same order. Only walkable surfaces receive the wash.
function materialWash(ctx: CanvasRenderingContext2D, map: DungeonMap,
  startX: number, startY: number, cols: number, rows: number, side: number): void {
  if (map.bestiary === 'prehistoric' && map.id.startsWith('prehistoria-fase-3')) return // the basalt atlas already varies
  const cells = new Path2D()
  for (let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    if (walkableTile(map.geometry,startX+i,startY+j)) cells.rect(i*side,j*side,side,side)
  }
  ctx.save()
  ctx.clip(cells)
  const span=3
  for(let row=Math.floor(startY/span)-1;row<=Math.floor((startY+rows)/span)+1;row++){
    for(let col=Math.floor(startX/span)-1;col<=Math.floor((startX+cols)/span)+1;col++){
      const n=floorVariation(col+101,row+151)
      const gx=col*span+.55+(n & 31)*.045, gy=row*span+.55+(n >>> 5 & 31)*.045
      const x=(gx-startX)*side,y=(gy-startY)*side
      const radius=side*(1.16+(n >>> 10 & 7)*.09)
      if(x+radius<0 || y+radius<0 || x-radius>cols*side || y-radius>rows*side) continue
      const p=(map.regions.find(region=>inTiles(gx,gy,region.bounds))??map.regions[0])?.palette
      if(!p) continue
      const color=n>>>14 & 1 ? p.moss : n>>>15 & 1 ? p.shade : p.light
      const wash=ctx.createRadialGradient(x,y,0,x,y,radius)
      wash.addColorStop(0,color)
      wash.addColorStop(1,color+'00')
      ctx.globalAlpha=.35
      ctx.fillStyle=wash
      ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
    }
  }
  ctx.restore()
}

export function paintFloorFinish(ctx: CanvasRenderingContext2D, map: DungeonMap,
  startX: number, startY: number, cols: number, rows: number, side: number): void {
  materialWash(ctx,map,startX,startY,cols,rows,side)
  for (let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    decorate(map,startX+i,startY+j,side,i*side,j*side,(points,color,alpha)=>{
      ctx.beginPath()
      ctx.moveTo(points[0]!,points[1]!)
      for(let k=2;k<points.length;k+=2) ctx.lineTo(points[k]!,points[k+1]!)
      ctx.fillStyle=color
      ctx.globalAlpha=alpha
      ctx.fill()
    })
  }
  ctx.globalAlpha=1
}

// Paint once per small set of runway plates, not once per visible tile each frame.
export function finishPlanetPlate(ctx: CanvasRenderingContext2D, palette: MapPalette, side: number, pattern: number) {
  materialMarks('planet',palette,floorVariation(pattern+2,61),(points,color,alpha)=>{
    const pixel=side/100
    ctx.beginPath()
    ctx.moveTo(points[0]!*pixel,points[1]!*pixel)
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i]!*pixel,points[i+1]!*pixel)
    ctx.globalAlpha=alpha
    ctx.fillStyle=color
    ctx.fill()
  })
  ctx.globalAlpha=1
}

const colors = new Map<string, number>()
export function drawFloorTileFinish(g: Phaser.GameObjects.Graphics, map: DungeonMap, col: number, row: number) {
  const size=map.geometry.tileSize
  decorate(map,col,row,size,col*size,row*size,(points,color,alpha)=>{
    if (!colors.has(color)) colors.set(color,Number.parseInt(color.slice(1),16))
    g.fillStyle(colors.get(color)!,alpha).beginPath().moveTo(points[0]!,points[1]!)
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i]!,points[i+1]!)
    g.closePath().fillPath()
  })
}
