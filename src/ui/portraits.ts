import { COLORS, SPECIES, portraitPixels, type SpeciesId } from '../content/characters.ts'

export function drawPortrait(canvas: HTMLCanvasElement, species: SpeciesId, color: string): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const size = Math.floor(canvas.width / 13)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  portraitPixels(species, color, (x, y, fill) => {
    ctx.fillStyle = fill
    ctx.fillRect((x + 1.5) * size, (y + 1.5) * size, size, size)
  })
}

export function paintHome(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  const sky = ctx.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, '#121e33')
  sky.addColorStop(1, '#346467')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = '#f1cc8b'
  ctx.beginPath()
  ctx.arc(337, 116, 56, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#e5c28a'
  for (const [x, y] of [[121, 78], [189, 41], [242, 88], [415, 64], [458, 109], [285, 42], [97, 122]]) {
    ctx.fillRect(x!, y!, 3, 3)
  }

  const ridge = (color: string, heights: number[]) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, height)
    heights.forEach((y, index) => ctx.lineTo(index * width / (heights.length - 1), y))
    ctx.lineTo(width, height)
    ctx.fill()
  }
  ridge('#2b4d59', [194, 149, 176, 142, 189, 162, 199, 144, 178])
  ridge('#213e49', [231, 210, 216, 186, 218, 196, 209, 195, 234])
  ridge('#172d37', [249, 242, 248, 230, 240, 218, 241, 238, 250])

  for (const [x, base, size] of [[31, 285, 111], [68, 274, 81], [111, 274, 67], [442, 280, 100], [480, 286, 128], [400, 273, 61]] as const) {
    ctx.fillStyle = '#112330'
    ctx.fillRect(x - 3, base - size / 2, 6, size / 2)
    for (let tier = 0; tier < 3; tier++) {
      const y = base - size + tier * size / 5
      const spread = size * (0.18 + tier * 0.045)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + spread, y + size / 2)
      ctx.lineTo(x - spread, y + size / 2)
      ctx.fill()
    }
  }

  ctx.fillStyle = '#10212b'
  ctx.fillRect(0, 277, width, height - 277)
  const speciesIds = Object.keys(SPECIES) as SpeciesId[]
  speciesIds.forEach((species, index) => {
    const x = 138 + index * 64
    const y = [218, 207, 225, 214][index]!
    ctx.fillStyle = '#142938'
    ctx.fillRect(x - 5, y + 36, 58, 24)
    portraitPixels(species, COLORS[index]![1], (px, py, fill) => {
      ctx.fillStyle = fill
      ctx.fillRect(x + px * 5, y + py * 5, 5, 5)
    })
  })
  ctx.fillStyle = '#30514d'
  for (const [x, y, w] of [[37, 305, 39], [91, 292, 30], [206, 304, 54], [339, 312, 35], [403, 293, 56]]) {
    ctx.fillRect(x!, y!, w!, 2)
  }
}
