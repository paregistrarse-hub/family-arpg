import type { ClassId } from './characters.ts'
import type { Attribute } from './progression.ts'

export const SLOTS = ['helmet', 'amulet', 'armor', 'weapon', 'gloves', 'offhand', 'ring', 'boots', 'belt'] as const
export type Slot = typeof SLOTS[number]
export const SLOT_NAMES: Record<Slot, string> = {
  helmet: 'Casco', amulet: 'Amuleto', armor: 'Armadura', weapon: 'Arma', gloves: 'Guantes',
  offhand: 'Secundario', ring: 'Anillo', boots: 'Botas', belt: 'Cinturón',
}

interface ItemDefinition { name: string; slot: Slot; attribute: Attribute; role?: ClassId; frame: number }
export const ITEMS = {
  helmet: { name: 'Casco', slot: 'helmet', attribute: 'vitality', frame: 0 },
  amulet: { name: 'Amuleto', slot: 'amulet', attribute: 'energy', frame: 1 },
  armor: { name: 'Armadura', slot: 'armor', attribute: 'defense', frame: 2 },
  gloves: { name: 'Guantes', slot: 'gloves', attribute: 'strength', frame: 3 },
  boots: { name: 'Botas', slot: 'boots', attribute: 'agility', frame: 4 },
  belt: { name: 'Cinturón', slot: 'belt', attribute: 'vitality', frame: 5 },
  ring: { name: 'Anillo', slot: 'ring', attribute: 'luck', frame: 6 },
  sword: { name: 'Espada', slot: 'weapon', attribute: 'strength', role: 'warrior', frame: 7 },
  shield: { name: 'Escudo', slot: 'offhand', attribute: 'defense', role: 'warrior', frame: 8 },
  bow: { name: 'Arco', slot: 'weapon', attribute: 'strength', role: 'archer', frame: 9 },
  quiver: { name: 'Carcaj', slot: 'offhand', attribute: 'agility', role: 'archer', frame: 10 },
  spellbook: { name: 'Libro mágico', slot: 'weapon', attribute: 'power', role: 'mage', frame: 11 },
  orb: { name: 'Orbe', slot: 'offhand', attribute: 'energy', role: 'mage', frame: 12 },
  scepter: { name: 'Cetro', slot: 'weapon', attribute: 'power', role: 'summoner', frame: 13 },
  totem: { name: 'Tótem', slot: 'offhand', attribute: 'energy', role: 'summoner', frame: 14 },
} as const satisfies Record<string, ItemDefinition>
export type ItemKind = keyof typeof ITEMS
export const itemDefinition = (kind: ItemKind): ItemDefinition => ITEMS[kind]
export const ITEM_KINDS = Object.keys(ITEMS) as ItemKind[]

export const RARITIES = {
  common: { name: 'Común', weight: 50, extras: 0, color: 0xc3cdd5 },
  uncommon: { name: 'Poco común', weight: 28, extras: 1, color: 0x86e5a0 },
  rare: { name: 'Raro', weight: 15, extras: 2, color: 0x8abbff },
  epic: { name: 'Épico', weight: 6, extras: 3, color: 0xd7abff },
  legendary: { name: 'Legendario', weight: 1, extras: 3, color: 0xffc475 },
} as const
export type Rarity = keyof typeof RARITIES
export type AvailableRarity = Exclude<Rarity, 'legendary'>
export const DROP_RARITIES = ['common', 'uncommon', 'rare', 'epic'] as const
export const BACKPACK_CAPACITY = 30
