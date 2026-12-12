import { PLANET_STARS, type PlanetStar } from './planet/masteries.ts'
import { PLANET_PHASES, planetIdentity } from './planet/catalog.ts'
import { PREHISTORIC_PHASES, PREHISTORIC_STARS, prehistoricIdentity, type PrehistoricStar } from './prehistoric/catalog.ts'
import { CANDY_PHASES, CANDY_CAMPAIGN_STARS, candyIdentity, type CandyStar } from './candy/catalog.ts'
import { FOREST_DIFFICULTIES, FOREST_PHASES, FOREST_STARS, forestMapIdentity } from './forest-campaign.ts'
import type { WorldId } from './maps/types.ts'
import { DESERT_PHASES } from './desert/catalog.ts'
import { DESERT_STARS, desertIdentity, type DesertStar } from './desert/rules.ts'
import { WATER_PHASES } from './water/catalog.ts'
import { WATER_STARS, waterIdentity, type WaterStar } from './water/rules.ts'

export type ForestStar = typeof FOREST_STARS[number]['id']
export type CampaignStar = ForestStar | WaterStar | DesertStar | CandyStar | PrehistoricStar | PlanetStar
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
  desert: {
    name: 'Desierto perdido', portal: 'Portal al Desierto', phases: DESERT_PHASES, stars: DESERT_STARS,
    identity: desertIdentity, victories: 'desertVictories', earned: 'desertStars', mastery: 'desertMastery',
    bonus: '+5 % regeneración de maná',
  },
  candy: {
    name: 'Mundo de dulces', portal: 'Portal a Dulces', phases: CANDY_PHASES, stars: CANDY_CAMPAIGN_STARS,
    identity: candyIdentity, victories: 'candyVictories', earned: 'candyStars', mastery: 'candyMastery',
    bonus: '+5 % velocidad de movimiento',
  },
  prehistoric: {
    name: 'Tierra prehistórica', portal: 'Portal a Prehistoria', phases: PREHISTORIC_PHASES, stars: PREHISTORIC_STARS,
    identity: prehistoricIdentity, victories: 'prehistoriaVictories', earned: 'prehistoriaStars', mastery: 'prehistoriaMastery',
    bonus: '+5 % de defensa relativa',
  },
  planet: {
    name: 'Planeta desconocido', portal: 'Portal a Espacio', phases: PLANET_PHASES, stars: PLANET_STARS,
    identity: planetIdentity, victories: 'planetVictories', earned: 'planetStars', mastery: 'planetMastery',
    bonus: '+5 % daño especial',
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
  return [...FOREST_STARS, ...WATER_STARS, ...DESERT_STARS, ...CANDY_CAMPAIGN_STARS, ...PREHISTORIC_STARS, ...PLANET_STARS].find(star => star.id === id)
}

export function isWaterStar(id: unknown): id is WaterStar {
  return WATER_STARS.some(star => star.id === id)
}
