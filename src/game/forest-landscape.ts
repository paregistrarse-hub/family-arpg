import type { MapPalette, MapRegion } from '../content/maps/types.ts'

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
export type Motif = NonNullable<MapRegion['motif']>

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
