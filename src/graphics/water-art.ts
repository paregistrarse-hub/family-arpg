import Phaser from 'phaser'
import { interactivesCrops, interactivesSize, itemsCrops, itemsSize, uiCrops, uiSize } from '../content/water/assets.ts'
import type { Point } from '../content/maps/types.ts'
import type { WaterFrameLookup } from '../content/water/terrain.ts'

const atlases = ['floor', 'terrain', 'interactives', 'fx', 'items'] as const
const key = (atlas: string) => `water-${atlas}`
const root = () => new URL('art/water/', document.baseURI)
const filtered = new WeakSet<Phaser.Textures.Texture>()

export function preloadWater(scene: Phaser.Scene): void {
  for (const atlas of atlases) if (!scene.textures.exists(key(atlas))) {
    scene.load.atlas(key(atlas), new URL(`${atlas}.png`, root()).href, new URL(`${atlas}.json`, root()).href)
  }
}

export function waterFrames(scene: Phaser.Scene): WaterFrameLookup {
  const textures = atlases.filter(atlas => scene.textures.exists(key(atlas))).map(atlas => scene.textures.get(key(atlas)))
  return id => {
    const frame = textures.find(texture => texture.has(id))?.get(id)
    return frame && { image: frame.source.image as CanvasImageSource, x: frame.cutX, y: frame.cutY,
      width: frame.cutWidth, height: frame.cutHeight }
  }
}

export function waterImage(scene: Phaser.Scene, point: Point, id: string, width: number, height?: number) {
  const atlas = atlases.find(atlas => scene.textures.exists(key(atlas)) && scene.textures.get(key(atlas)).has(id))
  if (!atlas) return
  const texture = scene.textures.get(key(atlas))
  if (!filtered.has(texture)) {
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
    filtered.add(texture)
  }
  const image = scene.add.image(point.x, point.y, key(atlas), id)
  return image.setDisplaySize(width, height ?? width * image.height / image.width)
}

const crops = { ui: uiCrops, items: itemsCrops, interactives: interactivesCrops }
const sizes = { ui: uiSize, items: itemsSize, interactives: interactivesSize }

export function waterCrop(element: HTMLElement, atlas: keyof typeof crops, id: string): void {
  const frame = (crops[atlas] as Readonly<Record<string, readonly number[]>>)[id]
  if (!frame) return
  const [x, y, width, height] = frame as readonly [number, number, number, number]
  const [totalWidth, totalHeight] = sizes[atlas]
  element.style.aspectRatio = `${width} / ${height}`
  element.style.backgroundImage = `url("${new URL(`${atlas}.png`, root()).href}")`
  element.style.backgroundSize = `${100 * totalWidth / width}% ${100 * totalHeight / height}%`
  element.style.backgroundPosition = `${100 * x / (totalWidth - width)}% ${100 * y / (totalHeight - height)}%`
  element.style.backgroundRepeat = 'no-repeat'
}
