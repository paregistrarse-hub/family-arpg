import { VILLAGE_ALPHA as V } from '../content/village-alpha.ts'

export type PricedRarity = keyof typeof V.merchant.rarityMultiplier
export type PricedItem = { level: number; rarity: PricedRarity }
export type GoldReward = keyof typeof V.rewards

function assertInt(value: number, min: number, max: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(field)
}
export function buyPrice(item: PricedItem): number {
  assertInt(item.level, 1, 50, 'Nivel de objeto inválido')
  if (!Object.hasOwn(V.merchant.rarityMultiplier, item.rarity)) throw new RangeError('Rareza inválida')
  return (V.merchant.basePrice + V.merchant.levelPrice * item.level) * V.merchant.rarityMultiplier[item.rarity]
}
export function sellPrice(item: PricedItem): number {
  return Math.max(1, Math.floor(buyPrice(item) / V.merchant.sellDivisor))
}
export function upgradePrice(itemLevel: number, currentUpgrade: number): number {
  assertInt(itemLevel, 1, 50, 'Nivel de objeto inválido')
  assertInt(currentUpgrade, 0, V.forge.maxUpgrade - 1, 'Mejora máxima o inválida')
  return (V.forge.basePrice + V.forge.levelPrice * itemLevel) * V.forge.stepMultiplier ** currentUpgrade
}
export function debitGold(gold: number, cost: number): number {
  assertInt(gold, 0, V.maxGold, 'Saldo inválido')
  assertInt(cost, 0, V.maxGold, 'Coste inválido')
  if (cost > gold) throw new Error('Oro insuficiente.')
  return gold - cost
}
export function creditGold(gold: number, amount: number): number {
  assertInt(gold, 0, V.maxGold, 'Saldo inválido')
  assertInt(amount, 0, V.maxGold, 'Recompensa inválida')
  if (gold + amount > V.maxGold) throw new Error('Límite de oro alcanzado.')
  return gold + amount
}
export function goldReward(source: GoldReward): number {
  if (!Object.hasOwn(V.rewards, source)) throw new RangeError('Fuente de oro inválida')
  return V.rewards[source]
}
