import sheet from '../../art-reference/prehistoria-093/L06/icons/equipment-32.json'
import url from '../../art-reference/prehistoria-093/L06/icons/equipment-32.png?url'
import fxSheet from '../../art-reference/prehistoria-093/L06/vfx/legendary.json?url'
import fxUrl from '../../art-reference/prehistoria-093/L06/vfx/legendary.png?url'
import { PREHISTORIC_SET, prehistoricSetPiece } from '../content/prehistoric/rewards.ts'
import { prehistoricLegendary, type Item } from '../domain/inventory.ts'
import type Phaser from 'phaser'

export const prehistoricItemFrame = (item: Item) => item.set === PREHISTORIC_SET.id
  ? prehistoricSetPiece(item.kind)?.icon : prehistoricLegendary(item)?.icon

export function prehistoricInventoryIcon(id: string) {
  if (!Object.hasOwn(sheet.frames, id)) return
  const match = (sheet.frames as Readonly<Record<string, { frame: { x:number;y:number;w:number;h:number } }>>)[id]
  if (match) return { ...match.frame, sheetWidth: sheet.meta.size.w, url }
}

/** Equipped weapons work outside Prehistory too; this opt-in preload avoids
 * pulling its dungeon art into the earlier four worlds. */
export function preloadPrehistoricRewardFx(scene: Phaser.Scene) {
  const key = 'prehistoric-fx-vfx/legendary'
  if (!scene.textures.exists(key)) scene.load.atlas(key, fxUrl, fxSheet)
}
