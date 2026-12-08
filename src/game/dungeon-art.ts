import { forestAtlas } from '../graphics/enrichment.ts'
import Phaser from 'phaser'
import type { DungeonMap, MapLandmark, Rectangle } from '../content/maps/types.ts'
import { forestEdge, plant, stone, terrainSeed } from './forest-landscape.ts'
import { inTiles, walkableTile } from '../domain/map-geometry.ts'

const CHUNK = 5

function drawChunk(scene: Phaser.Scene, map: DungeonMap, startX: number, startY: number):
  { key: string; image: Phaser.GameObjects.Image } | undefined {
  const { columns, rows, tileSize } = map.geometry
  const side = Math.min(60, Math.floor(tileSize / 2))
  const scale = tileSize / side
  const width = Math.min(CHUNK, columns - startX) * side
  const height = Math.min(CHUNK, rows - startY) * side
  const key = `map-${map.id}-${startX}-${startY}`
  if (!scene.textures.exists(key)) {
    const canvas = Phaser.Display.Canvas.CanvasPool.create2D(scene, width, height)
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      Phaser.Display.Canvas.CanvasPool.remove(canvas)
      return
    }
    ctx.imageSmoothingEnabled = false
    const atlas = scene.textures.exists(forestAtlas) ? scene.textures.get(forestAtlas) : undefined
    const trees = { glade: ['tree-oak', 'tree-autumn'], trail: ['tree-oak', 'tree-pine'],
      hollow: ['tree-mushroom', 'tree-dead'], silk: ['tree-dead', 'tree-pine'], runes: ['tree-wisteria', 'tree-pine'] }
    function stamp(name: string, x: number, y: number, size = 1): void {
      const frame = atlas?.get(name)
      if (!frame) return
      ctx!.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight,
        Math.round(x - frame.cutWidth * size / 2), Math.round(y - frame.cutHeight * size),
        Math.round(frame.cutWidth * size), Math.round(frame.cutHeight * size))
    }
    ctx.translate(-startX * side, -startY * side)
    ctx.fillStyle = '#13232b'
    ctx.fillRect(startX * side, startY * side, width, height)
    for (let row = startY; row < startY + height / side; row++) {
      for (let col = startX; col < startX + width / side; col++) {
        const region = (map.regions.find(region => inTiles(col, row, region.bounds)) ?? map.regions[0])!
        const { palette, motif = 'glade' } = region
        const x = col * side, y = row * side
        const open = walkableTile(map.geometry, col, row)
        const edges = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => !walkableTile(map.geometry, col + dx!, row + dy!))
        const seed = terrainSeed(col, row)
        ctx.fillStyle = open ? palette.ground : palette.shade
        ctx.fillRect(x, y, side, side)
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, side, side)
        ctx.clip()
        if (!open) {
          if (edges.some(edge => !edge) || seed % 5 < 3) {
            if (atlas) {
              stamp(trees[motif][seed % 2]!, x + side / 2, y + side - 4, 0.85 + seed % 4 * 0.04)
              stamp(seed % 2 ? 'rock-moss' : 'bush-green', x + 12, y + side - 3, 0.34)
            } else forestEdge(ctx, palette, x, y, side, seed, motif)
          }
          ctx.restore()
          continue
        }

        const sunlight = Math.sin((col + 2 * row) * 0.63)
        ctx.fillStyle = sunlight > 0 ? palette.light : palette.shade
        ctx.globalAlpha = Math.abs(sunlight) * 0.065
        ctx.fillRect(x, y, side, side)
        ctx.globalAlpha = 1
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        for (const path of map.paths) {
          ctx.beginPath()
          for (const [index, at] of path.entries()) {
            if (index === 0) ctx.moveTo(at.x / scale, at.y / scale)
            else ctx.lineTo(at.x / scale, at.y / scale)
          }
          ctx.strokeStyle = palette.shade
          ctx.lineWidth = 39 + seed % 2
          ctx.stroke()
          ctx.strokeStyle = palette.path
          ctx.lineWidth = 31
          ctx.stroke()
          ctx.globalAlpha = 0.12
          ctx.strokeStyle = palette.light
          ctx.lineWidth = 20
          ctx.stroke()
          ctx.globalAlpha = 1
        }
        ctx.globalAlpha = 0.35
        for (let detail = 0; detail < 34; detail++) {
          const px = x + (detail * 29 + seed % 61) % side
          const py = y + (detail * 19 + (seed >>> 10) % 61) % side
          ctx.fillStyle = detail % 4 === 0 ? palette.light : detail % 2 === 0 ? palette.moss : palette.shade
          ctx.fillRect(px, py, detail % 3 + 1, 1 + Number(detail % 7 === 0))
        }
        ctx.globalAlpha = 1
        ctx.fillStyle = palette.shade
        ctx.globalAlpha = 0.31
        if (edges[0]) ctx.fillRect(x, y, side, 8)
        if (edges[3]) ctx.fillRect(x, y, 7, side)
        ctx.globalAlpha = 1
        const [north, east, south, west] = edges
        if (north || west) {
          plant(ctx, palette, x + (west ? 7 : (seed % 41 + 9)), y + (north ? 11 : 35), motif, seed)
          if (seed % 3 < 2) stone(ctx, palette, x + (west ? 7 : 43), y + (north ? 8 : 48), 9 + seed % 6)
        }
        if (south || east) plant(ctx, palette, x + (east ? side - 7 : 26), y + (south ? side - 4 : 30), motif, seed >>> 1)
        if (seed % 4 < 2) {
          ctx.globalAlpha = 0.12
          ctx.fillStyle = palette.accent
          const offset = (seed >>> 7) % 12
          ctx.beginPath()
          ctx.ellipse(x + 24 + offset, y + 32, 16, 5, -0.58, 0, Math.PI * 2)
          ctx.ellipse(x + 21 + offset, y + 38, 9, 3, -0.44, 0, Math.PI * 2)
          ctx.fill()
          ctx.globalAlpha = 1
        }
        if (seed % 3 === 0) {
          const px = x + 17 + (seed >>> 9) % 26
          const py = y + 15 + (seed >>> 15) % 29
          ctx.globalAlpha = 0.55
          if (atlas) stamp({ glade: 'flowers-yellow', trail: 'fern-wide', hollow: 'mushrooms-purple',
            silk: 'roots', runes: 'crystal' }[motif], px, py, 0.31)
          else plant(ctx, palette, px, py, motif, seed)
        }
        ctx.restore()
      }
    }
    // The terrain is immutable. Register the finished canvas to upload it once, without a pixel readback.
    const texture = scene.textures.create(key, canvas)
    if (!texture) {
      Phaser.Display.Canvas.CanvasPool.remove(canvas)
      return
    }
    texture.add('__BASE', 0, 0, 0, width, height)
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
  }
  const image = scene.add.image(startX * tileSize, startY * tileSize, key).setOrigin(0)
    .setDisplaySize(width * scale, height * scale).setDepth(-4)
  return { key, image }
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
  private views = new Map<number, NonNullable<ReturnType<typeof drawChunk>>>()
  private pending: number[] = []
  private lastView?: string
  private readonly columns: number
  private readonly rows: number
  private readonly size: number

  constructor(private scene: Phaser.Scene, private map: DungeonMap) {
    this.columns = Math.ceil(map.geometry.columns / CHUNK)
    this.rows = Math.ceil(map.geometry.rows / CHUNK)
    this.size = map.geometry.tileSize * CHUNK
    for (const landmark of map.landmarks) landmarkArt(scene, landmark)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.release)
    scene.events.once(Phaser.Scenes.Events.DESTROY, this.release)
  }

  update(camera: Phaser.Cameras.Scene2D.Camera): void {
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
    if (next !== undefined) this.load(next)
  }

  private column(x: number): number {
    return Math.max(0, Math.min(this.columns - 1, Math.floor(x / this.size)))
  }

  private row(y: number): number {
    return Math.max(0, Math.min(this.rows - 1, Math.floor(y / this.size)))
  }

  private load(index: number): void {
    if (this.views.has(index)) return
    const chunk = drawChunk(this.scene, this.map, index % this.columns * CHUNK, Math.floor(index / this.columns) * CHUNK)
    if (chunk) this.views.set(index, chunk)
  }

  private unload(index: number, chunk: NonNullable<ReturnType<typeof drawChunk>>): void {
    chunk.image.destroy()
    if (this.scene.textures.exists(chunk.key)) this.scene.textures.remove(chunk.key)
    this.views.delete(index)
  }

  private release = (): void => {
    this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.release)
    this.scene.events.off(Phaser.Scenes.Events.DESTROY, this.release)
    for (const [index, chunk] of this.views) this.unload(index, chunk)
    this.pending.length = 0
  }
}

export function gateArt(scene: Phaser.Scene, gate: Rectangle): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics({ x: gate.x, y: gate.y }).setDepth(1)
  const { width, height } = gate
  g.fillStyle(0x1f3842, 0.92).fillRoundedRect(-width / 2, -height / 2, width, height, 8)
  g.lineStyle(3, 0x9be4db, 0.75).strokeRoundedRect(-width / 2 + 5, -height / 2 + 5, width - 10, height - 10, 5)
  for (let y = -height / 2 + 26; y < height / 2 - 8; y += 37) {
    g.lineBetween(-width / 2 + 13, y + 8, width / 2 - 13, y - 8)
  }
  g.fillStyle(0xd0f3db).fillPoints([{ x: 0, y: -11 }, { x: 9, y: 0 }, { x: 0, y: 11 }, { x: -9, y: 0 }], true)
  return g
}
