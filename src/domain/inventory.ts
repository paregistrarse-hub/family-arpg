import { PLANET_LEGENDARIES, ASTRAL_SET, type PlanetLegendary } from '../content/planet/rewards.ts'
import { PREHISTORIC_LEGENDARIES, PREHISTORIC_SET, prehistoricSetPiece, type PrehistoricLegendary } from '../content/prehistoric/rewards.ts'
import { CANDY_LEGENDARIES, CANDY_SET } from '../content/candy/rules.ts'
import { desertEquipment, type DesertLegendary } from '../content/desert/equipment.ts'
import { WATER_ITEMS } from '../content/water/equipment.ts'
import { VILLAGE_ALPHA } from '../content/village-alpha.ts'
import { BACKPACK_CAPACITY, DROP_RARITIES, ITEMS, RARITIES, SLOTS, itemDefinition, GUARDIAN_SET, LEGENDARY, isLegendaryKind, type Rarity, type ItemKind, type Slot } from '../content/items.ts'
import { ATTRIBUTES, PROGRESSION, type Attributes } from '../content/progression.ts'
import type { Character, PlayerProfile } from './roster.ts'
import { isRecord } from '../storage.ts'

export type WaterLegendary = typeof WATER_ITEMS.legendary[number]

export type CandyLegendary = typeof CANDY_LEGENDARIES[number]

export interface Item {
  id: string
  kind: ItemKind
  rarity: Rarity
  level: number
  affixes: Attributes
  favorite?: true
  set?: typeof ASTRAL_SET.id | 'guardian' | 'ancestral-reef' | 'eternal-dynasty' | typeof CANDY_SET.id | typeof PREHISTORIC_SET.id
  variant?: PlanetLegendary['id'] | WaterLegendary['id'] | DesertLegendary['id'] | CandyLegendary['id'] | PrehistoricLegendary['id']
  upgrade?: number
}

export function validItemId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9_-]{1,240}$/i.test(value)
}

export const parseItem = (value: unknown) => parseSavedItem(value, true, true, true)

export function parseSavedItem(value: unknown, candy: boolean, prehistoric = false, planet = false): Item | undefined {
  if (!isRecord(value) || !validItemId(value.id) || typeof value.kind !== 'string' || !Object.hasOwn(ITEMS, value.kind) ||
      !DROP_RARITIES.includes(value.rarity as Rarity) || typeof value.level !== 'number' ||
      !Number.isInteger(value.level) || value.level < 1 || value.level > PROGRESSION.maxLevel ||
      !isRecord(value.affixes) || value.favorite !== undefined && value.favorite !== true) return
  const kind = value.kind as ItemKind
  const rarity = value.rarity as Rarity
  const variant = [...WATER_ITEMS.legendary, ...desertEquipment.legendaries, ...(candy ? CANDY_LEGENDARIES : []), ...(prehistoric ? PREHISTORIC_LEGENDARIES : []), ...(planet ? PLANET_LEGENDARIES : [])].find(item => item.id === value.variant)
  if (rarity === 'legendary' && !isLegendaryKind(kind) ||
      value.variant !== undefined && (!variant || variant.kind !== kind || rarity !== 'legendary' || value.set !== undefined)) return
  const set = value.set
  if (set !== undefined && !(set === 'guardian' && GUARDIAN_SET.pieces.includes(kind) ||
      planet && set === ASTRAL_SET.id && (rarity === 'rare' || rarity === 'epic') && ASTRAL_SET.pieces.some(piece=>piece===kind) ||
      set === 'ancestral-reef' && (rarity === 'rare' || rarity === 'epic') && WATER_ITEMS.set.pieces.some(piece => piece.kind === kind) ||
      set === 'eternal-dynasty' && (rarity === 'rare' || rarity === 'epic') && desertEquipment.set.pieces.some(piece => piece === kind) ||
      candy && set === CANDY_SET.id && (rarity === 'rare' || rarity === 'epic') && CANDY_SET.pieces.includes(kind) ||
      prehistoric && set === PREHISTORIC_SET.id && (rarity === 'rare' || rarity === 'epic') && PREHISTORIC_SET.pieces.some(piece => piece === kind))) return
  if (value.upgrade !== undefined && (typeof value.upgrade !== 'number' || !Number.isInteger(value.upgrade) ||
      value.upgrade < 1 || value.upgrade > VILLAGE_ALPHA.forge.maxUpgrade)) return
  const affixes: Attributes = {}
  const entries = Object.entries(value.affixes)
  if (entries.length !== RARITIES[rarity].extras) return
  for (const [attribute, amount] of entries) {
    if (!ATTRIBUTES.includes(attribute as keyof Attributes) || attribute === ITEMS[kind].attribute ||
        typeof amount !== 'number' || !Number.isInteger(amount) || amount < 1 || amount > affixPower(value.level)) return
    affixes[attribute as keyof Attributes] = amount
  }
  return { id: value.id, kind, rarity, level: value.level, affixes, ...(value.favorite ? { favorite: true } : {}), ...(set ? { set } : {}), ...(variant ? { variant: variant.id } : {}), ...(value.upgrade ? { upgrade: value.upgrade } : {}) }
}

export const affixPower = (level: number) => 2 + Math.floor((level - 1) / 8)

export function itemModifiers(item: Item): Attributes {
  const affixes = { ...item.affixes }
  const legendary = item.rarity === 'legendary'
  const premium = legendary ? affixPower(item.level) : 0
  // Apply the rarity rule to existing saved weapons as well, without changing their serialized rolls.
  if (legendary) for (const attribute of ATTRIBUTES) if (affixes[attribute] !== undefined) affixes[attribute] = premium
  return { ...affixes, [ITEMS[item.kind].attribute]: 2 + Math.floor((item.level - 1) / 4) + (item.upgrade ?? 0) + premium }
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

export function equipmentModifiers(character: Character, items = equippedItems(character)): Attributes {
  const modifiers: Attributes = {}
  for (const item of items) {
    const bonus = itemModifiers(item)
    for (const key of ATTRIBUTES) if (bonus[key]) modifiers[key] = (modifiers[key] ?? 0) + bonus[key]
  }
  return modifiers
}

export type InventoryAction = { kind: 'equip' | 'favorite' | 'destroy'; id: string } | { kind: 'unequip'; slot: Slot }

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
  if (action.kind === 'destroy') {
    if (item.favorite) throw new Error('Quita la marca de favorito antes de destruir.')
    if (Object.values(character.equipment).includes(item.id)) throw new Error('Desequipa la pieza antes de destruir.')
    return { ...character, items: character.items!.filter(candidate => candidate !== item) }
  }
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

export const waterLegendary = (item: Item | undefined) => WATER_ITEMS.legendary.find(variant => variant.id === item?.variant)
export const desertLegendary = (item: Item | undefined) => desertEquipment.legendaries.find(variant => variant.id === item?.variant)
export const candyLegendary = (item: Item | undefined) => CANDY_LEGENDARIES.find(variant => variant.id === item?.variant)
export const planetLegendary = (item: Item | undefined) => PLANET_LEGENDARIES.find(variant => variant.id === item?.variant)
export const planetItemIcon = (item:Item)=>planetLegendary(item)?.id ?? (item.set===ASTRAL_SET.id?'astral-aegis-'+item.kind:undefined)
export const prehistoricLegendary = (item: Item | undefined) => PREHISTORIC_LEGENDARIES.find(variant => variant.id === item?.variant)
export const waterItemIcon = (item: Item) => waterLegendary(item)?.icon ?? desertLegendary(item)?.id ??
  (item.set === 'eternal-dynasty' ? `dynasty-${item.kind}` : undefined) ??
  (item.set === 'ancestral-reef' ? WATER_ITEMS.set.pieces.find(piece => piece.kind === item.kind)?.icon : undefined)

export function itemName(item: Item): string {
  const special = waterLegendary(item) ?? desertLegendary(item) ?? candyLegendary(item) ?? prehistoricLegendary(item) ?? planetLegendary(item)
  if (special) return special.name
  if (item.rarity === 'legendary' && isLegendaryKind(item.kind)) return LEGENDARY[item.kind].name
  if (item.set === PREHISTORIC_SET.id) return prehistoricSetPiece(item.kind)?.name ?? PREHISTORIC_SET.name
  return item.set ? `${ITEMS[item.kind].name} · ${item.set === 'guardian' ? GUARDIAN_SET.name : item.set === 'eternal-dynasty' ? desertEquipment.set.name : item.set === CANDY_SET.id ? CANDY_SET.name : item.set===ASTRAL_SET.id?ASTRAL_SET.name:WATER_ITEMS.set.name}` : ITEMS[item.kind].name
}

export function guardianBonuses(items: readonly Item[], set: Item['set'] = 'guardian') {
  const count = new Set(items.flatMap(item => item.set === set ? [item.kind] : [])).size
  return {
    count,
    life: count >= GUARDIAN_SET.lifePieces ? GUARDIAN_SET.life : 0,
    defense: count >= GUARDIAN_SET.defensePieces ? GUARDIAN_SET.defense : 0,
    recovery: count >= GUARDIAN_SET.recoveryPieces ? GUARDIAN_SET.recovery : 0,
  }
}

export function transferItem(profiles: PlayerProfile[], party: readonly string[], sender: string, recipient: string, id: string): PlayerProfile[] {
  const from = characterById(profiles, sender)
  const to = characterById(profiles, recipient)
  if (!from || !to || sender === recipient || !party.includes(sender) || !party.includes(recipient)) {
    throw new Error('Elige otro participante del equipo.')
  }
  const item = from.items?.find(piece => piece.id === id)
  if (!item || Object.values(from.equipment).includes(id) || to.items?.some(piece => piece.id === id)) {
    throw new Error('La pieza ya no está disponible en la mochila.')
  }
  if (item.favorite) throw new Error('Quita la marca de favorito antes de transferir.')
  if (backpack(to).length >= BACKPACK_CAPACITY) throw new Error('La mochila del destinatario está llena.')
  return profiles.map(profile => {
    if (!profile.characters.includes(from) && !profile.characters.includes(to)) return profile
    return { ...profile, characters: profile.characters.map(character => {
      if (character === from) return { ...from, items: from.items!.filter(piece => piece !== item) }
      if (character === to) return { ...to, items: [...to.items ?? [], item] }
      return character
    }) }
  })
}
