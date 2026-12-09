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
export const DROP_RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const
export const BACKPACK_CAPACITY = 30

export const LEGENDARY = {
  sword: { name: 'Colmillo ancestral', description: 'Un 25 % de probabilidad por ataque básico de infligir un corte adicional del 45 % del daño.' },
  bow: { name: 'Arco de las espinas', description: 'La primera flecha básica que impacta reduce la velocidad del objetivo un 25 % durante 1,4 s.' },
  spellbook: { name: 'Grimorio del bosque', description: 'El proyectil básico o la descarga eléctrica alcanza un enemigo visible adicional a 100 px, con un 45 % del daño.' },
  scepter: { name: 'Cetro del espíritu ancestral', description: 'Cada invocación crea una criatura adicional si invoca menos de tres; en caso contrario, sus criaturas infligen un 10 % más de daño.' },
} as const
export type LegendaryKind = keyof typeof LEGENDARY
export const isLegendaryKind = (kind: ItemKind): kind is LegendaryKind => Object.hasOwn(LEGENDARY, kind)

export const LEGENDARY_RULES = { cutChance: 0.25, bonusDamage: 0.45, slowFactor: 0.75,
  slowDuration: 1400, jumpRadius: 100, summonCap: 3, summonCapDamage: 1.10 } as const

export const GUARDIAN_SET = {
  name: 'Guardián ancestral',
  pieces: ['helmet', 'armor', 'gloves', 'boots', 'belt'] as readonly ItemKind[],
  lifePieces: 2, life: 8,
  defensePieces: 3, defense: 0.04,
  recoveryPieces: 5, recovery: 0.75,
} as const
