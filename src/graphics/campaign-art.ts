import Phaser from 'phaser'
import type { Point } from '../content/maps/types.ts'
import type { DetailLookup } from '../content/polish091/terrain.ts'
import { crops } from '../content/desert/crops.ts'

const desertAtlases = ['floor', 'terrain', 'fx', 'interactives', 'items'] as const
function atlas(scene: Phaser.Scene, folder: string, names: readonly string[]): void {
  for (const name of names) {
    const key = folder + '-' + name
    if (scene.textures.exists(key)) continue
    const base = new URL(`art/${folder}/${name}`, document.baseURI).href
    scene.load.atlas(key, base + '.png', base + '.json')
  }
}
export function preloadCampaignArt(scene: Phaser.Scene, world: string): void {
  if (world === 'desert') atlas(scene, 'desert', desertAtlases)
  else atlas(scene, 'polish-091', ['floors', world])
}
export function campaignFrames(scene: Phaser.Scene, world: string): DetailLookup {
  const keys = world === 'desert' ? desertAtlases.map(name => 'desert-' + name) : ['polish-091-floors', 'polish-091-' + world]
  const textures = keys.filter(key => scene.textures.exists(key)).map(key => scene.textures.get(key))
  return id => {
    const frame = textures.find(texture => texture.has(id))?.get(id)
    return frame && { image: frame.source.image as CanvasImageSource, x: frame.cutX, y: frame.cutY,
      width: frame.cutWidth, height: frame.cutHeight }
  }
}
const filtered = new WeakSet<Phaser.Textures.Texture>()
export function desertImage(scene: Phaser.Scene, point: Point, id: string, width: number, height?: number) {
  const key = desertAtlases.map(name => 'desert-' + name).find(key => scene.textures.exists(key) && scene.textures.get(key).has(id))
  if (!key) return
  const texture = scene.textures.get(key)
  if (!filtered.has(texture)) {
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
    filtered.add(texture)
  }
  const image = scene.add.image(point.x, point.y, key, id)
  return image.setDisplaySize(width, height ?? width * image.height / image.width)
}
export function desertCrop(element: HTMLElement, atlas: 'ui' | 'items', id: string): void {
  const data = crops[atlas]
  const entry = (data.frames as Record<string, { frame: { x: number; y: number; w: number; h: number } }>)[id]
  if (!entry) return
  const { x, y, w, h } = entry.frame
  element.style.aspectRatio = `${w} / ${h}`
  element.style.backgroundImage = `url("${new URL(`art/desert/${atlas}.png`, document.baseURI).href}")`
  element.style.backgroundSize = `${100 * data.meta.size.w / w}% ${100 * data.meta.size.h / h}%`
  element.style.backgroundPosition = `${100 * x / (data.meta.size.w - w)}% ${100 * y / (data.meta.size.h - h)}%`
}

export function preloadPolishBolts(scene: Phaser.Scene, poison: boolean): void {
  for (const name of poison ? ['arrow', 'arcane', 'spirit', 'poison'] : ['arrow', 'arcane', 'spirit']) {
    const key = 'polish-091-bolt-' + name
    if (scene.textures.exists(key)) continue
    scene.load.once('filecomplete-spritesheet-' + key, () => {
      scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST)
    })
    scene.load.spritesheet(key, new URL(`art/polish-091/vfx/${name}.png`, document.baseURI).href,
      { frameWidth: 128, frameHeight: 64 })
  }
}
