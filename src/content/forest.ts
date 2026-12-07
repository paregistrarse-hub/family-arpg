import type { Point } from '../game/arena.ts'
import type { EnemyId } from './combat.ts'

export const FOREST = {
  title: 'Bosque encantado',
  victoryXp: 230,
  respiteMs: 2600,
  respiteLife: 0.62,
  respiteMana: 0.42,
  recoveryDelay: 1750,
  recoveryPerSecond: 0.07,
} as const

export type ForestBossId = 'spider' | 'guardian'

interface ForestWave {
  enemies: readonly EnemyId[]
  boss?: ForestBossId
}

interface ForestEncounter {
  title: string
  objective: string
  xp: number
  life: number
  damage: number
  waves: readonly ForestWave[]
}

export const FOREST_ENCOUNTERS: readonly ForestEncounter[] = [
  {
    title: 'Entrada al bosque',
    objective: 'Abre paso entre los brotes y vigila los ataques a distancia.',
    xp: 110, life: 1.85, damage: 0.25,
    waves: [
      { enemies: ['basic', 'basic', 'swift', 'basic', 'swift'] },
      { enemies: ['basic', 'shooter', 'swift', 'basic', 'shooter', 'basic'] },
      { enemies: ['swift', 'basic', 'shooter', 'swift', 'basic', 'swift'] },
      { enemies: ['shooter', 'basic', 'tank', 'swift', 'basic', 'swift', 'basic'] },
    ],
  },
  {
    title: 'Sendero de las criaturas',
    objective: 'Elimina a los sanadores para romper la defensa de las criaturas.',
    xp: 165, life: 2.00, damage: 0.28,
    waves: [
      { enemies: ['basic', 'shooter', 'swift', 'charger', 'basic', 'swift'] },
      { enemies: ['tank', 'basic', 'healer', 'shooter', 'basic', 'swift'] },
      { enemies: ['basic', 'charger', 'shooter', 'swift', 'basic', 'shooter', 'swift'] },
      { enemies: ['healer', 'tank', 'swift', 'basic', 'charger', 'swift', 'shooter'] },
      { enemies: ['shooter', 'swift', 'tank', 'healer', 'basic', 'charger', 'basic'] },
    ],
  },
  {
    title: 'Emboscada del bosque',
    objective: 'Resiste los ataques desde ambos flancos y corta los refuerzos.',
    xp: 220, life: 2.14, damage: 0.32,
    waves: [
      { enemies: ['swift', 'basic', 'charger', 'swift', 'shooter', 'explosive', 'basic'] },
      { enemies: ['caller', 'basic', 'shooter', 'swift', 'charger', 'swift', 'explosive'] },
      { enemies: ['shooter', 'healer', 'tank', 'swift', 'explosive', 'basic', 'shooter'] },
      { enemies: ['explosive', 'swift', 'basic', 'shooter', 'swift', 'charger', 'healer'] },
      { enemies: ['charger', 'caller', 'explosive', 'basic', 'shooter', 'swift', 'tank', 'basic'] },
      { enemies: ['healer', 'tank', 'charger', 'explosive', 'swift', 'basic', 'shooter', 'swift'] },
      { enemies: ['swift', 'caller', 'tank', 'shooter', 'charger', 'swift', 'explosive', 'basic'] },
    ],
  },
  {
    title: 'Araña gigante',
    objective: 'Rompe el nido y sal de la trayectoria de la embestida de la Araña.',
    xp: 375, life: 2.24, damage: 0.36,
    waves: [
      { enemies: ['swift', 'swift', 'basic', 'basic', 'shooter', 'swift', 'explosive'] },
      { enemies: ['charger', 'shooter', 'swift', 'caller', 'swift', 'basic', 'explosive', 'swift'] },
      { enemies: ['caller', 'swift', 'tank', 'explosive', 'shooter', 'charger', 'swift', 'basic'] },
      { enemies: ['swift', 'shooter', 'basic', 'swift', 'charger', 'swift'], boss: 'spider' },
    ],
  },
  {
    title: 'Guardián del bosque',
    objective: 'Esquiva las marcas en el suelo. El Guardián se acelera a media vida.',
    xp: 285, life: 2.36, damage: 0.40,
    waves: [
      { enemies: ['tank', 'healer', 'charger', 'shooter', 'explosive', 'basic', 'swift', 'shooter'] },
      { enemies: ['caller', 'tank', 'basic', 'swift', 'charger', 'shooter', 'explosive', 'tank'] },
      { enemies: ['healer', 'charger', 'tank', 'shooter', 'caller', 'explosive', 'swift', 'swift'] },
      { enemies: [], boss: 'guardian' },
    ],
  },
]

export const FOREST_PARTY_SPAWNS: readonly Point[] = [
  { x: 480, y: 334 }, { x: 429, y: 323 }, { x: 531, y: 323 },
]

// All positions share the arena's tested collision and line-of-sight geometry.
export const FOREST_SPAWNS: readonly Point[] = [
  { x: 95, y: 230 }, { x: 865, y: 230 }, { x: 310, y: 66 }, { x: 650, y: 66 },
  { x: 282, y: 260 }, { x: 678, y: 260 }, { x: 77, y: 403 }, { x: 883, y: 403 },
  { x: 239, y: 432 }, { x: 721, y: 432 },
]

export const FOREST_BOSSES = {
  spider: { title: 'Araña gigante', archetype: 'charger', life: 1680, position: { x: 480, y: 182 } },
  guardian: { title: 'Guardián del bosque', archetype: 'tank', life: 4100, position: { x: 480, y: 182 } },
} as const

export const GUARDIAN = {
  phaseTwoAt: 0.5,
  approachRange: 170,
  speed: 91,
  windup: [1250, 900],
  recovery: [1900, 1250],
  pulseRadius: [95, 116],
  beamLength: [340, 420],
  beamWidth: [19, 24],
  rootRadius: [41, 52],
  damage: { pulse: 34, beam: 42, roots: 31 },
} as const
