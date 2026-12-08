import { FOREST_DIFFICULTIES, FOREST_PHASES, FOREST_STARS, forestMapIdentity } from './forest-campaign.ts'
import type { WorldId } from './maps/types.ts'
import { WATER_PHASES } from './water/catalog.ts'
import { WATER_STARS, waterIdentity, type WaterStar } from './water/rules.ts'

export type ForestStar = typeof FOREST_STARS[number]['id']
export type CampaignStar = ForestStar | WaterStar
export type Difficulty = keyof typeof FOREST_DIFFICULTIES
export const DIFFICULTIES = FOREST_DIFFICULTIES

export const WORLDS = {
  forest: {
    name: 'Bosque encantado', portal: 'Portal al Bosque', phases: FOREST_PHASES, stars: FOREST_STARS,
    identity: forestMapIdentity, victories: 'forestVictories', earned: 'forestStars', mastery: 'forestMastery',
    bonus: '+5 % vida máxima',
  },
  water: {
    name: 'Reino de las mareas', portal: 'Portal a las Mareas', phases: WATER_PHASES, stars: WATER_STARS,
    identity: waterIdentity, victories: 'waterVictories', earned: 'waterStars', mastery: 'waterMastery',
    bonus: '+5 % velocidad de ataque',
  },
} as const

export function campaignIdentity(mapId: string): { world: WorldId; phase: string; difficulty: Difficulty } | undefined {
  for (const world of Object.keys(WORLDS) as WorldId[]) {
    const identity = WORLDS[world].identity(mapId)
    if (identity) return { world, ...identity }
  }
}

export function campaignMapId(phase: string, difficulty: Difficulty): string {
  return difficulty === 'adventurer' ? phase : `${phase}-${difficulty}`
}

export function campaignStar(id: string) {
  return [...FOREST_STARS, ...WATER_STARS].find(star => star.id === id)
}

export function isWaterStar(id: unknown): id is WaterStar {
  return WATER_STARS.some(star => star.id === id)
}
