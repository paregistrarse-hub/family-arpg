import { readEnemyManifest } from '../../src/graphics/enemy-manifest.ts'

const check = (condition, label) => { if (!condition) throw new Error(label) }

export async function inspectWaterArt() {
  const root = new URL('art/water/', document.baseURI)
  const enemiesRoot = new URL('art/enemies/water/', document.baseURI)
  const json = async (directory, file) => {
    const response = await fetch(new URL(file, directory))
    check(response.ok, file)
    return response.json()
  }
  const bitmap = async (directory, file) => {
    const response = await fetch(new URL(file, directory))
    check(response.ok && response.headers.get('content-type')?.includes('image/png'), file)
    return createImageBitmap(await response.blob())
  }
  const manifest = await json(root, 'manifest.json')
  const seen = new Set()
  let atlasRgba = 0
  for (const [atlas, spec] of Object.entries(manifest.atlases)) {
    const [image, data] = await Promise.all([bitmap(root, spec.image), json(root, spec.data)])
    const { width, height } = image
    check(width === spec.width && height === spec.height && width <= 2048 && height <= 2048, atlas + ' dimensions')
    atlasRgba += width * height * 4
    for (const [key, { frame, rotated, trimmed }] of Object.entries(data.frames)) {
      const entry = manifest.assets[key]
      check(!seen.has(key) && entry?.atlas === atlas && entry.frame === key, key + ' mapping')
      check(!rotated && !trimmed && !(frame.x < 0 || frame.y < 0) && frame.w > 0 && frame.h > 0 &&
        frame.x + frame.w <= width && frame.y + frame.h <= height, key + ' rectangle')
      seen.add(key)
    }
    image.close()
  }
  const raw = await json(enemiesRoot, 'manifest.json')
  const { enemies } = readEnemyManifest(raw, 'water')
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  let cells = 0
  for (const [id, spec] of enemies) {
    const image = await bitmap(enemiesRoot, raw.enemies[id].image)
    const columns = image.width / spec.width
    check(Number.isInteger(columns) && Number.isInteger(image.height / spec.height) && image.width <= 2048 &&
      image.height <= 2048, id + ' native sheet')
    canvas.width = spec.width
    canvas.height = spec.height
    for (const clip of Object.values(spec.clips)) for (const frame of clip.frames) {
      ctx.clearRect(0, 0, spec.width, spec.height)
      const y = Math.floor(frame / columns) * spec.height
      check(y + spec.height <= image.height, id + ' frame bounds')
      ctx.drawImage(image, (frame % columns) * spec.width, y, spec.width, spec.height, 0, 0, spec.width, spec.height)
      const rgba = ctx.getImageData(0, 0, spec.width, spec.height).data
      check(rgba.some((value, index) => index % 4 === 3 && value > 0), id + ' empty frame')
      cells++
    }
    image.close()
  }
  check(seen.size === 127 && Object.keys(manifest.atlases).length === 6 && cells === 192, 'water production asset counts')
  return { waterArtFrames: seen.size, waterDecodedAtlasMiB: atlasRgba / 2 ** 20, waterEnemyFrames: cells }
}
