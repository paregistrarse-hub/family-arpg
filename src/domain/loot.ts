import { CANDY_LEGENDARIES, CANDY_SET } from '../content/candy/rules.ts'
import { CANDY_PHASES, candyIdentity } from '../content/candy/catalog.ts'
import { DESERT_PHASES, DESERT_DIFFICULTIES } from '../content/desert/catalog.ts'
import { desertEquipment } from '../content/desert/equipment.ts'
import { desertIdentity } from '../content/desert/rules.ts'
import { WATER_ITEMS } from '../content/water/equipment.ts'
import { waterIdentity, waterLootLevel, waterRarityWeight } from '../content/water/rules.ts'
import { FOREST_DIFFICULTIES, forestLootLevel, forestMapIdentity, forestRarityWeight } from '../content/forest-campaign.ts'
import { DROP_RARITIES, GUARDIAN_SET, ITEMS, ITEM_KINDS, RARITIES, itemDefinition, isLegendaryKind } from '../content/items.ts'
import type { BossAppearance, DungeonMap, Point } from '../content/maps/types.ts'
import { ATTRIBUTES, type Attributes } from '../content/progression.ts'
import { dungeonWon, packArchetypes, type DungeonSave } from './dungeon.ts'
import { affixPower, type Item } from './inventory.ts'
import type { ItemKind, Rarity } from '../content/items.ts'
import { goldReward, type GoldReward } from './village-pricing.ts'
import type { Character } from './roster.ts'

export interface LootDrop { owner: string; item: Item; position: Point }
export const LOOT = { killChance: 0.14, bossChance: 0.8, range: 80, bossLegendaryWeight: 5, bossSetChance: 0.26, chestSetChance: 0.18 } as const

export function randomFor(key: string) {
  let value = 2166136261
  for (const char of key) value = Math.imul(value ^ char.charCodeAt(0), 16777619)
  return () => {
    value = (value + 0x6d2b79f5) | 0
    let mix = Math.imul(value ^ value >>> 15, value | 1)
    mix ^= mix + Math.imul(mix ^ mix >>> 7, mix | 61)
    return ((mix ^ mix >>> 14) >>> 0) / 2 ** 32
  }
}

/** Only high rarity weights increase with difficulty, in all worlds. */
export function lootRarityWeight(mapId: string, rarity: Rarity, base: number): number {
  if (!['rare', 'epic', 'legendary'].includes(rarity)) return base
  const candy = candyIdentity(mapId)
  if (candy) return base * FOREST_DIFFICULTIES[candy.difficulty].rareWeight
  const desert = desertIdentity(mapId)
  if (desert) return base * DESERT_DIFFICULTIES[desert.difficulty].rareWeight
  return waterIdentity(mapId) ? waterRarityWeight(mapId, rarity, base) : forestRarityWeight(mapId, rarity, base)
}

const MINIBOSSES: readonly BossAppearance[] = ['spider', 'crab-captain', 'shark', 'temple-guardian', 'ant-queen', 'chocolate-golem-molten', 'chocolate-golem-caramel']
export function enemyRewardSource(boss?: BossAppearance): GoldReward {
  return !boss ? 'normal' : MINIBOSSES.includes(boss) ? 'miniboss' : 'boss'
}

export function rollLoot(id: string, character: Character, chance: number, zone: number, source?: 'boss' | 'chest', mapId = ''): Item | undefined {
  const random = randomFor(id)
  if (random() >= chance) return
  const water = !!waterIdentity(mapId)
  const desert = desertIdentity(mapId)
  const candy = candyIdentity(mapId)
  const weights = DROP_RARITIES.map(rarity => lootRarityWeight(mapId, rarity,
    rarity === 'legendary' && source === 'boss' ? LOOT.bossLegendaryWeight : RARITIES[rarity].weight))
  let roll = random() * weights.reduce((sum, weight) => sum + weight, 0)
  const rarity = DROP_RARITIES.find((_, index) => (roll -= weights[index]!) < 0) ?? 'legendary'
  const available = ITEM_KINDS.filter(kind => {
    const role = itemDefinition(kind).role
    return rarity === 'legendary' ? isLegendaryKind(kind) && role === character.role : !role || role === character.role
  })
  const kindRoll = random()
  const setChance = source === 'boss' ? LOOT.bossSetChance : source === 'chest' ? LOOT.chestSetChance : 0
  const set = rarity !== 'legendary' && (!water && !desert && !candy || rarity === 'rare' || rarity === 'epic') && setChance > 0 && random() < setChance
  const pool = set ? candy ? CANDY_SET.pieces : desert ? desertEquipment.set.pieces : water ? WATER_ITEMS.set.pieces.map(piece => piece.kind) : GUARDIAN_SET.pieces : available
  const kind = pool[Math.floor(kindRoll * pool.length)]!
  const phase = candy ? CANDY_PHASES.find(p => p.id === candy.phase) : desert && DESERT_PHASES.find(p => p.id === desert.phase)
  const level = phase ? Math.min(character.progression.level, phase.lootMax, phase.lootMin + zone) : waterLootLevel(mapId, zone, character.progression.level) ?? forestLootLevel(mapId, zone, character.progression.level)
  const variant = rarity === 'legendary' && (candy ? CANDY_LEGENDARIES : desert ? desertEquipment.legendaries : water ? WATER_ITEMS.legendary : []).find(item => item.kind === kind)
  return { ...generateItem(id, kind, rarity, level, random),
    ...(set ? { set: candy ? CANDY_SET.id : desert ? 'eternal-dynasty' : water ? 'ancestral-reef' : 'guardian' } : {}), ...(variant ? { variant: variant.id } : {}) }
}

export function generateItem(id: string, kind: ItemKind, rarity: Rarity, level: number, random: () => number): Item {
  const attributes = ATTRIBUTES.filter(attribute => attribute !== ITEMS[kind].attribute)
  const affixes: Attributes = {}
  for (let index = 0; index < RARITIES[rarity].extras; index++) {
    const [attribute] = attributes.splice(Math.floor(random() * attributes.length), 1)
    const rolled = 1 + Math.floor(random() * affixPower(level))
    affixes[attribute!] = rarity === 'legendary' ? affixPower(level) : rolled
  }
  return { id, kind, rarity, level, affixes }
}

export function defeatedMask(save: DungeonSave, pack: string): number {
  return (save.defeats?.[pack] ?? 0) | (save.active.find(entry => entry.id === pack)?.enemies ?? [])
    .reduce((mask, enemy, index) => enemy.life === 0 ? mask | 1 << index : mask, 0)
}

export function adventureRewards(map: DungeonMap, characters: readonly Character[], next: DungeonSave,
  previous: DungeonSave | undefined, unclaimed: readonly LootDrop[], positions?: ReadonlyMap<string, Point>) {
  const prior = previous?.run === next.run ? previous : undefined
  const drops = prior ? [...unclaimed] : unclaimed.map(drop => ({ ...drop, position: map.zones[0]!.checkpoint }))
  const prefix = (forestMapIdentity(map.id) || waterIdentity(map.id) || desertIdentity(map.id) || candyIdentity(map.id)) ? `loot-${map.id}-` : 'loot-'
  const place = (event: string, position: Point | undefined, chance: number, zone: number, source?: 'boss' | 'chest') => {
    for (const [index, character] of characters.entries()) {
      const id = `${prefix}${next.run}-${event}-${character.id}`
      const item = rollLoot(id, character, chance, zone, source, map.id)
      const { x, y } = position ?? next.players[index]!
      if (item) drops.push({ item, owner: character.id, position: { x, y } })
    }
  }
  let gold = 0
  let first = !prior?.cleared.length && !prior?.active.some(pack => pack.enemies.some(enemy => !enemy.life)) &&
    !Object.keys(prior?.defeats ?? {}).length
  for (const pack of map.encounters) {
    if (prior?.cleared.includes(pack.id)) continue
    const zone = map.zones.findIndex(entry => entry.id === pack.zone)
    const mask = (next.defeats?.[pack.id] ?? 0) & ~(prior ? defeatedMask(prior, pack.id) : 0)
    for (const [index] of packArchetypes(pack, characters.length).entries()) {
      if (!(mask & 1 << index)) continue
      gold += goldReward(enemyRewardSource(index === 0 ? pack.boss?.appearance : undefined))
      const event = `enemy-${pack.id}-${index}`
      place(event, positions?.get(event) ?? pack.position, first ? 1 : pack.boss && index === 0 ? LOOT.bossChance : LOOT.killChance, zone, pack.boss && index === 0 ? 'boss' : undefined)
      first = false
    }
  }
  for (const id of next.chests) {
    if (prior?.chests.includes(id)) continue
    const chest = map.chests.find(entry => entry.id === id)
    if (chest) {
      gold += goldReward('chest')
      place(`chest-${id}`, chest.position, 1, map.zones.findIndex(zone => zone.id === chest.zone), 'chest')
    }
  }
  const victory = dungeonWon(map, next) && (!prior || !dungeonWon(map, prior))
  if (victory) {
    gold += goldReward('victory')
    place('victory', undefined, 1, map.zones.length - 1)
  }
  return { loot: drops, gold, victory }
}
