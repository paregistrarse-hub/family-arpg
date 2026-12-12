import { PLANET_STARS, isPlanetStar, planetMasteryPassed, withPlanetGenerators } from '../content/planet/masteries.ts'
import { planetRouteUnlocked } from '../content/planet/catalog.ts'
import { PREHISTORIC_STARS, isPrehistoricStar, prehistoricUnlocked, withPrehistoricNests } from '../content/prehistoric/catalog.ts'
import { prehistoricChallengePassed } from './prehistoric-masteries.ts'
import { CANDY_CAMPAIGN_STARS, candyUnlocked, isCandyStar } from '../content/candy/catalog.ts'
import { candyChallengePassed } from '../content/candy/rules.ts'
import { DESERT_STARS, desertUnlocked, isDesertStar } from '../content/desert/rules.ts'
import { FOREST_DUNGEON } from '../content/maps/forest.ts'
import { FOREST_DIFFICULTY_IDS, FOREST_PHASES, FOREST_STARS, forestMapId, forestMapIdentity,
  forestPhaseUnlocked, type ForestPhaseId } from '../content/forest-campaign.ts'
import { SKILLS } from '../content/skills.ts'
import type { DungeonMap, WorldId } from '../content/maps/types.ts'
import { dungeonWon, type DungeonSave } from './dungeon.ts'
import { pointBudget } from './progression.ts'
import type { Character, PlayerProfile } from './roster.ts'

import { campaignIdentity, campaignMapId, DIFFICULTIES, isWaterStar, WORLDS, type CampaignStar, type Difficulty, type ForestStar } from '../content/worlds.ts'
import { waterChallengeMap, waterChallengePassed, waterChallengeUnlocked, waterNext, waterUnlocked } from '../content/water/rules.ts'

export type { ForestStar } from '../content/worlds.ts'
export const CHALLENGE_PHASE: Record<ForestStar, ForestPhaseId> = {
  'sin-dano': 'bosque-fase-5', 'equipo-unido': 'bosque-fase-3', contrarreloj: 'bosque-fase-2',
}
export interface DungeonRoute { mapId: string; fresh?: boolean; star?: CampaignStar }
export const challengeMapId = (star: CampaignStar) => isPlanetStar(star)?PLANET_STARS.find(row=>row.id===star)!.mapId
  : isPrehistoricStar(star) ? PREHISTORIC_STARS.find(s => s.id === star)!.mapId
  : isCandyStar(star) ? CANDY_CAMPAIGN_STARS.find(s => s.id === star)!.mapId
  : isDesertStar(star) ? DESERT_STARS.find(s => s.id === star)!.mapId : isWaterStar(star) ? waterChallengeMap(star) : forestMapId(CHALLENGE_PHASE[star], 'heroic')
export const CHALLENGE_TIME = 5 * 60_000
export const isForestStar = (value: unknown): value is ForestStar => FOREST_STARS.some(star => star.id === value)

export function participantProfiles(profiles: readonly PlayerProfile[], ids: readonly string[]) {
  const members = new Set(ids)
  return profiles.filter(profile => profile.characters.some(character => members.has(character.id)))
}

function worldComplete(profile: PlayerProfile, world: WorldId, difficulty: Difficulty = 'adventurer'): boolean {
  const { phases, victories } = WORLDS[world]
  return phases.every(phase => profile[victories]?.includes(campaignMapId(phase.id, difficulty)))
}

export const forestComplete = (profile: PlayerProfile) => worldComplete(profile, 'forest')
export const previousWorld: Partial<Record<WorldId, WorldId>> = { water: 'forest', desert: 'water', candy: 'desert', prehistoric: 'candy', planet: 'prehistoric' }
export const villagePortalId = (world: WorldId): string => world === 'candy' ? 'sweets' : world

export function playableWorld(id: string): WorldId | undefined {
  if (id === 'sweets') return 'candy'
  return Object.hasOwn(WORLDS, id) ? id as WorldId : undefined
}

export function portalProgress(profiles: readonly PlayerProfile[], ids: readonly string[], world: WorldId) {
  const owners = participantProfiles(profiles, ids)
  const { phases, victories, earned } = WORLDS[world]
  const tiers = (Object.keys(DIFFICULTIES) as Difficulty[]).reverse()
  const members = owners.map(profile => ({
    name: profile.name,
    wins: phases.filter(phase => profile[victories]?.includes(phase.id)).length,
    stars: profile[earned]?.length ?? 0,
    tier: tiers.find(tier => worldComplete(profile, world, tier)),
  }))
  const prerequisite = previousWorld[world]
  const missing = prerequisite ? owners.filter(profile => !worldComplete(profile, prerequisite)).map(profile => profile.name) : []
  const available = campaignUnlocked(profiles, ids, phases[0].id)
  const complete = available && members.every(member => member.wins === phases.length)
  const mastered = complete && members.every(member => member.stars === 3)
  return { available, complete, mastered, missing, members }
}

/** Completion announcements match the worlds actually published. */
export function campaignCompletionNotice(world: WorldId): string {
  if (world === 'forest') return 'El portal al Reino de las mareas está abierto para este equipo.'
  if (world === 'water') return 'El portal al Desierto perdido está abierto para este equipo.'
  if (world === 'desert') return 'El portal al Mundo de dulces está abierto para este equipo.'
  if (world === 'candy') return 'El portal a Tierra prehistórica está abierto para este equipo.'
  if (world==='prehistoric') return 'El portal a Planeta desconocido está abierto para este equipo.'
  return 'Planeta desconocido completado.'
}

export function campaignUnlocked(profiles: readonly PlayerProfile[], ids: readonly string[], mapId: string): boolean {
  const route = campaignIdentity(mapId)
  if (!route) return mapId === FOREST_DUNGEON.id
  const owners = participantProfiles(profiles, ids)
  return owners.length > 0 && ids.every(id => owners.some(profile => profile.characters.some(character => character.id === id))) &&
    owners.every(profile => route.world === 'planet'
      ? planetRouteUnlocked(mapId,profile.planetVictories??[],worldComplete(profile,'prehistoric'))
      : route.world === 'prehistoric'
      ? prehistoricUnlocked(mapId, profile.prehistoriaVictories, worldComplete(profile, 'candy'))
      : route.world === 'candy'
      ? candyUnlocked(mapId, profile.candyVictories, worldComplete(profile, 'desert'))
      : route.world === 'desert'
      ? desertUnlocked(mapId, profile.desertVictories, worldComplete(profile, 'water'))
      : route.world === 'water'
      ? waterUnlocked(mapId, new Set(profile.waterVictories), forestComplete(profile))
      : forestPhaseUnlocked(route.phase as ForestPhaseId, route.difficulty, new Set(profile.forestVictories)))
}

export function nextCampaignMap(mapId: string): string | undefined {
  const route = campaignIdentity(mapId)
  if (!route) return
  if (route.world === 'water') return waterNext(mapId)
  const phases = WORLDS[route.world].phases
  const next = phases[phases.findIndex(phase => phase.id === route.phase) + 1]
  return next && campaignMapId(next.id, route.difficulty)
}

export function validVictories(values: unknown): values is string[] {
  if (!Array.isArray(values) || values.length > FOREST_PHASES.length * FOREST_DIFFICULTY_IDS.length ||
      new Set(values).size !== values.length) return false
  const victories = new Set(values)
  return Array.from(values).every(value => {
    const route = typeof value === 'string' && forestMapIdentity(value)
    return !!route && forestPhaseUnlocked(route.phase, route.difficulty, victories)
  })
}

export function challengeUnlocked(profiles: readonly PlayerProfile[], ids: readonly string[], star: CampaignStar): boolean {
  const owners = participantProfiles(profiles, ids)
  return ids.length >= (star === 'equipo-unido' ? 2 : 1) && ids.length <= 3 && new Set(ids).size === ids.length &&
    owners.length > 0 && ids.every(id => owners.some(profile => profile.characters.some(character => character.id === id))) &&
    owners.every(profile => isPlanetStar(star)
      ? ids.length>=PLANET_STARS.find(row=>row.id===star)!.minimum && worldComplete(profile,'prehistoric') && worldComplete(profile,'planet')
      : isPrehistoricStar(star)
      ? ids.length >= PREHISTORIC_STARS.find(s=>s.id===star)!.minimum && worldComplete(profile,'candy') && worldComplete(profile,'prehistoric')
      : isCandyStar(star)
      ? ids.length >= CANDY_CAMPAIGN_STARS.find(s => s.id === star)!.minimum && worldComplete(profile, 'desert') && worldComplete(profile, 'candy')
      : isDesertStar(star)
      ? ids.length >= DESERT_STARS.find(s => s.id === star)!.minimum && worldComplete(profile, 'water') && worldComplete(profile, 'desert')
      : isWaterStar(star)
      ? forestComplete(profile) && waterChallengeUnlocked(new Set(profile.waterVictories), star, ids.length)
      : forestComplete(profile))
}

export function dungeonRouteUnlocked(profiles: readonly PlayerProfile[], ids: readonly string[], route: DungeonRoute): boolean {
  if (!ids.length || ids.length > 3 || new Set(ids).size !== ids.length) return false
  return route.star ? route.mapId === challengeMapId(route.star) && challengeUnlocked(profiles, ids, route.star)
    : campaignUnlocked(profiles, ids, route.mapId)
}

export function challengeCharacter(character: Character, star?: CampaignStar): Character {
  const water = isWaterStar(star)
  const desert = isDesertStar(star)
  const candy = isCandyStar(star)
  const prehistoric = isPrehistoricStar(star)
  const planet = isPlanetStar(star)
  const level = planet ? 50 : prehistoric ? 40 : candy ? 32 : desert ? 24 : water ? 16 : 8
  const attributes = planet ? {vitality:30,defense:22,strength:22,power:21} : prehistoric ? { vitality: 26, defense: 18, strength: 17, power: 17 } : candy ? { vitality: 20, defense: 14, strength: 14, power: 14 } : desert ? { vitality: 15, defense: 11, strength: 10, power: 10 } : water ? { vitality: 8, defense: 4, strength: 9, power: 9 } : { vitality: 4, defense: 2, strength: 4, power: 4 }
  const skills = { ...character.skills }
  for (const kind of ['basic', 'special'] as const) {
    if (!SKILLS[character.role].some(skill => skill.id === skills[kind] && skill.kind === kind && skill.level <= (water || desert || candy || prehistoric || planet ? level : 5))) delete skills[kind]
  }
  return { ...character, progression: { level, xp: 0, points: pointBudget(level) - Object.values(attributes).reduce((total, points) => total + points, 0) },
    attributes, skills, equipment: {}, items: undefined, forestMastery: undefined, waterMastery: undefined, desertMastery: undefined, candyMastery: undefined, prehistoriaMastery: undefined, planetMastery:undefined }
}

export function challengeDungeon(map: DungeonMap, star?: CampaignStar): DungeonMap {
  if(star==='planeta-cooperacion')map=withPlanetGenerators(map)
  if (star === 'prehistoria-cooperacion') map = withPrehistoricNests(map)
  const desert = map.bestiary === 'desert'
  const pharaoh = map.id === 'desierto-fase-5-heroic'
  return { ...map, ...(isPrehistoricStar(star) ? { prehistoricTrial: true as const } : {}), wildlife: false, victoryXp: 0, zones: map.zones.map(zone => ({
    ...zone, xp: 0, life: zone.life * (desert ? .84 : 1), damage: zone.damage * (pharaoh ? .56 : desert ? .74 : 1),
  })), chests: map.chests.map(chest => ({ ...chest, xp: 0 })),
    encounters: pharaoh ? map.encounters.map(pack => pack.boss ? { ...pack, boss: { ...pack.boss, life: Math.round(pack.boss.life * .78) } } : pack) : map.encounters }
}

export function challengePassed(star: CampaignStar, map: DungeonMap, snapshot: DungeonSave): boolean {
  if (map.id !== challengeMapId(star) || snapshot.mapId !== map.id || !dungeonWon(map, snapshot)) return false
  if(isPlanetStar(star))return planetMasteryPassed(star,snapshot)
  if (isPrehistoricStar(star)) return prehistoricChallengePassed(star,snapshot)
  if (isCandyStar(star)) return candyChallengePassed(star, { ...snapshot, won: true }, map.chests.map(chest => chest.id))
  if (isDesertStar(star)) {
    if (star === 'desierto-intocable') return !snapshot.trapHits
    const noDowns = snapshot.stats.every(s => s.downs === 0)
    return noDowns && (star === 'desierto-dominio' ? !snapshot.bossSpecials : snapshot.stats.length >= 2 && map.chests.every(c => snapshot.chests.includes(c.id)))
  }
  if (isWaterStar(star)) return waterChallengePassed(star, { ...snapshot, won: true })
  if (star === 'sin-dano') return snapshot.stats.every(player => player.received === 0)
  if (star === 'equipo-unido') return snapshot.stats.length >= 2 && map.chests.every(chest => snapshot.chests.includes(chest.id)) &&
    snapshot.stats.every(player => player.downs === 0)
  return snapshot.elapsed < CHALLENGE_TIME
}
