import { FOREST_DIFFICULTIES } from '../forest-campaign.ts'
import type { DungeonMap } from '../maps/types.ts'
import { DESERT, DESERT_MAPS, DESERT_PHASES } from './catalog.ts'

type Tier = keyof typeof FOREST_DIFFICULTIES
const tiers = Object.keys(FOREST_DIFFICULTIES) as Tier[]
const mapId = (phase: string, tier: Tier) => tier === 'adventurer' ? phase : phase + '-' + tier
export const DESERT_VARIANTS: DungeonMap[] = DESERT_MAPS.flatMap((map: DungeonMap) => tiers.map(tier => {
  if (tier === 'adventurer') return map
  const factor = FOREST_DIFFICULTIES[tier]
  return { ...map, id: mapId(map.id, tier), name: map.name + ' · ' + factor.name,
    victoryXp: Math.round(map.victoryXp * factor.xp),
    zones: map.zones.map(zone => ({ ...zone, life: zone.life * factor.life, damage: zone.damage * factor.damage, xp: Math.round(zone.xp * factor.xp) })),
    chests: map.chests.map(chest => ({ ...chest, xp: Math.round(chest.xp * factor.xp) })) }
}))
export function desertIdentity(id: string) {
  for (const phase of DESERT_PHASES) for (const difficulty of tiers) {
    if (mapId(phase.id, difficulty) === id) return { phase: phase.id, difficulty }
  }
}

export function desertUnlocked(id: string, victories: readonly string[] = [], waterComplete = false): boolean {
  const route = desertIdentity(id)
  if (!route || !waterComplete) return false
  const previous = tiers[tiers.indexOf(route.difficulty) - 1]
  return (!previous || DESERT_PHASES.every(p => victories.includes(mapId(p.id, previous)))) &&
    DESERT_PHASES.slice(0, DESERT_PHASES.findIndex(p => p.id === route.phase)).every(p => victories.includes(mapId(p.id, route.difficulty)))
}

export function desertMusic(map: string, boss: boolean) {
  const phase = DESERT_PHASES.find(p => p.id === desertIdentity(map)?.phase)
  if (phase) return boss ? 'desert-boss' : `desert-${phase.biome}` as const
}
export const DESERT_STARS = DESERT.stars.map(star => ({ ...star, minimum: star.minPlayers, description: {
  'desierto-intocable': 'Completa la necrópolis sin daño de trampas.',
  'desierto-equipo': 'Completa el hormiguero en equipo con ambos cofres y sin caídas.',
  'desierto-dominio': 'Derrota al Faraón sin caídas ni ataques especiales durante el combate.',
}[star.id] }))
export type DesertStar = typeof DESERT.stars[number]['id']
export const isDesertStar = (id: unknown): id is DesertStar => DESERT.stars.some(s => s.id === id)
