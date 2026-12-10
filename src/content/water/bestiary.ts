import type { PrehistoricBody } from '../prehistoric/bestiary.ts'
import type { CandyBody } from '../candy/bestiary.ts'
import type { DesertEnemy } from '../desert/bestiary.ts'
import { ENEMIES, type EnemyId } from '../combat.ts'
import { forestArchetype, type ForestEnemy, type ForestEnemyProfile } from '../forest-enemies.ts'
import type { BossAppearance } from '../maps/types.ts'

const enemies = {
  basic: { visual: 'axolotl', definition: { ...ENEMIES.basic, name: 'Ajolote lancero' } },
  shooter: { visual: 'archerfish', definition: { ...ENEMIES.shooter, name: 'Pez arquero' }, projectileSpeed: 395 },
  healer: { visual: 'jelly-shaman', definition: { ...ENEMIES.healer, name: 'Medusa hechicera' },
    summon: { range: 175, limit: 3, interval: 4300 } },
  tank: { visual: 'crab', definition: { ...ENEMIES.tank, name: 'Cangrejo acorazado' },
    charge: { range: 165, interval: 3900 } },
} as const

export const WATER_BODIES = ['axolotl', 'archerfish', 'jelly-shaman', 'crab', 'jellyling'] as const
export const WATER_BOSS_BODIES = ['crab-captain', 'shark', 'kraken'] as const
export type WaterEnemy = typeof WATER_BODIES[number] | typeof WATER_BOSS_BODIES[number]
export type EnemyArtwork = ForestEnemy | WaterEnemy | DesertEnemy | CandyBody | PrehistoricBody
export type EnemyProfile = Omit<ForestEnemyProfile, 'visual'> & { readonly visual: EnemyArtwork }

export function waterEnemyProfile(archetype: EnemyId, boss?: BossAppearance): EnemyProfile {
  if (boss === 'crab-captain' || boss === 'shark' || boss === 'kraken') return { visual: boss }
  return enemies[forestArchetype[archetype]]
}

export const jellyling: EnemyProfile = { visual: 'jellyling',
  definition: { ...ENEMIES.basic, name: 'Medusilla', life: 19, damage: 6, speed: 101 } }
