import type { SpeciesId } from '../content/characters.ts'

const sheets = new Map<SpeciesId, Promise<HTMLImageElement | undefined>>()
const requests = new WeakMap<HTMLCanvasElement, symbol>()
// Cell zero of the gameplay chibi sheet is the south idle. This crop fits all four species.
const SOURCE = { x: 7, y: 3, width: 78, height: 81 } as const

function portraitSheet(species: SpeciesId): Promise<HTMLImageElement | undefined> {
  const cached = sheets.get(species)
  if (cached) return cached
  const portrait = new Image()
  const sheet = new Promise<HTMLImageElement | undefined>(resolve => {
    portrait.onload = () => resolve(portrait)
    portrait.onerror = () => {
      sheets.delete(species)
      resolve(undefined)
    }
    portrait.src = new URL(`art/characters/species/${species}/chibi.png`, document.baseURI).href
  })
  sheets.set(species, sheet)
  return sheet
}

export function drawPortrait(canvas: HTMLCanvasElement, species: SpeciesId): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const request = Symbol()
  requests.set(canvas, request)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  void portraitSheet(species).then(image => {
    if (!image || requests.get(canvas) !== request) return
    const scale = Math.min(canvas.width / SOURCE.width, canvas.height / SOURCE.height)
    const width = Math.round(SOURCE.width * scale)
    const height = Math.round(SOURCE.height * scale)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(image, SOURCE.x, SOURCE.y, SOURCE.width, SOURCE.height,
      Math.round((canvas.width - width) / 2), Math.round((canvas.height - height) / 2), width, height)
  })
}
