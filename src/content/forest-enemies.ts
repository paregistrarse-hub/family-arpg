import { ENEMIES, type EnemyDefinition, type EnemyId } from './combat.ts'
import type { ForestBossId } from './forest.ts'

export const FOREST_ENEMY_NAMES = {
  wolf: 'Lobo salvaje', plant: 'Planta venenosa', shaman: 'Hongo chamán',
  ent: 'Ent acorazado', spider: 'Araña gigante', guardian: 'Guardián del bosque',
} as const
export type ForestEnemy = keyof typeof FOREST_ENEMY_NAMES
export const FOREST_POSES = ['idle', 'move', 'attack', 'death'] as const
export type ForestPose = typeof FOREST_POSES[number]
export const FOREST_EFFECTS = {
  wolf: [], plant: [], shaman: ['shaman-heal', 'shaman-summon'], ent: ['ent-charge'],
  spider: ['spider-impact', 'spider-web'], guardian: ['guardian-pulse', 'guardian-beam', 'guardian-roots'],
} as const satisfies Record<ForestEnemy, readonly string[]>
export type ForestEffect = typeof FOREST_EFFECTS[ForestEnemy][number]

export const FOREST_BESTIARY = {
  basic: { visual: 'wolf', definition: { ...ENEMIES.basic, name: FOREST_ENEMY_NAMES.wolf } },
  shooter: { visual: 'plant', definition: { ...ENEMIES.shooter, name: FOREST_ENEMY_NAMES.plant,
    life: 34, speed: 116, windup: 510, cooldown: 1240 }, projectileSpeed: 395 },
  healer: { visual: 'shaman', definition: { ...ENEMIES.healer, name: FOREST_ENEMY_NAMES.shaman,
    speed: 72, cooldown: 1700 }, summon: { range: 175, limit: 2, interval: 4000 } },
  tank: { visual: 'ent', definition: { ...ENEMIES.tank, name: FOREST_ENEMY_NAMES.ent,
    life: 96, damage: 17 }, charge: { range: 155, interval: 3800 } },
} as const

type ForestArchetype = keyof typeof FOREST_BESTIARY
export interface ForestEnemyProfile {
  readonly visual: ForestEnemy
  readonly definition?: EnemyDefinition
  readonly projectileSpeed?: number
  readonly summon?: { range: number; limit: number; interval: number }
  readonly charge?: { range: number; interval: number }
}

export const FOREST_BODIES = ['wolf', 'plant', 'shaman', 'ent'] as const

export const forestArchetype: Readonly<Record<EnemyId, ForestArchetype>> = {
  basic: 'basic', shooter: 'shooter', healer: 'healer', tank: 'tank',
  swift: 'basic', charger: 'tank', caller: 'healer', explosive: 'basic',
}

export function forestProfile(archetype: EnemyId, boss?: ForestBossId, legacy = false): ForestEnemyProfile {
  if (boss) return { visual: boss }
  const profile = FOREST_BESTIARY[forestArchetype[archetype]]
  return legacy ? { visual: profile.visual } : profile
}
