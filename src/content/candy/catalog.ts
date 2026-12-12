import proposal from '../../../art-reference/candy-092/maps-candidate.json' with { type: 'json' }
import { ENEMIES, type EnemyId } from '../combat.ts'
import { FOREST_DIFFICULTIES, FOREST_DIFFICULTY_IDS, type ForestDifficulty } from '../forest-campaign.ts'
import type { CandyBiome, CandyHazardKind, DungeonMap, MapBoss, TileRect } from '../maps/types.ts'
import { CANDY_BOSSES, CANDY_STARS, type CandyBossId } from './rules.ts'

const biomes = ['sugar-meadow', 'licorice-wood', 'chocolate-river', 'caramel-fortress', 'nightmare-palace'] as const
const hazardKinds = ['syrup', 'licorice-snare', 'hot-chocolate', 'caramel-fracture', 'nightmare-fracture'] as const
const biomeFor = (id: string): CandyBiome => {
  const biome = biomes.find(value => value === id)
  if (!biome) throw new Error('Bioma de Dulces desconocido: ' + id)
  return biome
}
const hazardKind = (id: string): CandyHazardKind => {
  const kind = hazardKinds.find(value => value === id)
  if (!kind) throw new Error('Peligro de Dulces desconocido: ' + id)
  return kind
}
const rect = (r: number[]): TileRect => {
  const [col, row, cols, rows] = r
  if (r.length !== 4 || col === undefined || row === undefined || cols === undefined || rows === undefined ||
    !r.every(Number.isSafeInteger) || col < 0 || row < 0 || cols < 1 || rows < 1) throw new Error('Rectángulo de Dulces inválido')
  return [col, row, cols, rows]
}
const enemyId = (id: string): EnemyId => {
  if (!Object.hasOwn(ENEMIES, id)) throw new Error('Arquetipo de Dulces desconocido: ' + id)
  return id as EnemyId
}

/** Use existing world progression; candidate life/damage placeholders are not production values.
 * Starting balance extends the last Desierto Adventurer zone without multiplying boss HP by zone HP. */
const bossLife: Record<CandyBossId, number> = {
  'chocolate-golem-molten': 4300, 'chocolate-golem-caramel': 5600, 'nightmare-king': 9200,
}
const bossDefinition = (id: string): MapBoss => {
  const entry = proposal.bosses.find(candidate => candidate.id === id)
  if (!entry || !Object.hasOwn(CANDY_BOSSES, id)) throw new Error('Jefe de Dulces desconocido: ' + id)
  const strategy = id as CandyBossId
  const name = strategy==='chocolate-golem-molten'?'Gólem de chocolate negro':strategy==='chocolate-golem-caramel'?'Gólem de chocolate blanco':entry.identity
  return { name, appearance: strategy, strategy, archetype: 'tank', life: bossLife[strategy], soloRecovery: 1.45 }
}

export const CANDY_PHASES = proposal.phases.map(({ id, name, biome, recommended, lootMin, lootMax }) =>
  ({ id, name, biome: biomeFor(biome), recommended, lootMin, lootMax }))

const bases: DungeonMap[] = proposal.phases.map((source, phase) => {
  const { id, name, geometry, palette, paths, zones, encounters, chests, landmarks, hazards, victoryXp } = source
  return {
    id, name, bestiary: 'candy',
    geometry: {
      ...geometry, walkable: geometry.walkable.map(rect), obstacles: geometry.obstacles.map(rect),
      gates: geometry.gates.map(gate => ({ after: gate.after, tiles: rect(gate.tiles) })),
    },
    regions: [{ motif: biomeFor(source.biome), bounds: [0, 0, geometry.columns, geometry.rows], palette }],
    paths, chests, victoryXp,
    zones: zones.map((zone, i) => ({ ...zone, life: 8 + phase * .38 + i * .12, damage: 1.06 + phase * .05 + i * .02 })),
    landmarks: landmarks.map(landmark => ({ ...landmark, kind: 'crystals', color: Number.parseInt(palette.accent.slice(1), 16) })),
    hazards: hazards.map(hazard => ({ ...hazard, kind: hazardKind(hazard.kind) })),
    encounters: encounters.map(({ id, zone, position, enemies, requires, bossCandidate }) => ({
      id, zone, position, enemies: enemies.map(enemyId),
      ...(requires ? { requires } : {}), ...(bossCandidate ? { boss: bossDefinition(bossCandidate) } : {}),
    })),
  }
})

export function candyMapId(phase: string, difficulty: ForestDifficulty): string {
  return difficulty === 'adventurer' ? phase : phase + '-' + difficulty
}

export const CANDY_VARIANTS: DungeonMap[] = bases.flatMap(map => FOREST_DIFFICULTY_IDS.map(tier => {
  if (tier === 'adventurer') return map
  const factor = FOREST_DIFFICULTIES[tier]
  return { ...map, id: candyMapId(map.id, tier), name: map.name + ' · ' + factor.name,
    victoryXp: Math.round(map.victoryXp * factor.xp),
    zones: map.zones.map(zone => ({ ...zone, life: zone.life * factor.life, damage: zone.damage * factor.damage, xp: Math.round(zone.xp * factor.xp) })),
    chests: map.chests.map(chest => ({ ...chest, xp: Math.round(chest.xp * factor.xp) })),
  }
}))

export function candyIdentity(id: string) {
  for (const phase of CANDY_PHASES) for (const difficulty of FOREST_DIFFICULTY_IDS) {
    if (candyMapId(phase.id, difficulty) === id) return { phase: phase.id, difficulty }
  }
}

export function candyUnlocked(id: string, victories: readonly string[] = [], desertComplete = false): boolean {
  const route = candyIdentity(id)
  if (!route || !desertComplete) return false
  const won = new Set(victories)
  const previous = FOREST_DIFFICULTY_IDS[FOREST_DIFFICULTY_IDS.indexOf(route.difficulty) - 1]
  return (!previous || CANDY_PHASES.every(p => won.has(candyMapId(p.id, previous)))) &&
    CANDY_PHASES.slice(0, CANDY_PHASES.findIndex(p => p.id === route.phase)).every(p => won.has(candyMapId(p.id, route.difficulty)))
}

export type CandyStar = typeof CANDY_STARS[number]['id']
const challengeDescriptions: Record<CandyStar, string> = {
  'dulces-sin-quemaduras': 'Termina el Río de chocolate en Heroico sin daño de trampas ni caídas.',
  'dulces-equipo': 'Termina la Fortaleza en Heroico con 2–3 participantes, los dos cofres y sin caídas.',
  'dulces-dominio': 'Vence al Rey en Heroico tras ver sus tres patrones, sin daño de jefe ni caídas.',
}
export const CANDY_CAMPAIGN_STARS = CANDY_STARS.map(star => ({ ...star,
  minimum: star.minPlayers, mapId: candyMapId(CANDY_PHASES[star.phase - 1]!.id, 'heroic'), description: challengeDescriptions[star.id],
}))
export const isCandyStar = (id: unknown): id is CandyStar => CANDY_STARS.some(star => star.id === id)

const explorationMusic = [
  'candy-praderas-de-azucar', 'candy-bosque-de-regaliz', 'candy-rio-de-chocolate',
  'candy-fortaleza-de-caramelo', 'candy-palacio-pesadillas-dulces',
] as const
export function candyMusic(mapId: string, boss: boolean) {
  const phase = CANDY_PHASES.findIndex(p => p.id === candyIdentity(mapId)?.phase)
  if (phase < 0) return
  if (boss && phase === 4) return 'candy-rey-pesadillas-dulces' as const
  if (boss && (phase === 1 || phase === 3)) return 'candy-golem-de-chocolate' as const
  return explorationMusic[phase]
}
