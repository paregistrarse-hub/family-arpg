import { planetScenery } from '../graphics/planet-pilot.ts'
import { PrehistoricScenery } from '../graphics/prehistoric-scenery.ts'
import { CandyScenery } from '../graphics/candy-scenery.ts'
import { DESERT, DESERT_HAZARDS } from '../content/desert/catalog.ts'
import { desertIdentity } from '../content/desert/rules.ts'
import { DETAIL_BIOMES, drawDetailChunk } from '../content/polish091/terrain.ts'
import { qa03Frames } from '../graphics/qa03-terrain.ts'
import { actorDepth } from '../graphics/animation.ts'
import { campaignFrames, desertImage } from '../graphics/campaign-art.ts'
import { drawWaterChunk } from '../content/water/terrain.ts'
import { waterFrames, waterImage } from '../graphics/water-art.ts'
import { forestAtlas } from '../graphics/enrichment.ts'
import Phaser from 'phaser'
import type { DungeonMap, MapLandmark, Point, Rectangle } from '../content/maps/types.ts'
import { denseFloor, forestEdge, forestMargin, plant, stone, terrainSeed, woodlandFloor } from './forest-landscape.ts'
import { inTiles, walkableTile } from '../domain/map-geometry.ts'

const CHUNK = 5
const NEIGHBORS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const
const TREES = { glade: ['tree-oak', 'tree-autumn'], trail: ['tree-oak', 'tree-pine'],
  hollow: ['tree-mushroom', 'tree-dead'], silk: ['tree-dead', 'tree-pine'], runes: ['tree-wisteria', 'tree-pine'] }
const UNDERGROWTH = {
  glade: ['fern-wide', 'flowers-yellow', 'bush-green'],
  trail: ['fern-wide', 'roots', 'rock-moss'],
  hollow: ['mushrooms-purple', 'fern-wide', 'roots'],
  silk: ['roots', 'rock-moss', 'mushrooms-purple'],
  runes: ['crystal', 'roots', 'mushrooms-purple'],
} as const

interface TerrainChunk { destroy(): void }

function drawFallbackChunk(scene: Phaser.Scene, map: DungeonMap, startX: number, startY: number): TerrainChunk {
  const { columns, rows, tileSize } = map.geometry
  const graphics = scene.add.graphics().setDepth(-4).setName('terrain-fallback')
  const colors = new Map<string, number>()
  for (let row = startY; row < Math.min(rows, startY + CHUNK); row++) {
    for (let col = startX; col < Math.min(columns, startX + CHUNK); col++) {
      const palette = (map.regions.find(region => inTiles(col, row, region.bounds)) ?? map.regions[0])!.palette
      const swatch = walkableTile(map.geometry,col,row) ? palette.ground : palette.shade
      if (!colors.has(swatch)) colors.set(swatch,Phaser.Display.Color.HexStringToColor(swatch).color)
      graphics.fillStyle(colors.get(swatch)!).fillRect(col*tileSize,row*tileSize,tileSize,tileSize)
    }
  }
  return graphics
}

function drawChunk(scene: Phaser.Scene, map: DungeonMap, startX: number, startY: number, candy?: CandyScenery, prehistoric?:PrehistoricScenery):
  TerrainChunk {
  const { columns, rows, tileSize } = map.geometry
  const motif = map.regions[0]?.motif ?? 'glade'
  if (candy && motif === 'licorice-wood') {
    return candy.drawTiles(scene,startX,startY,Math.min(CHUNK,columns-startX),Math.min(CHUNK,rows-startY))
  }
  const frames = qa03Frames(scene,map,campaignFrames(scene, map.bestiary ?? 'forest'))
  const desert = DESERT.terrain[motif as keyof typeof DESERT.terrain]
  const art = map.bestiary === 'desert' ? desert && { ...desert, shade: map.regions[0]!.palette.shade } : DETAIL_BIOMES[motif as keyof typeof DETAIL_BIOMES]
  const detailed = art && frames(art.floor)
  const side = detailed ? 120 : Math.min(72, Math.floor(tileSize / 2))
  const scale = tileSize / side
  const width = Math.min(CHUNK, columns - startX) * side
  const height = Math.min(CHUNK, rows - startY) * side
  const key = `map-${map.id}-${startX}-${startY}`
  if (!scene.textures.exists(key)) {
    let canvas: HTMLCanvasElement | undefined
    try {
      canvas = Phaser.Display.Canvas.CanvasPool.create2D(scene, width, height)
      const ctx = canvas.getContext('2d')
      if (!ctx || ctx.isContextLost?.()) throw new Error('Terrain canvas unavailable')
      if (prehistoric) prehistoric.paint(ctx,startX,startY,width,height,side)
      else if (detailed) {
        const biome = (column: number, row: number) => {
          if (map.regions.length < 2 || map.bestiary === 'desert') return art
          const local = map.regions.find(region => inTiles(column, row, region.bounds))?.motif
          return local && DETAIL_BIOMES[local as keyof typeof DETAIL_BIOMES] || art
        }
        const phase = desertIdentity(map.id)?.phase
        const hazards = phase ? DESERT_HAZARDS[phase] : undefined
        drawDetailChunk(ctx, map.geometry, biome, frames, startX, startY, width / side, height / side, side, map.paths, 0, phase === 'desierto-fase-1' ? map.landmarks.map(landmark=>landmark.position) : undefined,
          map.id === 'bosque-fase-4' ? {kind:'silk', hazards:[]} :
          map.id === 'agua-fase-4' ? {kind:'abyss', hazards:[]} :
          phase === 'desierto-fase-2' ? {kind:'oasis', hazards:DESERT_HAZARDS['desierto-fase-2'].map(h=>h.bounds), sand:DESERT_HAZARDS['desierto-fase-2'].find(h=>h.kind==='quicksand')?.bounds} : undefined,
          phase ? {style: motif==='necropolis'||motif==='hive'||motif==='temple' ? motif : undefined,
            hazards: hazards?.map(h=>h.bounds) ?? [],landmarks:map.landmarks.map(landmark=>landmark.position)} : undefined)
      }
      else if (candy) candy.paint(ctx, startX, startY, width, height, side)
      else if (map.bestiary === 'water') drawWaterChunk(ctx, map.geometry, map.regions[0]!.motif ?? 'reef',
        waterFrames(scene), startX, startY, width / side, height / side, side, map.paths)
      else paintForest(scene, ctx, map, startX, startY, width, height, side, scale)
      // The terrain is immutable. Register the finished canvas to upload it once, without a pixel readback.
      const texture = scene.textures.create(key, canvas)
      if (!texture) throw new Error('Terrain texture unavailable')
      texture.add('__BASE', 0, 0, 0, width, height)
      texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
    } catch {
      if (scene.textures.exists(key)) scene.textures.remove(key)
      if (canvas) Phaser.Display.Canvas.CanvasPool.remove(canvas)
      return drawFallbackChunk(scene,map,startX,startY)
    }
  }
  const image = scene.add.image(startX * tileSize, startY * tileSize, key).setOrigin(0)
    .setDisplaySize(width * scale, height * scale).setDepth(-4)
  return { destroy: () => {
    image.destroy()
    if (scene.textures.exists(key)) scene.textures.remove(key)
  } }
}

function paintForest(scene: Phaser.Scene, ctx: CanvasRenderingContext2D, map: DungeonMap,
  startX: number, startY: number, width: number, height: number, side: number, scale: number): void {
  ctx.imageSmoothingEnabled = false
  const atlas = scene.textures.exists(forestAtlas) ? scene.textures.get(forestAtlas) : undefined
  function stamp(name: string, x: number, y: number, size = 1): void {
    const frame = atlas?.get(name)
    if (!frame) return
    ctx!.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight,
      Math.round(x - frame.cutWidth * size / 2), Math.round(y - frame.cutHeight * size),
      Math.round(frame.cutWidth * size), Math.round(frame.cutHeight * size))
  }
  ctx.translate(-startX * side, -startY * side)
  const paths = new Path2D()
  for (const path of map.paths) for (const [index, at] of path.entries()) {
    const previous = path[index - 1], next = path[index + 1]
    if (!previous) paths.moveTo(at.x / scale, at.y / scale)
    else if (!next) paths.lineTo(at.x / scale, at.y / scale)
    else {
      const before = Math.hypot(previous.x - at.x, previous.y - at.y)
      const after = Math.hypot(next.x - at.x, next.y - at.y)
      const bend = Math.min(before * .23, after * .23, side * scale * .33)
      if (!bend) continue
      paths.lineTo((at.x + (previous.x - at.x) * bend / before) / scale,
        (at.y + (previous.y - at.y) * bend / before) / scale)
      paths.quadraticCurveTo(at.x / scale, at.y / scale, (at.x + (next.x - at.x) * bend / after) / scale,
        (at.y + (next.y - at.y) * bend / after) / scale)
    }
  }
  for (let row = startY; row < startY + height / side; row++) {
    for (let col = startX; col < startX + width / side; col++) {
      const region = (map.regions.find(region => inTiles(col, row, region.bounds)) ?? map.regions[0])!
      const { palette } = region
      const motif = region.motif && region.motif in TREES ? region.motif as keyof typeof TREES : 'glade'
      const x = col * side, y = row * side
      const open = walkableTile(map.geometry, col, row)
      const edges = NEIGHBORS.map(([dx, dy]) => !walkableTile(map.geometry, col + dx, row + dy))
      const seed = terrainSeed(col, row)
      ctx.fillStyle = palette.ground
      ctx.fillRect(x, y, side, side)
      ctx.save()
      ctx.beginPath()
      ctx.rect(x, y, side, side)
      ctx.clip()
      if (!open) {
        denseFloor(ctx, palette, x, y, side, edges, seed)
        woodlandFloor(ctx, palette, x, y, side, seed, false)
        if (edges.some(edge => !edge) || seed % 5 < 4) {
          if (atlas) {
            const center = x + side * (.45 + (seed % 5) * .025)
            const trunk = y + side * (.87 + (seed % 3) * .035)
            ctx.globalAlpha = .43
            stamp('roots', center, trunk + 4, .58)
            ctx.globalAlpha = 1
            stamp(TREES[motif][seed % 2]!, center, trunk, .72 + seed % 5 * .045)
            stamp(UNDERGROWTH[motif][seed % 3]!, x + (seed % 2 ? 11 : side - 10), y + side - 3, .31)
          } else forestEdge(ctx, palette, x, y, side, seed, motif)
        }
        ctx.restore()
        continue
      }

      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.strokeStyle = palette.shade
      ctx.lineWidth = side * .76
      ctx.globalAlpha = .31
      ctx.stroke(paths)
      ctx.strokeStyle = palette.path
      ctx.lineWidth = side * .52
      ctx.globalAlpha = .68
      ctx.stroke(paths)
      ctx.globalAlpha = .14
      ctx.strokeStyle = palette.light
      ctx.lineWidth = side * .35
      ctx.stroke(paths)
      ctx.globalAlpha = 1
      woodlandFloor(ctx, palette, x, y, side, seed, true)
      forestMargin(ctx, palette, x, y, side, edges, seed)
      const [north, east, south, west] = edges
      if (north || west) {
        plant(ctx, palette, x + (west ? 7 : (seed % 41 + 9)), y + (north ? 11 : 35), motif, seed)
        if (seed % 3 < 2) stone(ctx, palette, x + (west ? 7 : 43), y + (north ? 8 : 48), 9 + seed % 6)
      }
      if (south || east) plant(ctx, palette, x + (east ? side - 7 : 26), y + (south ? side - 4 : 30), motif, seed >>> 1)
      if (atlas && edges.some(Boolean)) {
        const px = x + (west ? 9 : east ? side - 9 : 15 + seed % 31)
        const py = y + (north ? 15 : south ? side - 3 : 16 + (seed >>> 11) % 33)
        const spread = side / 72
        ctx.fillStyle = palette.shade
        ctx.globalAlpha = .26
        ctx.beginPath()
        ctx.ellipse(px + 2, py + 1, 13 * spread, 5 * spread, (seed % 7 - 3) * .12, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = .52
        stamp('roots', px + 2, py + 3, spread * (.30 + seed % 4 * .04))
        ctx.globalAlpha = .77
        stamp(UNDERGROWTH[motif][seed % 3]!, px, py, .31 + (seed % 3) * .035)
        ctx.globalAlpha = 1
      }
      if (seed % 3 === 0) {
        const px = x + 17 + (seed >>> 9) % 26
        const py = y + 15 + (seed >>> 15) % 29
        ctx.globalAlpha = 0.55
        if (atlas) stamp(UNDERGROWTH[motif][seed >>> 15 & 1]!, px, py, 0.28)
        else plant(ctx, palette, px, py, motif, seed)
      }
      ctx.restore()
    }
  }
}

function landmarkArt(scene: Phaser.Scene, { kind, position, color }: MapLandmark): void {
  const g = scene.add.graphics(position).setDepth(-2)
  if (kind === 'runes') {
    g.fillStyle(color, 0.10).fillCircle(0, 0, 124)
    g.lineStyle(3, color, 0.65).strokeCircle(0, 0, 124).strokeCircle(0, 0, 104)
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6
      const x = Math.cos(angle) * 112
      const y = Math.sin(angle) * 112
      g.strokePoints([{ x, y: y - 7 }, { x: x + 5, y }, { x, y: y + 7 }, { x: x - 5, y }], true)
    }
  } else if (kind === 'web') {
    g.lineStyle(2, color, 0.56)
    for (const radius of [37, 64, 91]) {
      const ring = Array.from({ length: 8 }, (_, index) => {
        const angle = index * Math.PI / 4
        return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius * 0.74 }
      })
      g.strokePoints(ring, true)
      if (radius === 91) for (const { x, y } of ring) g.lineBetween(0, 0, x, y)
    }
  } else {
    g.fillStyle(color, 0.12).fillEllipse(0, 0, 118, 61)
    for (const [x, y, height] of [[-25, 4, 26], [-7, 1, 44], [11, 12, 31], [29, 0, 24]] as const) {
      g.fillStyle(color, 0.72).fillPoints([{ x: x - 9, y }, { x: x - 6, y: y - height + 6 },
        { x: x + 2, y: y - height }, { x: x + 10, y: y - height + 10 }, { x: x + 9, y }], true)
      g.lineStyle(2, 0xebffdf, 0.75).lineBetween(x + 2, y - height, x + 3, y - 4)
    }
  }
}

export class DungeonTerrain {
  private views = new Map<number, TerrainChunk>()
  private pending: number[] = []
  private lastView?: string
  private readonly columns: number
  private readonly rows: number
  private readonly size: number
  private readonly oasisMarker?: Phaser.GameObjects.Image
  private readonly candy?: CandyScenery
  private readonly prehistoric?:PrehistoricScenery

  constructor(private scene: Phaser.Scene, private map: DungeonMap) {
    this.columns = Math.ceil(map.geometry.columns / CHUNK)
    this.rows = Math.ceil(map.geometry.rows / CHUNK)
    this.size = map.geometry.tileSize * CHUNK
    if (map.planetBiome) planetScenery(scene,map)
    else if (map.bestiary === 'water') {
      const landmark = { reef: 'reef-arch', kelp: 'kelp-tall', ruins: 'ruin-portal', abyss: 'abyss-arch', temple: 'temple-dais' }
      const motif = map.regions[0]?.motif
      const frame = motif && motif in landmark ? landmark[motif as keyof typeof landmark] : landmark.reef
      for (const { position } of map.landmarks) waterImage(scene, position, frame, 128)?.setOrigin(.5, .82).setDepth(-2)
      if (motif === 'temple') {
        const { x, y } = map.zones[1]!.checkpoint
        waterImage(scene, { x: x + 110, y: y - 70 }, 'temple-gate', 122)?.setOrigin(.5, .82).setDepth(-2)
      }
    } else if (map.id === 'desierto-fase-2') {
      const anchor = map.landmarks[0]?.position
      if (anchor) {
        this.oasisMarker = desertImage(scene, anchor, 'obelisk-blue', 54)
          ?.setOrigin(.5,.95).setDepth(actorDepth(anchor.y)-.0003).setAlpha(.85)
        if(this.oasisMarker) scene.add.ellipse(anchor.x,anchor.y+2,35,10,0x231e14,.23).setDepth(-2.2)
      }
    } else if (map.bestiary === 'prehistoric') {
      this.prehistoric = new PrehistoricScenery(scene,map)
    } else if (map.bestiary === 'candy') {
      this.candy = new CandyScenery(scene, map)
      for (const landmark of map.landmarks) {
        if (!landmark.assetId || !this.candy.landmarks.has(landmark.assetId)) landmarkArt(scene, landmark)
      }
    } else if (map.bestiary !== 'desert') for (const landmark of map.landmarks) landmarkArt(scene, landmark)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.release)
    scene.events.once(Phaser.Scenes.Events.DESTROY, this.release)
  }

  update(camera: Phaser.Cameras.Scene2D.Camera, players: readonly Point[] = []): void {
    if (this.map.planetBiome) return
    const marker = this.oasisMarker
    if (marker) {
      const covered = players.some(p => p.y < marker.y && p.y > marker.y - marker.displayHeight &&
        Math.abs(p.x-marker.x) < marker.displayWidth/2+11)
      const alpha = covered ? .22 : .85
      if(marker.alpha!==alpha) marker.setAlpha(alpha)
    }
    this.candy?.update(camera, this.scene.time.now, players)
    this.prehistoric?.update(camera,this.scene.time.now,players)
    const halfWidth = camera.width / (2 * camera.zoom)
    const halfHeight = camera.height / (2 * camera.zoom)
    const x = camera.scrollX + camera.width / 2
    const y = camera.scrollY + camera.height / 2
    const left = this.column(x - halfWidth)
    const right = this.column(x + halfWidth)
    const top = this.row(y - halfHeight)
    const bottom = this.row(y + halfHeight)
    const view = `${left}/${right}/${top}/${bottom}`

    if (view !== this.lastView) {
      this.lastView = view
      this.pending = []
      const keep = new Set<number>()
      for (let row = Math.max(0, top - 1); row <= Math.min(this.rows - 1, bottom + 1); row++) {
        for (let col = Math.max(0, left - 1); col <= Math.min(this.columns - 1, right + 1); col++) {
          const index = row * this.columns + col
          keep.add(index)
          if (row >= top && row <= bottom && col >= left && col <= right) this.load(index)
          else if (!this.views.has(index)) this.pending.push(index)
        }
      }
      for (const [index, chunk] of this.views) if (!keep.has(index)) this.unload(index, chunk)
    }

    // Fill one neighboring chunk per update so scrolling usually meets a prepared texture.
    const next = this.pending.shift()
    if (next !== undefined && this.views.size < 12) this.load(next)
  }

  private column(x: number): number {
    return Math.max(0, Math.min(this.columns - 1, Math.floor(x / this.size)))
  }

  private row(y: number): number {
    return Math.max(0, Math.min(this.rows - 1, Math.floor(y / this.size)))
  }

  private load(index: number): void {
    if (this.views.has(index)) return
    const chunk = drawChunk(this.scene, this.map, index % this.columns * CHUNK, Math.floor(index / this.columns) * CHUNK, this.candy, this.prehistoric)
    this.views.set(index, chunk)
  }

  private unload(index: number, chunk: TerrainChunk): void {
    chunk.destroy()
    this.views.delete(index)
  }

  private release = (): void => {
    this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.release)
    this.scene.events.off(Phaser.Scenes.Events.DESTROY, this.release)
    for (const [index, chunk] of this.views) this.unload(index, chunk)
    this.pending.length = 0
    this.candy?.destroy()
    this.prehistoric?.destroy()
  }
}

export function gateArt(scene: Phaser.Scene, gate: Rectangle): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics({ x: gate.x, y: gate.y }).setDepth(1)
  const { width, height } = gate
  const left = -width / 2, top = -height / 2
  for (let y = top + 8; y < height / 2; y += 14) {
    g.fillStyle(0x172b27, .86).fillEllipse(0, y, width, 22)
    const lean = Math.round(Math.sin(y / 29) * width * .16)
    g.lineStyle(3, 0x645337, .9).lineBetween(left * .85, y + 5, width * .27 + lean, y - 6)
    g.lineStyle(2, 0x90b777, .65).lineBetween(left * .56, y + 1, width * .22 - lean, y + 6)
  }
  g.fillStyle(0x83dbc2, .22).fillCircle(0, 0, 21)
  g.fillStyle(0xd0f3db).fillPoints([{ x: 0, y: -11 }, { x: 9, y: 0 }, { x: 0, y: 11 }, { x: -9, y: 0 }], true)
  return g
}
