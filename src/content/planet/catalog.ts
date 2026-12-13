import design from './design.json' with { type: 'json' }
import { FOREST_DIFFICULTIES, FOREST_DIFFICULTY_IDS, type ForestDifficulty } from '../forest-campaign.ts'
import type { Point } from '../maps/types.ts'

/** Content-only foundation. No portal, save format or scene is enabled by this module. */
export const PLANET_DESIGN = design
export const PLANET_PHASES = design.phases
export const PLANET_GRUNT = 'alien-grunt'
export type PlanetPatternId = keyof typeof PLANET_DESIGN.patterns
/** The authored pattern is also the media/audio identifier. */
export function planetEnemyPattern(id: string | undefined): PlanetPatternId | undefined {
  const entry = PLANET_DESIGN.enemies.find(enemy => enemy.id === id)
  const pattern = entry?.pattern
  return pattern && Object.hasOwn(PLANET_DESIGN.patterns, pattern) ? pattern as PlanetPatternId : undefined
}
const PLANET_GRUNT_CAP = 10

export function planetMapId(phase: string, difficulty: ForestDifficulty): string {
  return difficulty === 'adventurer' ? phase : `${phase}-${difficulty}`
}

export const PLANET_ROUTES = PLANET_PHASES.flatMap((phase, index) =>
  FOREST_DIFFICULTY_IDS.map((difficulty, tier) => {
    const currentTierRequirements = PLANET_PHASES.slice(0, index).map(p => planetMapId(p.id, difficulty))
    const previousTier = FOREST_DIFFICULTY_IDS[tier - 1]
    return {
      id: planetMapId(phase.id, difficulty), phase, difficulty,
      modifiers: FOREST_DIFFICULTIES[difficulty],
      requirements: [...(previousTier ? PLANET_PHASES.map(p => planetMapId(p.id, previousTier)) : []),
        ...currentTierRequirements],
    }
  }))

export function planetIdentity(id: string) {
  const route=PLANET_ROUTES.find(row=>row.id===id)
  return route&&{phase:route.phase.id,difficulty:route.difficulty}
}

export function planetRouteUnlocked(id: string, victories: readonly string[], completedPrehistory: boolean): boolean {
  const route = PLANET_ROUTES.find(candidate => candidate.id === id)
  if (!route || !completedPrehistory) return false
  const won = new Set(victories)
  return route.requirements.every(required => won.has(required))
}

type PlanetEncounter = typeof PLANET_PHASES[number]['encounters'][number]
export interface PlanetSpawn { enemyId: string; position: Point; reinforcement: boolean }

/** Use authored coordinates and cap reinforcement. Do not apply a generic party multiplier. */
export function planetPatrol(encounter: PlanetEncounter, partySize: 1 | 2 | 3): PlanetSpawn[] {
  if ('boss' in encounter && encounter.boss) return []
  const positions = encounter.spawnPositions
  if (positions?.length !== encounter.enemies.length)
    throw new Error(`Invalid patrol formation: ${encounter.id}`)
  const ordinary = encounter.enemies.map((enemyId, index) => {
    const position = positions[index]
    if (!position) throw new Error(`Missing patrol position: ${encounter.id}/${index}`)
    return { enemyId, position, reinforcement: false }
  })
  const recruits = Math.max(0, Math.min(partySize - 1,
    PLANET_GRUNT_CAP - ordinary.filter(member => member.enemyId === PLANET_GRUNT).length))
  return [...ordinary, ...(encounter.coopReservePositions ?? []).slice(0, recruits)
    .map(position => ({ enemyId: PLANET_GRUNT, position, reinforcement: true }))]
}
