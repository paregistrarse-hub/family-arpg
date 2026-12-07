import { FOREST_CAMPAIGN_MAPS } from './maps/forest-campaign.ts'
import type { DungeonMap } from './maps/types.ts'

export const FOREST_DIFFICULTIES = {
  adventurer: { name: 'Aventurero', life: 1, damage: 1, xp: 1, rareWeight: 1 },
  veteran: { name: 'Veterano', life: 1.25, damage: 1.15, xp: 1.25, rareWeight: 1.5 },
  heroic: { name: 'Heroico', life: 1.6, damage: 1.35, xp: 1.5, rareWeight: 2.25 },
  legendary: { name: 'Legendario', life: 2, damage: 1.6, xp: 2, rareWeight: 3 },
} as const
export type ForestDifficulty = keyof typeof FOREST_DIFFICULTIES
export const FOREST_DIFFICULTY_IDS = Object.keys(FOREST_DIFFICULTIES) as ForestDifficulty[]
export const FOREST_PHASES = [
  { id: 'bosque-fase-1', recommended: 1, lootMin: 1, lootMax: 2 },
  { id: 'bosque-fase-2', recommended: 2, lootMin: 2, lootMax: 4 },
  { id: 'bosque-fase-3', recommended: 4, lootMin: 4, lootMax: 5 },
  { id: 'bosque-fase-4', recommended: 5, lootMin: 5, lootMax: 7 },
  { id: 'bosque-fase-5', recommended: 7, lootMin: 7, lootMax: 8 },
] as const
export type ForestPhaseId = typeof FOREST_PHASES[number]['id']
export const FOREST_STARS = [
  { id: 'sin-dano', name: 'Intocable', description: 'Completa el santuario sin recibir daño en el desafío normalizado.' },
  { id: 'equipo-unido', name: 'Equipo unido', description: 'Completa la hondonada con 2–3 participantes, ambos cofres y ninguna caída en el desafío normalizado.' },
  { id: 'contrarreloj', name: 'Veloz como el viento', description: 'Completa los senderos antes del tiempo objetivo en el desafío normalizado.' },
] as const

export function forestMapId(phase: ForestPhaseId, difficulty: ForestDifficulty): string {
  return difficulty === 'adventurer' ? phase : phase + '-' + difficulty
}

export function forestMapIdentity(id: string): { phase: ForestPhaseId; difficulty: ForestDifficulty } | undefined {
  for (const phase of FOREST_PHASES) for (const difficulty of FOREST_DIFFICULTY_IDS) {
    if (forestMapId(phase.id, difficulty) === id) return { phase: phase.id, difficulty }
  }
}

export function forestPhaseUnlocked(phase: ForestPhaseId, difficulty: ForestDifficulty,
  victories: ReadonlySet<string>): boolean {
  const phaseIndex = FOREST_PHASES.findIndex(entry => entry.id === phase)
  const difficultyIndex = FOREST_DIFFICULTY_IDS.indexOf(difficulty)
  if (phaseIndex < 0 || difficultyIndex < 0) return false
  if (difficultyIndex > 0 &&
    !FOREST_PHASES.every(entry => victories.has(forestMapId(entry.id, FOREST_DIFFICULTY_IDS[difficultyIndex - 1]!)))) return false
  return FOREST_PHASES.slice(0, phaseIndex).every(entry => victories.has(forestMapId(entry.id, difficulty)))
}

/** Shared immutable map data; each difficulty has a stable, independent checkpoint key.
 * Boss HP scaling must be applied once by the consumer, not twice via zone and boss.
 * Start with Adventurer only in the UI until the advanced tiers are fully integrated.
 */
export const FOREST_CAMPAIGN_VARIANTS: readonly DungeonMap[] = FOREST_CAMPAIGN_MAPS.flatMap(map => {
  const phase = FOREST_PHASES.find(entry => entry.id === map.id)!
  return FOREST_DIFFICULTY_IDS.map(difficulty => {
    if (difficulty === 'adventurer') return map
    const values = FOREST_DIFFICULTIES[difficulty]
    return {
      ...map, id: forestMapId(phase.id, difficulty),
      name: map.name + ' · ' + values.name,
      victoryXp: Math.round(map.victoryXp * values.xp),
      zones: map.zones.map(zone => ({ ...zone, life: zone.life * values.life,
        damage: zone.damage * values.damage, xp: Math.round(zone.xp * values.xp) })),
      chests: map.chests.map(chest => ({ ...chest, xp: Math.round(chest.xp * values.xp) })),
    }
  })
})

/** GDD rarity multipliers are weights, not absolute probabilities. */
export function forestRarityWeight(id: string, rarity: string, baseWeight: number): number {
  const identity = forestMapIdentity(id)
  if (!identity || !['rare', 'epic', 'legendary'].includes(rarity)) return baseWeight
  return baseWeight * FOREST_DIFFICULTIES[identity.difficulty].rareWeight
}

export function forestLootLevel(id: string, zone: number, characterLevel: number): number {
  const identity = forestMapIdentity(id)
  if (!identity) return Math.max(1, Math.min(characterLevel, 1 + zone))
  const phase = FOREST_PHASES.find(entry => entry.id === identity.phase)!
  return Math.max(1, Math.min(characterLevel, phase.lootMax, phase.lootMin + zone))
}
