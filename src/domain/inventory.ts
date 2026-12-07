import { BACKPACK_CAPACITY, DROP_RARITIES, ITEMS, RARITIES, SLOTS, itemDefinition, type AvailableRarity, type ItemKind, type Slot } from '../content/items.ts'
import { ATTRIBUTES, PROGRESSION, type Attributes } from '../content/progression.ts'
import type { Character, PlayerProfile } from './roster.ts'
import { isRecord } from '../storage.ts'

export interface Item {
  id: string
  kind: ItemKind
  rarity: AvailableRarity
  level: number
  affixes: Attributes
  favorite?: true
}

export function validItemId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9_-]{1,240}$/i.test(value)
}

export function parseItem(value: unknown): Item | undefined {
  if (!isRecord(value) || !validItemId(value.id) || typeof value.kind !== 'string' || !Object.hasOwn(ITEMS, value.kind) ||
      !DROP_RARITIES.includes(value.rarity as AvailableRarity) || typeof value.level !== 'number' ||
      !Number.isInteger(value.level) || value.level < 1 || value.level > PROGRESSION.maxLevel ||
      !isRecord(value.affixes) || value.favorite !== undefined && value.favorite !== true) return
  const kind = value.kind as ItemKind
  const rarity = value.rarity as AvailableRarity
  const affixes: Attributes = {}
  const entries = Object.entries(value.affixes)
  if (entries.length !== RARITIES[rarity].extras) return
  for (const [attribute, amount] of entries) {
    if (!ATTRIBUTES.includes(attribute as keyof Attributes) || attribute === ITEMS[kind].attribute ||
        typeof amount !== 'number' || !Number.isInteger(amount) || amount < 1 || amount > affixPower(value.level)) return
    affixes[attribute as keyof Attributes] = amount
  }
  return { id: value.id, kind, rarity, level: value.level, affixes, ...(value.favorite ? { favorite: true } : {}) }
}

export const affixPower = (level: number) => 2 + Math.floor((level - 1) / 8)

export function itemModifiers(item: Item): Attributes {
  return { ...item.affixes, [ITEMS[item.kind].attribute]: 2 + Math.floor((item.level - 1) / 4) }
}

export function reasonToEquip(character: Character, item: Item): string | undefined {
  const { role } = itemDefinition(item.kind)
  if (role && character.role !== role) return 'Esta pieza pertenece a otra clase.'
  if (character.progression.level < item.level) return `Requiere nivel ${item.level}.`
}

export function equippedItems(character: Character) {
  return SLOTS.flatMap(slot => {
    const id = character.equipment[slot]
    const item = id && character.items?.find(entry => entry.id === id)
    return item && ITEMS[item.kind].slot === slot && !reasonToEquip(character, item) ? [item] : []
  })
}

export function backpack(character: Character): Item[] {
  const equipped = new Set(equippedItems(character).map(item => item.id))
  return (character.items ?? []).filter(item => !equipped.has(item.id))
}

export function equipmentModifiers(character: Character): Attributes {
  const modifiers: Attributes = {}
  for (const item of equippedItems(character)) {
    const bonus = itemModifiers(item)
    for (const key of ATTRIBUTES) if (bonus[key]) modifiers[key] = (modifiers[key] ?? 0) + bonus[key]
  }
  return modifiers
}

export type InventoryAction = { kind: 'equip' | 'favorite'; id: string } | { kind: 'unequip'; slot: Slot }

export function changeInventory(character: Character, action: InventoryAction): Character {
  if (action.kind === 'unequip') {
    if (!character.equipment[action.slot]) return character
    if (backpack(character).length >= BACKPACK_CAPACITY) throw new Error('La mochila está llena. Equipa otra pieza para hacer sitio.')
    const equipment = { ...character.equipment }
    delete equipment[action.slot]
    return { ...character, equipment }
  }
  const item = character.items?.find(candidate => candidate.id === action.id)
  if (!item) return character
  if (action.kind === 'favorite') return { ...character, items: character.items!.map(candidate =>
    candidate === item ? { ...candidate, favorite: candidate.favorite ? undefined : true } : candidate) }
  const message = reasonToEquip(character, item)
  if (message) throw new Error(message)
  const slot = ITEMS[item.kind].slot
  if (character.equipment[slot] === item.id) return character
  return { ...character, equipment: { ...character.equipment, [slot]: item.id } }
}

export function addToBackpack(character: Character, item: Item): Character {
  if (character.items?.some(existing => existing.id === item.id)) return character
  if (backpack(character).length >= BACKPACK_CAPACITY) throw new Error('Mochila llena. El objeto sigue en el suelo.')
  return { ...character, items: [...character.items ?? [], item] }
}

export function characterById(profiles: readonly PlayerProfile[], id: string): Character | undefined {
  for (const profile of profiles) {
    const character = profile.characters.find(entry => entry.id === id)
    if (character) return character
  }
}

export function replaceCharacter(profiles: PlayerProfile[], character: Character): PlayerProfile[] {
  return profiles.map(profile => profile.characters.some(entry => entry.id === character.id) ?
    { ...profile, characters: profile.characters.map(entry => entry.id === character.id ? character : entry) } : profile)
}
