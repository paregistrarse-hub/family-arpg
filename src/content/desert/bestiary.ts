import { ENEMIES, type EnemyId } from '../combat.ts'
import { forestArchetype } from '../forest-enemies.ts'
import type { BossAppearance } from '../maps/types.ts'
import type { EnemyProfile } from '../water/bestiary.ts'

export const DESERT_BODIES = ['ant-soldier', 'scorpion', 'mummy-priest', 'armored-scarab', 'sand-larva'] as const
export const DESERT_BOSSES = ['temple-guardian', 'ant-queen', 'eternal-pharaoh'] as const
export type DesertEnemy = typeof DESERT_BODIES[number] | typeof DESERT_BOSSES[number]
export const isDesertBoss = (id: BossAppearance | undefined): id is typeof DESERT_BOSSES[number] =>
  DESERT_BOSSES.some(body => body === id)
export const DESERT_BOSS_RADIUS = 43

const profiles = {
  basic: { visual: 'ant-soldier', definition: { ...ENEMIES.basic, name: 'Hormiga soldado' } },
  shooter: { visual: 'scorpion', definition: { ...ENEMIES.shooter, name: 'Escorpión' }, projectileSpeed: 415 },
  healer: { visual: 'mummy-priest', definition: { ...ENEMIES.healer, name: 'Sacerdote momificado' },
    summon: { range: 175, limit: 3, interval: 4500 } },
  tank: { visual: 'armored-scarab', definition: { ...ENEMIES.tank, name: 'Escarabajo acorazado' },
    charge: { range: 180, interval: 3950 } },
} as const
export function desertEnemyProfile(archetype: EnemyId, boss?: BossAppearance): EnemyProfile {
  return isDesertBoss(boss) ? { visual: boss } : profiles[forestArchetype[archetype]]
}
export const sandLarva: EnemyProfile = { visual: 'sand-larva',
  definition: { ...ENEMIES.basic, name: 'Larva de arena', life: 19, damage: 6, speed: 101 } }
