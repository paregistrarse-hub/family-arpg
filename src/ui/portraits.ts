import { portraitPixels, type SpeciesId } from '../content/characters.ts'

const portraits = new Map<SpeciesId, HTMLImageElement>()
const requests = new WeakMap<HTMLCanvasElement, { species: SpeciesId; color: string }>()

export function drawPortrait(canvas: HTMLCanvasElement, species: SpeciesId, color: string): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const request = { species, color }
  requests.set(canvas, request)
  let portrait = portraits.get(species)
  if (!portrait) {
    portrait = new Image()
    portrait.src = new URL(`assets/wildverse/${species}-portrait.png`, document.baseURI).href
    portraits.set(species, portrait)
  }
  const image = portrait
  const paint = () => {
    if (requests.get(canvas) !== request || !image.naturalWidth) return
    const scale = Math.min(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight)
    const width = Math.round(image.naturalWidth * scale)
    const height = Math.round(image.naturalHeight * scale)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height)
  }
  if (image.complete && image.naturalWidth) {
    paint()
    return
  }
  if (!image.complete) image.addEventListener('load', paint, { once: true })
  const size = Math.floor(canvas.width / 13)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  portraitPixels(species, color, (x, y, fill) => {
    ctx.fillStyle = fill
    ctx.fillRect((x + 1.5) * size, (y + 1.5) * size, size, size)
  })
}
