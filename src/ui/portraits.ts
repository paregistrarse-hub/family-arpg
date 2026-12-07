import { portraitPixels, type SpeciesId } from '../content/characters.ts'

const portraits = new Map<SpeciesId, HTMLImageElement>()
const requests = new WeakMap<HTMLCanvasElement, { species: SpeciesId; color: string }>()

// v0.4.1 canonical lateral sheets: the south idle pose is frame 0 (128×128).
// Use the very same body that appears in combat, not a separately drawn portrait.
// The crop contains the alpha bounds of all four original south idle frames.
const SOURCE = { x: 32, y: 12, width: 64, height: 88 } as const

export function drawPortrait(canvas: HTMLCanvasElement, species: SpeciesId, color: string): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const request = { species, color }
  requests.set(canvas, request)
  const isCurrent = () => requests.get(canvas) === request
  const provisional = () => {
    if (!isCurrent()) return
    const size = Math.floor(Math.min(canvas.width, canvas.height) / 13)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    portraitPixels(species, color, (x, y, fill) => {
      ctx.fillStyle = fill
      ctx.fillRect((x + 1.5) * size, (y + 1.5) * size, size, size)
    })
  }
  let portrait = portraits.get(species)
  if (!portrait) {
    portrait = new Image()
    portrait.src = new URL(`art/characters/species/${species}/lateral.png`, document.baseURI).href
    portraits.set(species, portrait)
  }
  const image = portrait
  const paint = () => {
    if (!isCurrent()) return
    if (image.naturalWidth < 128 || image.naturalHeight < 128) { provisional(); return }
    const scale = Math.min(canvas.width / SOURCE.width, canvas.height / SOURCE.height)
    const width = Math.round(SOURCE.width * scale)
    const height = Math.round(SOURCE.height * scale)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(image, SOURCE.x, SOURCE.y, SOURCE.width, SOURCE.height,
      Math.round((canvas.width - width) / 2), Math.round((canvas.height - height) / 2), width, height)
  }
  if (image.complete) {
    paint()
    return
  }
  // Avoid briefly displaying a different character while its canonical sheet loads.
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  image.addEventListener('load', paint, { once: true })
  image.addEventListener('error', provisional, { once: true })
}
