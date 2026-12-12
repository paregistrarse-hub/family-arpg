import { ASTRAL_SET } from '../content/planet/rewards.ts'
import { planetLegendary } from './inventory.ts'
import { PREHISTORIC_SET, primevalBonuses } from '../content/prehistoric/rewards.ts'
import { CANDY_SET } from '../content/candy/rules.ts'
import { desertEquipment } from '../content/desert/equipment.ts'
import { WATER_MASTERY_HASTE } from '../content/water/equipment.ts'
import { COMBAT, COMBAT_CLASSES, type AttackKind, type CombatClass } from '../content/combat.ts'
import { ATTRIBUTES, CLASS_GROWTH, PROGRESSION, type Attribute, type Attributes } from '../content/progression.ts'
import { SKILLS } from '../content/skills.ts'
import type { Character, PlayerProfile } from './roster.ts'
import { equipmentModifiers, equippedItems, guardianBonuses, desertLegendary, waterLegendary, candyLegendary, prehistoricLegendary } from './inventory.ts'

export interface Progression {
  level: number
  xp: number
  points: number
}

export function xpToNext(level: number): number {
  if (level >= PROGRESSION.maxLevel) return 0
  const curve = PROGRESSION.xpCurve
  const upper = curve.findIndex(([step]) => step >= level)
  if (upper <= 0) return curve[0][1]
  const [fromLevel, fromXp] = curve[upper - 1]!
  const [toLevel, toXp] = curve[upper]!
  return Math.round(fromXp + (toXp - fromXp) * (level - fromLevel) / (toLevel - fromLevel))
}

export const pointBudget = (level: number) => PROGRESSION.pointsPerLevel * (level - PROGRESSION.firstLevel)
export const spentPoints = (attributes: Attributes) => ATTRIBUTES.reduce((sum, key) => sum + (attributes[key] ?? 0), 0)

export function grantXp(progression: Progression, reward: number): Progression {
  let { level, xp, points } = progression
  xp += Number.isSafeInteger(reward) && reward > 0 ? reward : 0
  while (level < PROGRESSION.maxLevel && xp >= xpToNext(level)) {
    xp -= xpToNext(level)
    level++
    points += PROGRESSION.pointsPerLevel
  }
  return { level, xp: level === PROGRESSION.maxLevel ? 0 : xp, points }
}

export function shareXp(profiles: PlayerProfile[], participants: readonly string[], xp: number): PlayerProfile[] {
  if (!xp) return profiles
  const ids = new Set(participants)
  return profiles.map(profile => profile.characters.some(character => ids.has(character.id)) ? {
    ...profile,
    characters: profile.characters.map(character => ids.has(character.id)
      ? { ...character, progression: grantXp(character.progression, xp) } : character),
  } : profile)
}

export function allocate(character: Character, attribute: Attribute, delta: 1 | -1): Character {
  const value = (character.attributes[attribute] ?? 0) + delta
  if (value < 0 || value > PROGRESSION.maxAllocation || character.progression.points < delta) return character
  return { ...character, attributes: { ...character.attributes, [attribute]: value },
    progression: { ...character.progression, points: character.progression.points - delta } }
}

export function resetAttributes(character: Character): Character {
  return { ...character, attributes: {},
    progression: { ...character.progression, points: pointBudget(character.progression.level) } }
}

export function selectSkill(character: Character, kind: AttackKind, id: string): Character {
  if (!SKILLS[character.role].some(skill => skill.id === id && skill.kind === kind && skill.level <= character.progression.level)) return character
  return { ...character, skills: { ...character.skills, [kind]: id } }
}

export function activeSkill(character: Character, kind: AttackKind) {
  return SKILLS[character.role].find(skill => skill.id === character.skills[kind] &&
    skill.kind === kind && skill.level <= character.progression.level) ?? COMBAT_CLASSES[character.role][kind]
}

export function deriveStats(character: Character, modifiers: Attributes = {}) {
  const base = COMBAT_CLASSES[character.role]
  const growth = CLASS_GROWTH[character.role]
  const { baseAttribute, coefficients: c, caps, forestMasteryLife } = PROGRESSION
  const items = equippedItems(character)
  const equipment = equipmentModifiers(character, items)
  const guardian = guardianBonuses(items)
  const reef = guardianBonuses(items, 'ancestral-reef')
  const legendaryItem = items.find(item => item.rarity === 'legendary')
  const tideLegendary = waterLegendary(legendaryItem)
  const sunLegendary = desertLegendary(legendaryItem)
  const sugarLegendary = candyLegendary(legendaryItem)
  const sugarCourt = new Set(items.flatMap(item => item.set === CANDY_SET.id ? [item.kind] : [])).size
  const [sugarLife, sugarDefense, sugarSpeed] = CANDY_SET.bonuses
  const primeval = primevalBonuses(items.flatMap(item => item.set === PREHISTORIC_SET.id ? [item.kind] : []))
  const astral = new Set(items.flatMap(item=>item.set===ASTRAL_SET.id?[item.kind]:[])).size
  const spaceWeapon = planetLegendary(legendaryItem)
  const fossilWeapon = prehistoricLegendary(legendaryItem)
  const dynasty = items.filter(item => item.set === 'eternal-dynasty').length
  const bonuses = desertEquipment.set.bonuses
  const legendary = tideLegendary || sunLegendary || sugarLegendary || fossilWeapon || spaceWeapon ? undefined : legendaryItem?.kind
  const earned = (key: Attribute) => Math.max(0,
    Math.floor((character.progression.level - PROGRESSION.firstLevel) * growth[key]) +
    (character.attributes[key] ?? 0) + (equipment[key] ?? 0) + (modifiers[key] ?? 0))
  const attributes = Object.fromEntries(ATTRIBUTES.map(key => [key, baseAttribute + earned(key)])) as Record<Attribute, number>
  const damage = {
    basic: Math.min(caps.damage, 1 + earned('strength') * c.strength),
    special: Math.min(caps.damage, (1 + earned('power') * c.power) * (dynasty >= 5 ? bonuses[5].specialDamageMultiplier : 1) * (astral>=5?1.04:1) * (character.planetMastery?1.05:1)),
  }
  const mastery = character.forestMastery ? forestMasteryLife : 1
  const stats: CombatClass = {
    ...base,
    life: Math.min(caps.life, Math.round((base.life + (astral>=2?10:0) + guardian.life + reef.life + primeval.life + (sugarCourt >= sugarLife.pieces ? sugarLife.life : 0) + earned('vitality') * c.vitality) * mastery)),
    mana: Math.min(caps.mana, Math.round(base.mana + earned('energy') * c.energy)),
    defense: Math.min(caps.defense, (base.defense + (astral>=3?.025:0) + guardian.defense + reef.defense + primeval.defense + (sugarCourt >= sugarDefense.pieces ? sugarDefense.defense : 0) + (dynasty >= 2 ? bonuses[2].defense / 100 : 0) + earned('defense') * c.defense) * (character.prehistoriaMastery ? 1.05 : 1)),
    speed: base.speed * (sugarCourt >= sugarSpeed.pieces ? sugarSpeed.moveMultiplier : 1) * (character.candyMastery ? 1.05 : 1),
    critical: Math.min(caps.critical, base.critical + earned('luck') * c.luck),
    basic: activeSkill(character, 'basic'),
    special: activeSkill(character, 'special'),
  }
  return { ...stats, attributes, damage, guardian, reef, legendary, tideLegendary, sunLegendary, dynasty, sugarCourt, astral, planetLegendary:spaceWeapon, planetLegendaryItem:spaceWeapon?legendaryItem!.id:undefined, candyLegendary: sugarLegendary, primeval, prehistoricLegendary: fossilWeapon, prehistoricLegendaryItem: fossilWeapon ? legendaryItem!.id : undefined,
    manaRegen: (character.desertMastery ? 1.05 : 1) * (dynasty >= 3 ? bonuses[3].manaRegenMultiplier : 1),
    recovery: COMBAT.healthPerSecond + guardian.recovery + reef.recovery,
    haste: Math.min(caps.haste, earned('agility') * c.agility + (character.waterMastery ? WATER_MASTERY_HASTE : 0)) }
}

/** Advisory inventory ordering: losing any world's set piece or legendary effect lowers priority. */
export function equipmentLossPenalty(before: ReturnType<typeof deriveStats>, after: ReturnType<typeof deriveStats>): number {
  const losesSet = after.guardian.count < before.guardian.count || after.reef.count < before.reef.count || after.dynasty < before.dynasty || after.sugarCourt < before.sugarCourt || after.primeval.count < before.primeval.count || after.astral < before.astral
  const losesLegendary = !!(before.legendary && before.legendary !== after.legendary ||
    before.tideLegendary && before.tideLegendary.id !== after.tideLegendary?.id ||
    before.sunLegendary && before.sunLegendary.id !== after.sunLegendary?.id ||
    before.candyLegendary && before.candyLegendary.id !== after.candyLegendary?.id ||
    before.prehistoricLegendary && before.prehistoricLegendary.id !== after.prehistoricLegendary?.id ||
    before.planetLegendary && before.planetLegendary.id !== after.planetLegendary?.id)
  return (losesSet ? 10 : 0) + (losesLegendary ? 10 : 0)
}
