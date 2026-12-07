import { BACKPACK_CAPACITY, ITEM_KINDS, itemDefinition } from '../content/items.ts'
import { VILLAGE_ALPHA as V } from '../content/village-alpha.ts'
import { addToBackpack, backpack } from './inventory.ts'
import { generateItem, randomFor } from './loot.ts'
import type { Character } from './roster.ts'
import { buyPrice, creditGold, debitGold, sellPrice, upgradePrice } from './village-pricing.ts'

export interface MerchantStock { rotation: number; level: number; bought: number }

export const goldOf = (character: Character) => character.gold ?? V.startingGold
export const stockId = (id: string, rotation: number, index: number) => `merchant-${id}-${rotation}-${index}`

export function openStock(character: Character): Character {
  return character.stock ? character : { ...character, stock: { rotation: 0, level: character.progression.level, bought: 0 } }
}

export function creditAdventure(character: Character, gold: number, victory: boolean): Character {
  return {
    ...character,
    gold: Math.min(V.maxGold, goldOf(character) + gold),
    ...(victory ? { stock: { rotation: (character.stock?.rotation ?? 0) + 1,
      level: character.progression.level, bought: 0 } } : {}),
  }
}

export function availableStockIds(character: Character) {
  const stock = character.stock
  return stock ? Array.from({ length: V.merchant.stockSize }, (_, index) => index)
    .filter(index => !(stock.bought & (1 << index))) : []
}

export function merchantStock(character: Character) {
  const stock = character.stock
  if (!stock) return []
  const shared = ITEM_KINDS.filter(kind => !itemDefinition(kind).role)
  const random = randomFor(`${character.id}-${stock.rotation}`)
  const ordered = Array.from({ length: V.merchant.stockSize }, (_, index) => {
    const kind = index < 2 ? ITEM_KINDS.find(candidate => {
      const definition = itemDefinition(candidate)
      return definition.role === character.role && definition.slot === (index === 0 ? 'weapon' : 'offhand')
    })! : shared.splice(Math.floor(random() * shared.length), 1)[0]!
    const rarity = V.merchant.stockRarities[Number(random() < 0.25)]!
    const id = stockId(character.id, stock.rotation, index)
    return { index, item: generateItem(id, kind, rarity, stock.level, random) }
  })
  return ordered.filter(({ index }) => !(stock.bought & (1 << index)))
}

export type VillageOrder = { kind: 'buy' | 'sell' | 'upgrade'; id: string; confirmed?: boolean }

export function villageOrder(character: Character, order: VillageOrder): Character {
  if (order.kind === 'buy') {
    const offer = merchantStock(character).find(entry => entry.item.id === order.id)
    if (!offer || !character.stock) throw new Error('La oferta ya no está disponible.')
    const gold = debitGold(goldOf(character), buyPrice(offer.item))
    if (backpack(character).length >= BACKPACK_CAPACITY) throw new Error('La mochila está llena.')
    const next = addToBackpack(character, offer.item)
    if (next === character) throw new Error('La pieza ya está en la mochila.')
    return { ...next, gold, stock: { ...character.stock, bought: character.stock.bought | (1 << offer.index) } }
  }
  const item = (order.kind === 'sell' ? backpack(character) : character.items)?.find(piece => piece.id === order.id)
  if (!item) throw new Error('La pieza ya no está disponible.')
  if (order.kind === 'sell') {
    if (item.favorite) throw new Error('Quita la marca de favorito antes de vender.')
    if ((item.rarity === 'rare' || item.rarity === 'epic' || item.rarity === 'legendary') && !order.confirmed) {
      throw new Error('Confirma la venta de esta pieza.')
    }
    const gold = creditGold(goldOf(character), sellPrice(item))
    return { ...character, gold, items: character.items!.filter(piece => piece !== item) }
  }
  const grade = item.upgrade ?? 0
  if (grade >= V.forge.maxUpgrade) throw new Error('La pieza ya tiene la mejora máxima.')
  const gold = debitGold(goldOf(character), upgradePrice(item.level, grade))
  return { ...character, gold, items: character.items!.map(piece => piece === item ? { ...item, upgrade: grade + 1 } : piece) }
}
