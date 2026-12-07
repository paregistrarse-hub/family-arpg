import { FOREST_DUNGEON } from '../content/maps/forest.ts'
import { FOREST_DIFFICULTY_IDS, FOREST_PHASES, FOREST_STARS, forestMapId, forestMapIdentity,
  forestPhaseUnlocked, type ForestPhaseId } from '../content/forest-campaign.ts'
import { SKILLS } from '../content/skills.ts'
import type { DungeonMap } from '../content/maps/types.ts'
import { dungeonWon, type DungeonSave } from './dungeon.ts'
import { pointBudget } from './progression.ts'
import type { Character, PlayerProfile } from './roster.ts'

export type ForestStar = typeof FOREST_STARS[number]['id']
export const CHALLENGE_PHASE: Record<ForestStar, ForestPhaseId> = {
  'sin-dano': 'bosque-fase-5', 'equipo-unido': 'bosque-fase-3', contrarreloj: 'bosque-fase-2',
}
export interface DungeonRoute { mapId: string; fresh?: boolean; star?: ForestStar }
export const challengeMapId = (star: ForestStar) => forestMapId(CHALLENGE_PHASE[star], 'heroic')
export const CHALLENGE_TIME = 5 * 60_000
export const MASTERY_LIFE = 1.05
export const isForestStar = (value: unknown): value is ForestStar => FOREST_STARS.some(star => star.id === value)

export function participantProfiles(profiles: readonly PlayerProfile[], ids: readonly string[]) {
  const members = new Set(ids)
  return profiles.filter(profile => profile.characters.some(character => members.has(character.id)))
}

export function campaignUnlocked(profiles: readonly PlayerProfile[], ids: readonly string[], mapId: string): boolean {
  const route = forestMapIdentity(mapId)
  if (!route) return mapId === FOREST_DUNGEON.id
  const owners = participantProfiles(profiles, ids)
  return owners.length > 0 && ids.every(id => owners.some(profile => profile.characters.some(character => character.id === id))) &&
    owners.every(profile => forestPhaseUnlocked(route.phase, route.difficulty, new Set(profile.forestVictories)))
}

export function nextCampaignMap(mapId: string): string | undefined {
  const route = forestMapIdentity(mapId)
  if (!route) return
  const next = FOREST_PHASES[FOREST_PHASES.findIndex(phase => phase.id === route.phase) + 1]
  return next && forestMapId(next.id, route.difficulty)
}

export function validVictories(values: unknown): values is string[] {
  if (!Array.isArray(values) || values.length > FOREST_PHASES.length * FOREST_DIFFICULTY_IDS.length ||
      new Set(values).size !== values.length) return false
  const victories = new Set(values)
  return values.every(value => {
    const route = typeof value === 'string' && forestMapIdentity(value)
    return !!route && forestPhaseUnlocked(route.phase, route.difficulty, victories)
  })
}

export function challengeUnlocked(profiles: readonly PlayerProfile[], ids: readonly string[], star: ForestStar): boolean {
  const owners = participantProfiles(profiles, ids)
  return ids.length >= (star === 'equipo-unido' ? 2 : 1) && ids.length <= 3 && new Set(ids).size === ids.length &&
    owners.length > 0 && ids.every(id => owners.some(profile => profile.characters.some(character => character.id === id))) &&
    owners.every(profile => FOREST_PHASES.every(phase => profile.forestVictories?.includes(phase.id)))
}

export function challengeCharacter(character: Character): Character {
  const level = 8
  const skills = { ...character.skills }
  for (const kind of ['basic', 'special'] as const) {
    if (!SKILLS[character.role].some(skill => skill.id === skills[kind] && skill.kind === kind && skill.level <= 5)) delete skills[kind]
  }
  return { ...character, progression: { level, xp: 0, points: pointBudget(level) - 14 },
    attributes: { vitality: 4, defense: 2, strength: 4, power: 4 }, skills,
    equipment: {}, items: undefined, forestMastery: undefined }
}

export function challengeDungeon(map: DungeonMap): DungeonMap {
  return { ...map, victoryXp: 0, zones: map.zones.map(zone => ({ ...zone, xp: 0 })),
    chests: map.chests.map(chest => ({ ...chest, xp: 0 })) }
}

export function challengePassed(star: ForestStar, map: DungeonMap, snapshot: DungeonSave): boolean {
  if (map.id !== challengeMapId(star) || snapshot.mapId !== map.id || !dungeonWon(map, snapshot)) return false
  if (star === 'sin-dano') return snapshot.stats.every(player => player.received === 0)
  if (star === 'equipo-unido') return snapshot.stats.length >= 2 && map.chests.every(chest => snapshot.chests.includes(chest.id)) &&
    snapshot.stats.every(player => player.downs === 0)
  return snapshot.elapsed < CHALLENGE_TIME
}
