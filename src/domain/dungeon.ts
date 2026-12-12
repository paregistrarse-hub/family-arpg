import { PLANET_DESIGN } from '../content/planet/catalog.ts'
import { CANDY_BOSSES } from '../content/candy/rules.ts'
import type { DungeonMap, MapEncounter, MapGeometry, MapZone, Point, Rectangle } from '../content/maps/types.ts'
import { dungeonMap } from '../content/maps/index.ts'
import { distance, type CombatStats } from './combat.ts'
import { dungeonCollision, mapWalls, tileRectangle } from './map-geometry.ts'
import { ENEMY_LIFE, ENEMY_RADIUS, MAX_LIFE, MAX_MANA, PLAYER_RADIUS, canOccupy, clearPath, type CollisionMap } from '../game/arena.ts'
import type { RoundState } from '../game/save.ts'
import { isRecord } from '../storage.ts'
import { dungeonWildlife, wildlifeXp } from './wildlife.ts'

export interface DungeonProgress {
  safeCircuits?: string[]
  generatorsDamaged?: number
  mapId: string
  run: string
  checkpoint: number
  cleared: string[]
  chests: string[]
  seen: number[]
  elapsed: number
  stats: CombatStats[]
  wildDefeats?: string[]
  trapHits?: number
  bossSpecials?: number
  bossHits?: number
  bossPatterns?: string[]
  herdEventsCompleted?: number
  herdHits?: number
  completedNestIds?: string[]
  nestsDestroyed?: number
  trialEncounterIds?: string[]
}

export interface SavedPack {
  id: string
  enemies: RoundState['enemies']
}

export interface DungeonSave extends DungeonProgress {
  players: RoundState['players']
  active: SavedPack[]
  defeats?: Record<string, number>
}

export const DUNGEON = {
  revealRadius: 2,
  activationRange: 325,
  activeLimit: 2,
  packDelay: 2200,
  checkpointRange: 218,
  interactionRange: 68,
} as const

export function dungeonParty(at: Point, count: number): RoundState['players'] {
  return Array.from({ length: count }, (_, index) => ({
    x: at.x - index * 30, y: at.y + (index === 2 ? 26 : 0), life: MAX_LIFE, mana: MAX_MANA, heading: 0,
  }))
}

export function startDungeon(map: DungeonMap, count: number, run: string): DungeonSave {
  return {
    mapId: map.id, run, checkpoint: 0, cleared: [], chests: [], seen: [], elapsed: 0, active: [],
    stats: Array.from({ length: count }, () => ({ damage: 0, received: 0, downs: 0, revives: 0 })),
    players: dungeonParty(map.zones[0]!.checkpoint, count),
    ...(map.bestiary === 'candy' || map.bestiary === 'planet' ? { trapHits: 0, bossHits: 0, bossPatterns: [] } : {}),
  }
}

export function zoneCleared(zone: MapZone, progress: DungeonProgress): boolean {
  return zone.required.every(id => progress.cleared.includes(id))
}

export function unlockedZone(map: DungeonMap, progress: DungeonProgress): number {
  const index = map.zones.findIndex(zone => !zoneCleared(zone, progress))
  return index < 0 ? map.zones.length - 1 : index
}

export function dungeonWon(map: DungeonMap, progress: DungeonProgress): boolean {
  return map.zones.every(zone => zoneCleared(zone, progress))
}

export function dungeonXp(map: DungeonMap, progress: DungeonProgress): number {
  let total = dungeonWon(map, progress) ? map.victoryXp : 0
  total += (progress.wildDefeats?.length ?? 0) * wildlifeXp(map)
  for (const zone of map.zones) if (zoneCleared(zone, progress)) total += zone.xp
  for (const chest of map.chests) if (progress.chests.includes(chest.id)) total += chest.xp
  return total
}

export function activeGates(map: DungeonMap, progress: DungeonProgress): Map<number, Rectangle> {
  const gates = new Map<number, Rectangle>()
  for (const { after, tiles } of map.geometry.gates) {
    const index = map.zones.findIndex(zone => zone.id === after)
    if (!zoneCleared(map.zones[index]!, progress)) gates.set(index, tileRectangle(tiles, map.geometry.tileSize))
  }
  return gates
}

const cachedWalls = new WeakMap<DungeonMap, readonly Rectangle[]>()

export function dungeonWalls(map: DungeonMap): readonly Rectangle[] {
  let walls = cachedWalls.get(map)
  if (!walls) {
    walls = mapWalls(map.geometry)
    cachedWalls.set(map, walls)
  }
  return walls
}

export function packArchetypes(pack: MapEncounter, count: number, legacy = false) {
  if (pack.fixedPatrol) return pack.fixedPatrol.filter(member=>(member.reinforcement??0)<=count).map(member => member.archetype)
  const entries = legacy ? pack.legacyEnemies ?? pack.enemies : pack.enemies
  const types = [...entries, ...entries.slice(0, count - 1)]
  if (pack.boss) types.unshift(pack.boss.archetype)
  return types
}

const spawnOffsets = [
  [0,0], [52,0], [-52,0], [0,52], [0,-52], [52,52], [-52,52], [52,-52], [-52,-52],
  [105,0], [-105,0], [0,105], [0,-105], [105,52], [-105,52], [105,-52], [-105,-52],
  [52,105], [-52,105], [52,-105], [-52,-105], [105,105], [-105,105], [105,-105], [-105,-105],
] as const

export function encounterSpawn(pack: MapEncounter, count: number, collision: CollisionMap): RoundState['enemies'] {
  if (pack.fixedPatrol) return pack.fixedPatrol.filter(member=>(member.reinforcement??0)<=count).map(member => ({ ...member.position, life: ENEMY_LIFE, archetype: member.archetype }))
  const positions = spawnOffsets.map(([x, y]) => ({ x: pack.position.x + x * 1.3, y: pack.position.y + y * 1.3 }))
    .filter(point => canOccupy(point, ENEMY_RADIUS, collision) && clearPath(pack.position, point, 0, collision))
  return packArchetypes(pack, count).map((archetype, index) => ({
    ...(positions[index] ?? pack.position), life: ENEMY_LIFE, archetype,
  }))
}

export function visibleTiles(geometry: MapGeometry, from: Point, collision: CollisionMap): number[] {
  const { columns, rows, tileSize } = geometry
  const x = Math.floor(from.x / tileSize)
  const y = Math.floor(from.y / tileSize)
  const radius = DUNGEON.revealRadius
  const visible: number[] = []
  for (let row = Math.max(0, y - radius); row <= Math.min(rows - 1, y + radius); row++) {
    for (let col = Math.max(0, x - radius); col <= Math.min(columns - 1, x + radius); col++) {
      const center = { x: (col + 0.5) * tileSize, y: (row + 0.5) * tileSize }
      if (clearPath(from, center, 0, collision) && distance(from, center) <= tileSize * (radius + 0.7)) {
        visible.push(row * columns + col)
      }
    }
  }
  return visible
}

export function tileIndex(geometry: MapGeometry, at: Point): number {
  return Math.floor(at.y / geometry.tileSize) * geometry.columns + Math.floor(at.x / geometry.tileSize)
}

export function retryDungeon(map: DungeonMap, save: DungeonSave): DungeonSave {
  const defeats = { ...save.defeats }
  for (const pack of save.active) {
    const mask = pack.enemies.reduce((bits, enemy, index) => enemy.life ? bits : bits | 1 << index, defeats[pack.id] ?? 0)
    if (mask) defeats[pack.id] = mask
  }
  return { ...save, players: dungeonParty(map.zones[save.checkpoint]!.checkpoint, save.players.length), active: [],
    ...(Object.keys(defeats).length ? { defeats } : {}) }
}

function numeric(n: unknown, maximum: number, minimum = 0): n is number {
  return typeof n === 'number' && n >= minimum && n <= maximum
}

function integer(n: unknown, maximum: number): n is number {
  return numeric(n, maximum) && Number.isInteger(n)
}

function ids(value: unknown, valid: ReadonlySet<string>): value is string[] {
  return Array.isArray(value) && value.length <= valid.size && new Set(value).size === value.length &&
    Array.from(value).every(id => typeof id === 'string' && valid.has(id))
}

function position(value: unknown, radius: number, collision: CollisionMap): value is Point & Record<string, unknown> {
  return isRecord(value) && typeof value.x === 'number' && typeof value.y === 'number' &&
    canOccupy({ x: value.x, y: value.y }, radius - 1, collision)
}

export function parseDungeon(value: unknown, count: number): DungeonSave | undefined {
  if (!isRecord(value) || typeof value.mapId !== 'string') return
  const map = dungeonMap(value.mapId)
  if (!map) return
  const { run, checkpoint, cleared, chests, seen, elapsed, stats, players, active } = value
  const packs = new Map(map.encounters.map(pack => [pack.id, { pack, index: map.zones.findIndex(zone => zone.id === pack.zone) }]))
  const totalTiles = map.geometry.rows * map.geometry.columns
  if (typeof run !== 'string' || !/^[a-z0-9-]{1,60}$/i.test(run) ||
      !integer(checkpoint, map.zones.length - 1) || !numeric(elapsed, Number.MAX_SAFE_INTEGER) ||
      !ids(cleared, new Set(packs.keys())) || !ids(chests, new Set(map.chests.map(chest => chest.id))) ||
      !Array.isArray(seen) || seen.length > totalTiles || new Set(seen).size !== seen.length ||
      !Array.from(seen).every(tile => integer(tile, totalTiles - 1)) ||
      !Array.isArray(stats) || stats.length !== count ||
      !Array.isArray(players) || players.length !== count || !Array.isArray(active) || active.length > map.encounters.length) return

  const resultStats: CombatStats[] = []
  for (const row of stats) {
    if (!isRecord(row) || !numeric(row.damage, Number.MAX_SAFE_INTEGER) || !numeric(row.received, Number.MAX_SAFE_INTEGER) ||
        !integer(row.downs, Number.MAX_SAFE_INTEGER) || !integer(row.revives, Number.MAX_SAFE_INTEGER)) return
    const { damage, received, downs, revives } = row
    resultStats.push({ damage, received, downs, revives })
  }
  const progress: DungeonProgress = { mapId: map.id, run, checkpoint, cleared: [...cleared], chests: [...chests],
    seen: [...seen], elapsed, stats: resultStats }
  for (const key of ['trapHits', 'bossSpecials'] as const) {
    if (value[key] !== undefined) {
      if (!(map.bestiary === 'desert' || (map.bestiary === 'candy' || map.bestiary === 'planet') && key === 'trapHits') || !integer(value[key], Number.MAX_SAFE_INTEGER)) return
      progress[key] = value[key]
    }
  }
  if (value.bossHits !== undefined) {
    if (map.bestiary !== 'candy' && map.bestiary !== 'planet' || !integer(value.bossHits, Number.MAX_SAFE_INTEGER)) return
    progress.bossHits = value.bossHits
  }
  if (value.bossPatterns !== undefined) {
    if (map.bestiary !== 'candy' && map.bestiary !== 'planet') return
    const boss = map.encounters.find(pack=>pack.boss)?.fixedPatrol?.[0]?.enemyId
    const patterns = new Set<string>(map.bestiary==='planet' ? [...PLANET_DESIGN.bosses.find(row=>row.id===boss)?.patterns??[],...(boss==='mechanical-emperor'?['weakpoint-open']:[])] : CANDY_BOSSES['nightmare-king'].patterns.map(pattern => pattern.id))
    if (!ids(value.bossPatterns, patterns)) return
    progress.bossPatterns = [...value.bossPatterns]
  }
  const unlocked = unlockedZone(map, progress)
  if (value.wildDefeats !== undefined) {
    const permitted = new Set(dungeonWildlife(map, run).filter(actor => actor.zone <= unlocked).map(actor => actor.id))
    if (!ids(value.wildDefeats, permitted)) return
    if (value.wildDefeats.length) progress.wildDefeats = [...value.wildDefeats]
  }
  if (checkpoint > unlocked || cleared.some(id => packs.get(id)!.index > unlocked ||
      packs.get(id)!.pack.requires?.some(dependency => !cleared.includes(dependency))) ||
      chests.some(id => map.zones.findIndex(zone => zone.id === map.chests.find(chest => chest.id === id)!.zone) > unlocked)) return
  const collision = dungeonCollision(map.geometry, [...dungeonWalls(map), ...activeGates(map, progress).values()])
  const resultPlayers: RoundState['players'] = []
  for (const player of players) {
    if (!position(player, PLAYER_RADIUS, collision) || !numeric(player.life, MAX_LIFE) ||
        !numeric(player.mana, MAX_MANA) || !numeric(player.heading, Math.PI, -Math.PI)) return
    const { x, y, life, mana, heading } = player
    resultPlayers.push({ x, y, life, mana, heading })
  }

  const resultActive: SavedPack[] = []
  for (const entry of active) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || cleared.includes(entry.id) ||
        resultActive.some(pack => pack.id === entry.id)) return
    const definition = packs.get(entry.id)
    if (!definition || definition.index > unlocked || definition.pack.requires?.some(id => !cleared.includes(id)) ||
        !Array.isArray(entry.enemies)) return
    const stored = entry.enemies
    const match = [false, true].map(legacy => packArchetypes(definition.pack, count, legacy))
      .find(types => stored.length === types.length && types.every((id, index) => {
        const enemy: unknown = stored[index]
        return isRecord(enemy) && enemy.archetype === id
      }))
    if (!match) return
    const enemies: RoundState['enemies'] = []
    for (const [index, enemy] of stored.entries()) {
      if (!position(enemy, definition.pack.fixedPatrol?.[index]?.radius ?? ENEMY_RADIUS, collision) || !numeric(enemy.life, ENEMY_LIFE)) return
      enemies.push({ x: enemy.x, y: enemy.y, life: enemy.life, archetype: match[index] })
    }
    if (enemies.every(enemy => enemy.life === 0)) return
    resultActive.push({ id: entry.id, enemies })
  }
  const defeats: Record<string, number> = {}
  if (value.defeats !== undefined) {
    if (!isRecord(value.defeats)) return
    for (const [id, mask] of Object.entries(value.defeats)) {
      const pack = packs.get(id)
      if (!pack || pack.index > unlocked || pack.pack.requires?.some(dependency => !cleared.includes(dependency)) ||
          !integer(mask, (1 << packArchetypes(pack.pack, count).length) - 1) || mask === 0) return
      defeats[id] = mask
    }
  }
  return { ...progress, players: resultPlayers, active: resultActive, ...(Object.keys(defeats).length ? { defeats } : {}) }
}
