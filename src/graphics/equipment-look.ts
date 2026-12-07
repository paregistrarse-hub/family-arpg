import { ITEMS, RARITIES } from '../content/items.ts'
import { equippedItems } from '../domain/inventory.ts'
import type { Character } from '../domain/roster.ts'

// Slots and stable model IDs are shared by the portrait and the combat view.
// A body-layer resolver can select clips by model, species, pose and anchor when that art exists.
export function equipmentLook(character: Character) {
  return equippedItems(character).map(item => ({
    slot: ITEMS[item.kind].slot, model: item.kind, color: RARITIES[item.rarity].color,
    label: `${ITEMS[item.kind].name} · ${RARITIES[item.rarity].name}`,
  }))
}
