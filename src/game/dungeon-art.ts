import Phaser from 'phaser'
import type { DungeonMap, MapChest, MapLandmark, MapPalette, MapZone, Rectangle } from '../content/maps/types.ts'
import { inTiles, walkableTile } from '../domain/map-geometry.ts'

const CHUNK = 5

const canopy = [
  '........dd........',
  '......ddmmd.......',
  '....ddmmhmmdd.....',
  '...dmmhhmmmmmdd...',
  '..dmhhhmhmmhmmmd..',
  '.dmmmhhmmmmhmmmmd.',
  'dmmhmhmmhhmmmmmmmd',
  'dmmmmmmhhhhmmhmmmd',
  'dmmhmmmmhmmhhmmmmd',
  '.dmmmddmmhmmmddd..',
  '..ddd..ddddd......',
  '.......dccd.......',
  '......dcccd.......',
  '.....dc..cdd......',
]

function leaves(ctx: CanvasRenderingContext2D, x: number, y: number, palette: MapPalette, scale = 1): void {
  ctx.fillStyle = palette.shade
  ctx.fillRect(x - 9 * scale, y - 2 * scale, 18 * scale, 6 * scale)
  const ink: Record<string, string> = { d: palette.shade, m: palette.moss, h: palette.light, c: palette.path }
  for (const [row, line] of canopy.entries()) for (let col = 0; col < line.length; col++) {
    const color = ink[line[col]!]
    if (!color) continue
    ctx.fillStyle = color
    ctx.fillRect(x + (col - 9) * scale, y + (row - 11) * scale, scale, scale)
  }
}

function grass(ctx: CanvasRenderingContext2D, x: number, y: number, palette: MapPalette, flower: boolean): void {
  ctx.fillStyle = palette.shade
  ctx.fillRect(x - 3, y, 9, 2)
  ctx.fillStyle = palette.moss
  ctx.fillRect(x - 2, y - 3, 1, 3)
  ctx.fillRect(x, y - 5, 1, 6)
  ctx.fillRect(x + 2, y - 3, 1, 4)
  ctx.fillRect(x + 4, y - 4, 1, 3)
  ctx.fillStyle = palette.light
  ctx.fillRect(x, y - 5, 1, 2)
  ctx.fillRect(x + 4, y - 4, 1, 1)
  if (flower) {
    ctx.fillStyle = palette.accent
    ctx.fillRect(x + 3, y - 6, 3, 2)
    ctx.fillRect(x - 3, y - 4, 2, 1)
  }
}

function drawChunk(scene: Phaser.Scene, map: DungeonMap, startX: number, startY: number): void {
  const { columns, rows, tileSize } = map.geometry
  const side = Math.min(60, Math.floor(tileSize / 2))
  const scale = tileSize / side
  const width = Math.min(CHUNK, columns - startX) * side
  const height = Math.min(CHUNK, rows - startY) * side
  const key = `map-${map.id}-${startX}-${startY}`
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, width, height)
    if (!texture) return
    const ctx = texture.getContext()
    ctx.imageSmoothingEnabled = false
    ctx.translate(-startX * side, -startY * side)
    ctx.fillStyle = '#13232b'
    ctx.fillRect(startX * side, startY * side, width, height)
    for (let row = startY; row < startY + height / side; row++) {
      for (let col = startX; col < startX + width / side; col++) {
        const palette = (map.regions.find(region => inTiles(col, row, region.bounds)) ?? map.regions[0])!.palette
        const x = col * side, y = row * side
        const open = walkableTile(map.geometry, col, row)
        ctx.fillStyle = open ? palette.ground : palette.shade
        ctx.fillRect(x, y, side, side)
        if (!open) {
          if ([[-1,0],[1,0],[0,-1],[0,1]].some(([dx, dy]) => walkableTile(map.geometry, col + dx!, row + dy!))) {
            leaves(ctx, x + 18, y + 25, palette, 2)
            leaves(ctx, x + 41, y + 40, palette, 2)
            leaves(ctx, x + 22, y + 51, palette)
            grass(ctx, x + 48, y + 52, palette, true)
            grass(ctx, x + 12, y + 56, palette, false)
          }
          continue
        }

        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, side, side)
        ctx.clip()
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        for (const path of map.paths) {
          ctx.beginPath()
          for (const [index, at] of path.entries()) {
            if (index === 0) ctx.moveTo(at.x / scale, at.y / scale)
            else ctx.lineTo(at.x / scale, at.y / scale)
          }
          ctx.strokeStyle = palette.shade
          ctx.lineWidth = 37
          ctx.stroke()
          ctx.strokeStyle = palette.path
          ctx.lineWidth = 32
          ctx.stroke()
        }
        ctx.restore()

        for (let detail = 0; detail < 32; detail++) {
          const px = x + (detail * 29 + row * 7) % (side - 4)
          const py = y + (detail * 19 + col * 13) % (side - 4)
          ctx.fillStyle = detail % 4 === 0 ? palette.light : detail % 2 === 0 ? palette.moss : palette.ground
          ctx.fillRect(px, py, detail % 3 + 1, 1)
          if (detail % 4 === 1 && px > x + 4 && py > y + 7) grass(ctx, px, py, palette, detail % 8 === 1)
        }
      }
    }
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
    texture.refresh()
  }
  scene.add.image(startX * tileSize, startY * tileSize, key).setOrigin(0)
    .setDisplaySize(width * scale, height * scale).setDepth(-4)
}

function sign(scene: Phaser.Scene, zone: MapZone): void {
  const { x, y } = zone.checkpoint
  const g = scene.add.graphics({ x, y }).setDepth(-1)
  g.fillStyle(0x1b2c33, 0.7).fillEllipse(0, 0, 126, 67)
  g.lineStyle(2, 0x7adac3, 0.8).strokeEllipse(0, 0, 119, 62)
  g.fillStyle(0x294e55).fillRect(-12, -32, 24, 33)
  g.fillStyle(0x89e4ce).fillRect(-4, -26, 8, 8).fillRect(-2, -15, 4, 7)
  scene.add.text(x, y - 47, zone.name, {
    fontFamily: 'monospace', fontSize: '15px', color: '#e0fff3', stroke: '#162330', strokeThickness: 4,
  }).setOrigin(0.5).setDepth(1)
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

export function paintDungeon(scene: Phaser.Scene, map: DungeonMap): void {
  for (let row = 0; row < map.geometry.rows; row += CHUNK) {
    for (let col = 0; col < map.geometry.columns; col += CHUNK) drawChunk(scene, map, col, row)
  }
  for (const landmark of map.landmarks) landmarkArt(scene, landmark)
  for (const zone of map.zones) sign(scene, zone)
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

export function chestArt(scene: Phaser.Scene, chest: MapChest, opened: boolean): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics(chest.position).setDepth(1)
  g.fillStyle(0x172129, 0.78).fillEllipse(0, 9, 43, 16)
  g.fillStyle(0x50342e).fillRect(-16, -9, 32, 23)
  g.fillStyle(opened ? 0x836549 : 0xe7b15f).fillRect(-16, -9, 32, 5).fillRect(-11, 3, 22, 3)
  g.fillStyle(opened ? 0x261e28 : 0xffe6a3).fillRect(-4, -5, 8, 8)
  if (opened) g.fillStyle(0x2d2330).fillRect(-13, -4, 26, 6)
  return g
}
