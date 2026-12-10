import sheet from '../../art-reference/candy-092/candidates-D01/assets/equipment/equipment-32.json'
import url from '../../art-reference/candy-092/candidates-D01/assets/equipment/equipment-32.png?url'
import { CANDY_SET } from '../content/candy/rules.ts'
import { candyLegendary, type Item } from '../domain/inventory.ts'

export const CANDY_ITEM_TEXTURE = 'candy-equipment'
export const CANDY_ITEM_URL = url
export const CANDY_ITEM_ATLAS = sheet

export function candyItemFrame(item: Item): keyof typeof sheet.frames | undefined {
  const icon = candyLegendary(item)?.icon ?? (item.set === CANDY_SET.id ? `sugar-court-${item.kind}` : undefined)
  if (icon && Object.hasOwn(sheet.frames, icon)) return icon as keyof typeof sheet.frames
}

export function preloadCandyIcons(scene: import('phaser').Scene): void {
  if (!scene.textures.exists(CANDY_ITEM_TEXTURE)) scene.load.atlas(CANDY_ITEM_TEXTURE, CANDY_ITEM_URL, CANDY_ITEM_ATLAS)
}
