import type { ClassId } from './characters.ts'
import type { EnemyId } from './combat.ts'

export const ATTRIBUTE_LABELS = {
  vitality: 'Vitalidad', strength: 'Fuerza', power: 'Poder', defense: 'Defensa',
  energy: 'Energía', agility: 'Agilidad', luck: 'Suerte',
} as const

export type Attribute = keyof typeof ATTRIBUTE_LABELS
export type Attributes = Partial<Record<Attribute, number>>
export const ATTRIBUTES = Object.keys(ATTRIBUTE_LABELS) as Attribute[]

export const PROGRESSION = {
  firstLevel: 1,
  maxLevel: 50,
  pointsPerLevel: 2,
  baseAttribute: 10,
  maxAllocation: 30,
  coefficients: { vitality: 1.8, strength: 0.016, power: 0.018, defense: 0.005, energy: 1.4, agility: 0.007, luck: 0.004 },
  caps: { life: 360, mana: 300, damage: 2.45, defense: 0.60, haste: 0.35, critical: 0.48 },
  xpCurve: [
    [1, 100], [5, 400], [10, 1000], [15, 2200], [20, 4000], [25, 6500],
    [30, 9500], [35, 13500], [40, 18000], [45, 24000], [49, 30000],
  ],
  enemyXp: {
    basic: 22, shooter: 24, tank: 44, swift: 20, charger: 32, healer: 30, caller: 34, explosive: 24,
  } satisfies Record<EnemyId, number>,
  arenaObjectiveXp: 85,
  forestMasteryLife: 1.05,
} as const

export const CLASS_GROWTH: Record<ClassId, Record<Attribute, number>> = {
  warrior: { vitality: 1.25, strength: 1.05, power: 0.65, defense: 0.85, energy: 0.45, agility: 0.55, luck: 0.4 },
  archer: { vitality: 0.7, strength: 1.15, power: 0.8, defense: 0.4, energy: 0.6, agility: 0.85, luck: 0.65 },
  mage: { vitality: 0.5, strength: 0.8, power: 1.2, defense: 0.3, energy: 1.0, agility: 0.55, luck: 0.55 },
  summoner: { vitality: 0.85, strength: 0.65, power: 1.0, defense: 0.55, energy: 0.85, agility: 0.55, luck: 0.55 },
}
