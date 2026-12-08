import type { ForestMotif, MapPalette } from '../content/maps/types.ts'

type Ink = MapPalette
const leaf = [
  '........ss........',
  '.....ssmmmmss.....',
  '...smmmhmmmmmms...',
  '..smmhhhmhmmhmms..',
  '.smmhhlhmmmmmmmms.',
  'smmmmhmhmmmhmmmmms',
  'smmhmhmmhhmmmmmmms',
  'smmmmmmhhhhmmhmmms',
  '.smmhmmmmhmmhmms..',
  '..smmmssmmmmmss...',
  '...sss..sssss.....',
]
const pine = [
  '........s.........',
  '.......sms........',
  '......smhms.......',
  '.....smmhmms......',
  '....smmhhmmms.....',
  '...smmhhmmmmms....',
  '.....mhhmmms......',
  '....mmmhhmmms.....',
  '...smmhhmmhmms....',
  '..smmmhmhhmmmms...',
  '.smmmmmmmmmmmmms..',
  'sssssssssssssssss.',
]
export type Motif = ForestMotif

function rect(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, width: number, height: number) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, width, height)
}

function oval(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, rx: number, ry: number) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}

export function tree(ctx: CanvasRenderingContext2D, x: number, y: number, ink: Ink, size: number, conifer: boolean): void {
  ctx.globalAlpha = 0.3
  oval(ctx, '#14231f', x + size * 4, y, size * 11, size * 4)
  ctx.globalAlpha = 1
  rect(ctx, ink.shade, x - size * 2, y - size * 10, size * 5, size * 11)
  rect(ctx, ink.path, x - size, y - size * 9, size * 2, size * 9)
  rect(ctx, ink.path, x - 3 * size, y - size, size * 3, size)
  const colors: Record<string, string> = { s: ink.shade, m: ink.moss, h: ink.light, l: '#d1d39a' }
  for (const [row, line] of (conifer ? pine : leaf).entries()) for (let col = 0; col < line.length; col++) {
    const color = colors[line[col]!]
    if (color) rect(ctx, color, Math.floor(x + (col - 9) * size), Math.floor(y + (row - 15) * size), Math.ceil(size), Math.ceil(size))
  }
}

export function plant(ctx: CanvasRenderingContext2D, ink: Ink, x: number, y: number, motif: Motif, variant: number): void {
  oval(ctx, ink.shade, x + 1, y + 1, 7, 2)
  if (motif === 'runes' && variant % 2 === 0) {
    ctx.globalAlpha = 0.24
    oval(ctx, ink.accent, x, y - 2, 8, 6)
    ctx.globalAlpha = 1
    rect(ctx, ink.light, x - 2, y - 8, 4, 8)
    rect(ctx, ink.accent, x - 1, y - 9, 2, 5)
    rect(ctx, ink.moss, x + 3, y - 5, 3, 5)
  } else if (motif === 'hollow' || motif === 'silk') {
    rect(ctx, ink.light, x, y - 4, 2, 5)
    rect(ctx, ink.light, x + 4, y - 1, 1, 3)
    rect(ctx, ink.accent, x - 2, y - 7, 6, 3)
    rect(ctx, ink.moss, x + 3, y - 3, 4, 2)
    rect(ctx, '#f4e3ba', x, y - 7, 1, 1)
  } else {
    for (let k = -2; k <= 2; k++) {
      const px = x + k * 2
      rect(ctx, ink.moss, px, y - 5 + Math.abs(k), 2, 6 - Math.abs(k))
      rect(ctx, ink.light, px, y - 6 + Math.abs(k), 1, k === 0 ? 5 : 2)
    }
    if (variant % 2 === 0) {
      rect(ctx, ink.accent, x - 5, y - 6, 3, 2)
      rect(ctx, motif === 'glade' ? '#eabaad' : ink.accent, x + 3, y - 8, 4, 3)
      rect(ctx, ink.light, x + 4, y - 7, 1, 1)
    }
  }
}

export function stone(ctx: CanvasRenderingContext2D, ink: Ink, x: number, y: number, w: number): void {
  oval(ctx, ink.shade, x + 2, y + 1, w * 0.7, 4)
  ctx.beginPath()
  ctx.moveTo(x - w / 2, y)
  ctx.lineTo(x - w / 3, y - 6)
  ctx.lineTo(x + w / 4, y - 8)
  ctx.lineTo(x + w / 2, y - 3)
  ctx.lineTo(x + w / 2, y + 1)
  ctx.closePath()
  ctx.fillStyle = ink.shade
  ctx.fill()
  ctx.globalAlpha = 0.55
  rect(ctx, ink.light, x - w / 4, y - 6, w / 2, 2)
  rect(ctx, ink.moss, x - w / 3, y - 4, w / 2, 3)
  ctx.globalAlpha = 1
}

export function terrainSeed(col: number, row: number): number {
  const varied = Math.imul(col + 71, 73856093) ^ Math.imul(row + 113, 19349663)
  return (varied ^ varied >>> 13) >>> 0
}

export function denseFloor(ctx: CanvasRenderingContext2D, ink: Ink, x: number, y: number, size: number,
  edges: readonly boolean[], seed: number): void {
  const [north, east, south, west] = edges
  const inset = (solid: boolean | undefined, step: number) => solid ? 0 : (3 + ((seed >>> step) & 7)) * size / 60
  ctx.beginPath()
  ctx.moveTo(x + inset(west, 0), y + inset(north, 2))
  ctx.lineTo(x + size * .29, y + inset(north, 5))
  ctx.lineTo(x + size * .62, y + inset(north, 8))
  ctx.lineTo(x + size - inset(east, 11), y + inset(north, 14))
  ctx.lineTo(x + size - inset(east, 17), y + size * .41)
  ctx.lineTo(x + size - inset(east, 20), y + size * .73)
  ctx.lineTo(x + size - inset(east, 23), y + size - inset(south, 3))
  ctx.lineTo(x + size * .57, y + size - inset(south, 6))
  ctx.lineTo(x + size * .28, y + size - inset(south, 9))
  ctx.lineTo(x + inset(west, 12), y + size - inset(south, 15))
  ctx.lineTo(x + inset(west, 19), y + size * .68)
  ctx.lineTo(x + inset(west, 21), y + size * .32)
  ctx.closePath()
  ctx.fillStyle = ink.shade
  ctx.fill()
}

// Draw only at chunk bake time. The dense side stays blocked; the scalloped fringe
// is leaf litter and shadow on walkable ground, not a second collision edge.
export function forestMargin(ctx: CanvasRenderingContext2D, ink: Ink, x: number, y: number, size: number,
  edges: readonly boolean[], seed: number): void {
  for (const [side, blocked] of edges.entries()) {
    if (!blocked) continue
    ctx.save()
    ctx.translate(x + size / 2, y + size / 2)
    ctx.rotate(side * Math.PI / 2)
    ctx.translate(-size / 2, -size / 2)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(size, 0)
    for (let step = 8; step >= 0; step--) {
      const ridge = (((seed >>> (side * 3 + step * 2)) & 15) + 6) * size / 76
      ctx.lineTo(step * size / 8, ridge)
    }
    ctx.closePath()
    ctx.fillStyle = ink.shade
    ctx.globalAlpha = 0.48
    ctx.fill()
    ctx.strokeStyle = ink.moss
    ctx.lineWidth = 1.5
    ctx.globalAlpha = 0.38
    ctx.stroke()
    for (let detail = 0; detail < 9; detail++) {
      const sample = terrainSeed(seed & 255, side * 9 + detail)
      const along = sample % size, offset = 3 + (sample >>> 9) % 18
      ctx.globalAlpha = .28 + (sample % 5) * .045
      oval(ctx, sample & 1 ? ink.moss : ink.light, along, offset, 1 + sample % 4, 1 + (sample >>> 16) % 2)
    }
    ctx.restore()
  }
}

export function woodlandFloor(ctx: CanvasRenderingContext2D, ink: Ink, x: number, y: number,
  size: number, seed: number, open: boolean): void {
  for (let layer = 0; layer < 5; layer++) {
    const px = x + ((seed >>> (layer * 4)) % size)
    const py = y + ((seed >>> (layer * 5 + 2)) % size)
    ctx.globalAlpha = open ? 0.22 : 0.13
    oval(ctx, layer % 2 ? ink.moss : ink.shade, px, py, 8 + (seed >>> layer) % 12, 4 + layer)
  }
  ctx.globalAlpha = open ? 0.38 : 0.29
  for (let detail = 0; detail < (open ? 43 : 24); detail++) {
    const local = terrainSeed(seed & 255, detail)
    const px = x + local % size
    const py = y + (local >>> 13) % size
    rect(ctx, detail % 5 === 0 ? ink.light : detail % 2 === 0 ? ink.moss : ink.shade,
      px, py, detail % 3 + 1, 1 + Number(detail % 7 === 0))
  }
  ctx.globalAlpha = 1
}

export function forestEdge(ctx: CanvasRenderingContext2D, ink: Ink, x: number, y: number, size: number,
  seed: number, motif: Motif): void {
  const conifer = motif === 'silk' || motif === 'runes' || seed % 3 === 0
  tree(ctx, x + 19, y + 32, ink, 1.65 + seed % 3 * 0.17, conifer)
  tree(ctx, x + 43, y + 52, ink, 1.6 + seed % 4 * 0.17, !conifer)
  if (seed % 3 !== 0) tree(ctx, x + 15, y + 59, ink, 1.33, conifer)
  stone(ctx, ink, x + 45, y + 24, 14)
  plant(ctx, ink, x + size - 8, y + size - 7, motif, seed)
  if (motif === 'silk' && seed % 3 === 0) {
    ctx.strokeStyle = '#b7b1c7'
    ctx.globalAlpha = 0.38
    ctx.beginPath()
    ctx.moveTo(x + 25, y + 25)
    ctx.quadraticCurveTo(x + 32, y + 39, x + 49, y + 27)
    ctx.moveTo(x + 30, y + 21)
    ctx.lineTo(x + 37, y + 39)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
}
