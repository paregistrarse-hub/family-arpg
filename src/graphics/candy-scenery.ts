import Phaser from 'phaser'
import { candyIdentity } from '../content/candy/catalog.ts'
import type { DungeonMap, Point } from '../content/maps/types.ts'
import { inTiles, walkableTile } from '../domain/map-geometry.ts'
import { actorDepth } from './animation.ts'
import { candyLoop } from './candy-vfx.ts'

const assets = import.meta.glob<string>('/art-reference/candy-092/candidates-K01/{terrain,scenery}/*.{png,json}', {
  eager: true, import: 'default', query: '?url',
})
const base = '/art-reference/candy-092/candidates-K01/'
const ATLAS_PREFIX = 'candy-scenery-floor-'
const DECOR = 'candy-scenery-decor'
const LANDMARKS = 'candy-scenery-landmarks'
const layoutKey = (phase: string) => 'candy-scenery-layout-' + phase
const terrainKey = (biome: string) => ATLAS_PREFIX + biome
const bitmapFiltering = new WeakSet<Phaser.Textures.Texture>()
// Authored landmark anchors only: decoration may not masquerade as an active hazard.
const ambience: Readonly<Record<string, { clip: string; width: number; offset: number }>> = {
  'sugar-meadow-landmark-3': { clip: 'sugar-glint', width: 52, offset: -56 },
  'chocolate-river-landmark-1': { clip: 'chocolate-current', width: 106, offset: 13 },
  'chocolate-river-landmark-2': { clip: 'chocolate-waterfall', width: 104, offset: -36 },
}

interface ScenicProp {
  frame: string
  x: number
  y: number
  displayWidth: number
  pivot: readonly [number, number]
  layer: 'y-sort'
  existingObstacle?: readonly [number, number]
  existingAnchor?: string
}
interface Layout {
  version: 1
  phase: string
  biome: string
  columns: number
  rows: number
  tileSize: number
  visualTiles: { x: number; y: number; frame: string }[]
  props: ScenicProp[]
}

const palaceQa03 = (map: DungeonMap) =>
  map.id === 'dulces-fase-5' && map.regions[0]?.motif === 'nightmare-palace'

function atlas(scene: Phaser.Scene, key: string, path: string): void {
  if (scene.textures.exists(key)) return
  const image = assets[base + path + '.png']
  const data = assets[base + path + '.json']
  if (image && data) scene.load.atlas(key, image, data)
}

/** A single terrain and layout page per expedition; scenery atlases are shared. */
export function preloadCandyScenery(scene: Phaser.Scene, map: DungeonMap): void {
  const phase = candyIdentity(map.id)?.phase
  const biome = map.regions[0]?.motif
  if (map.bestiary !== 'candy' || !phase || !biome) return
  const layout = assets[base + 'scenery/' + phase + '-layout.json']
  const key = layoutKey(phase)
  if (layout && !scene.cache.json.exists(key)) scene.load.json(key, layout)
  const qa03 = palaceQa03(map)
  const terrain = 'terrain/' + biome
  const keyFloor = terrainKey(biome) + (qa03 ? '-qa03' : '')
  if (qa03) {
    const image = new URL('art/qa03/palace.png', document.baseURI).href, data = assets[base + terrain + '.json']
    if (data && !scene.textures.exists(keyFloor)) scene.load.atlas(keyFloor, image, data)
  } else atlas(scene, keyFloor, terrain)
  atlas(scene, DECOR, 'scenery/decor')
  atlas(scene, LANDMARKS, 'scenery/landmarks')
}

function nearest(scene: Phaser.Scene, key: string): Phaser.Textures.Texture | undefined {
  if (!scene.textures.exists(key)) return
  const texture = scene.textures.get(key)
  if (!bitmapFiltering.has(texture)) {
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
    bitmapFiltering.add(texture)
  }
  return texture
}

function sceneryLayout(scene: Phaser.Scene, map: DungeonMap): Layout | undefined {
  const phase = candyIdentity(map.id)?.phase
  if (!phase) return
  const layout = scene.cache.json.get(layoutKey(phase)) as Layout | undefined
  const { columns, rows, tileSize } = map.geometry
  // Art from an obsolete map must not visually move a route, wall or hotspot.
  return layout?.version === 1 && layout.phase === phase && layout.biome === map.regions[0]?.motif &&
    layout.columns === columns && layout.rows === rows && layout.tileSize === tileSize &&
    Array.isArray(layout.visualTiles) && Array.isArray(layout.props) ? layout : undefined
}

function propPosition(map: DungeonMap, prop: ScenicProp): Point | undefined {
  if (prop.existingAnchor) {
    const source = map.landmarks.find(landmark => landmark.assetId === prop.existingAnchor)
    if (source && source.position.x === prop.x && source.position.y === prop.y) return source.position
  } else if (prop.existingObstacle) {
    const [col, row] = prop.existingObstacle
    const { obstacles, tileSize } = map.geometry
    if (obstacles.some(rect => inTiles(col, row, rect))) {
      const x = (col + .5) * tileSize, y = (row + .5) * tileSize
      if (x === prop.x && y === prop.y) return { x, y }
    }
  }
}

export class CandyScenery {
  private readonly art?: Phaser.Textures.Texture
  private readonly frames: (Phaser.Textures.Frame | undefined)[]
  private readonly props: { image: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Ellipse; opacity: number }[] = []
  private readonly loops: NonNullable<ReturnType<typeof candyLoop>>[] = []
  readonly landmarks = new Set<string>()

  constructor(scene: Phaser.Scene, private readonly map: DungeonMap) {
    const biome = map.regions[0]?.motif
    this.art = biome ? nearest(scene, terrainKey(biome) + (palaceQa03(map) ? '-qa03' : '')) : undefined
    const { columns, rows } = map.geometry
    this.frames = Array.from({ length: columns * rows })
    const layout = sceneryLayout(scene, map)
    if (!layout) return
    const decor = nearest(scene, DECOR), landmarks = nearest(scene, LANDMARKS)
    if (this.art) for (const { x, y, frame } of layout.visualTiles) {
      if (Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < columns && y >= 0 && y < rows &&
          frame.startsWith(layout.biome + '/') && this.art.has(frame)) this.frames[y * columns + x] = this.art.get(frame)
    }
    for (const prop of layout.props) {
      const anchor = propPosition(map, prop)
      const texture = prop.existingAnchor ? landmarks : decor
      if (!anchor || !texture?.has(prop.frame) || prop.layer !== 'y-sort' ||
          !Number.isFinite(prop.displayWidth) || prop.displayWidth <= 0 || !prop.pivot.every(Number.isFinite)) continue
      const frame = texture.get(prop.frame)
      const width = frame.realWidth, height = frame.realHeight
      if (prop.pivot[0] < 0 || prop.pivot[0] >= width || prop.pivot[1] < 0 || prop.pivot[1] >= height) continue
      const opacity = prop.existingAnchor ? .8 : .94
      const image = scene.add.image(anchor.x, anchor.y, texture.key, prop.frame)
        .setName('candy-scenery:' + prop.frame)
        .setOrigin(prop.pivot[0] / width, prop.pivot[1] / height)
        .setDisplaySize(prop.displayWidth, prop.displayWidth * height / width)
        .setDepth(actorDepth(anchor.y) - .0003).setAlpha(opacity)
      const shadow = scene.add.ellipse(anchor.x, anchor.y + 3, prop.displayWidth * .6, prop.displayWidth * .16, 0x251426, .28)
        .setName('candy-scenery:shadow').setDepth(-2.2)
      this.props.push({ image, shadow, opacity })
      if (prop.existingAnchor) {
        this.landmarks.add(prop.existingAnchor)
        const effect = ambience[prop.existingAnchor]
        if (effect && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const loop = candyLoop(scene, effect.clip, { x: anchor.x, y: anchor.y + effect.offset }, effect.width)
          if (loop) {
            loop.image.setName('candy-scenery:' + effect.clip).setDepth(-1.9).setAlpha(.38)
            this.loops.push(loop)
          }
        }
      }
    }
  }

  private tileFrame(col: number, row: number, open: boolean) {
    const exact = this.frames[row * this.map.geometry.columns + col]
    const fallback = `${this.map.regions[0]?.motif}/${open ? 'ground' : 'secondary'}/${terrainVariation(col,row)}`
    return exact ?? (this.art?.has(fallback) ? this.art.get(fallback) : undefined)
  }

  // Render the original atlas directly. It does not depend on allocation or
  // GPU upload of a separate canvas for each terrain chunk.
  drawTiles(scene: Phaser.Scene, startX: number, startY: number, columns: number, rows: number) {
    const { geometry, regions } = this.map
    const { tileSize: side } = geometry
    const palette = regions[0]!.palette
    const ground = Phaser.Display.Color.HexStringToColor(palette.ground).color
    const shade = Phaser.Display.Color.HexStringToColor(palette.shade).color
    const floor = scene.add.graphics().setDepth(-4).setName('candy-floor-base')
    const edges = scene.add.graphics().setDepth(-3.98).setName('candy-floor-edges')
    const images: Phaser.GameObjects.Image[] = []
    for (let row = startY; row < startY + rows; row++) for (let col = startX; col < startX + columns; col++) {
      const x = col * side, y = row * side
      const open = walkableTile(geometry,col,row)
      const frame = this.tileFrame(col,row,open)
      floor.fillStyle(open ? ground : shade).fillRect(x,y,side,side)
      if (frame && this.art) {
        images.push(scene.add.image(x,y,this.art.key,frame.name).setOrigin(0)
          .setDisplaySize(side,side).setDepth(-3.99).setName('candy-floor-tile'))
        if (!open) edges.fillStyle(shade,.68).fillRect(x,y,side,side)
      } else if (open) {
        edges.fillStyle(shade)
        if (!walkableTile(geometry,col,row-1)) edges.fillRect(x,y,side,4)
        if (!walkableTile(geometry,col,row+1)) edges.fillRect(x,y+side-6,side,6)
        if (!walkableTile(geometry,col-1,row)) edges.fillRect(x,y,4,side)
        if (!walkableTile(geometry,col+1,row)) edges.fillRect(x+side-4,y,4,side)
      }
    }
    return { destroy: () => { floor.destroy(); edges.destroy(); for (const image of images) image.destroy() } }
  }

  paint(ctx: CanvasRenderingContext2D, startX: number, startY: number, width: number, height: number, side: number) {
    const { geometry, regions } = this.map
    const palette = regions[0]!.palette
    ctx.imageSmoothingEnabled = false
    for (let y = 0; y < height / side; y++) for (let x = 0; x < width / side; x++) {
      const col = startX + x, row = startY + y, px = x * side, py = y * side
      const open = walkableTile(geometry, col, row)
      const frame = this.tileFrame(col,row,open)
      ctx.fillStyle = open ? palette.ground : palette.shade
      ctx.fillRect(px, py, side, side)
      if (frame) ctx.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, px, py, side, side)
      if (!open) {
        ctx.globalAlpha = .68
        ctx.fillStyle = palette.shade
        ctx.fillRect(px, py, side, side)
        ctx.globalAlpha = 1
      } else if (!frame) {
        // Simplified scene if the artwork failed to load; the real walls stay authoritative.
        ctx.fillStyle = palette.shade
        if (!walkableTile(geometry,col,row-1)) ctx.fillRect(px,py,side,2)
        if (!walkableTile(geometry,col,row+1)) ctx.fillRect(px,py+side-3,side,3)
        if (!walkableTile(geometry,col-1,row)) ctx.fillRect(px,py,2,side)
        if (!walkableTile(geometry,col+1,row)) ctx.fillRect(px+side-2,py,2,side)
      }
    }
  }

  update(camera: Phaser.Cameras.Scene2D.Camera, elapsed: number, players: readonly Point[]): void {
    for (const loop of this.loops) {
      const visible = Phaser.Geom.Intersects.RectangleToRectangle(camera.worldView, loop.image.getBounds())
      if (loop.image.visible !== visible) loop.image.setVisible(visible)
      if (visible) loop.setTime(elapsed)
    }
    for (const { image, opacity } of this.props) {
      const overlaps = players.some(point => point.y < image.y &&
        point.y > image.y - image.displayHeight * image.originY - 5 &&
        Math.abs(point.x - image.x) < image.displayWidth / 2 + 11)
      const target = overlaps ? .22 : opacity
      if (image.alpha !== target) image.setAlpha(target)
    }
  }

  destroy(): void {
    for (const { image, shadow } of this.props) { image.destroy(); shadow.destroy() }
    this.props.length = 0
    for (const { image } of this.loops) image.destroy()
    this.loops.length = 0
  }
}

function terrainVariation(col: number, row: number): number {
  return ((col * 17) ^ (row * 23)) & 3
}
