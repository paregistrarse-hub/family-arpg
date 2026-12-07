import type { DungeonMap } from '../content/maps/types.ts'
import { dungeonXp, parseDungeon, type DungeonSave } from '../domain/dungeon.ts'
import { PROGRESSION } from '../content/progression.ts'
import { forestXp, parseForest, type ForestState } from '../domain/forest.ts'
import { shareXp } from '../domain/progression.ts'
import { partyKey } from '../domain/party.ts'
import { parseRoster, validId, type PlayerProfile } from '../domain/roster.ts'
import { loadLegacyRound, parseRound, type RoundState } from '../game/save.ts'
import { parseProfile, type Profile } from '../input/bindings.ts'
import { isRecord, readLocal } from '../storage.ts'

export const FORMAT = 'wildverse.save'
export const SAVE_VERSION = 6
export const LEGACY_CONTROLS_KEY = 'family-arpg.controls.v1'
export const MAX_PASTE_BYTES = 4 * 1024 * 1024

export type Calibrations = [Array<[string, Profile]>, Array<[string, Profile]>]

export interface Checkpoint {
  characters: string[]
  round: RoundState
  forest?: ForestState
}

export interface DungeonCheckpoint {
  characters: string[]
  dungeon: DungeonSave
}

export interface GameSave {
  format: typeof FORMAT
  version: typeof SAVE_VERSION
  profiles: PlayerProfile[]
  calibrations: Calibrations
  arenas: Checkpoint[]
  dungeons?: DungeonCheckpoint[]
  legacyRound?: RoundState
}

function parseCalibrations(value: unknown, strict = true): Calibrations | undefined {
  if (!Array.isArray(value) || value.length !== 2) return
  const result: Calibrations = [[], []]
  for (const slot of [0, 1] as const) {
    const group: unknown = value[slot]
    if (!Array.isArray(group)) return
    const known = new Set<string>()
    for (const entry of group as unknown[]) {
      if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== 'string' ||
          entry[0].length > 2048 || known.has(entry[0]) || !isRecord(entry[1])) {
        if (strict) return
        continue
      }
      const profile = parseProfile(entry[1])
      if (strict && Object.keys(entry[1]).some(key =>
        (key !== 'attacks' && key !== 'dpad' && key !== 'stick' && key !== 'menu' && key !== 'interaction') ||
        (entry[1][key] !== undefined && profile[key] === undefined))) return
      known.add(entry[0])
      result[slot].push([entry[0], profile])
    }
  }
  return result
}

export function legacySave(): GameSave {
  const controls = readLocal(LEGACY_CONTROLS_KEY)
  return {
    format: FORMAT, version: SAVE_VERSION, profiles: [], arenas: [],
    calibrations: (isRecord(controls) && controls.version === 1 && parseCalibrations(controls.profiles, false)) || [[], []],
    legacyRound: loadLegacyRound(),
  }
}

function supportedVersion(version: unknown): boolean {
  return version === SAVE_VERSION || version === 5 || version === 4 || version === 3 || version === 2
}

export function parseSave(value: unknown): GameSave | undefined {
  if (!isRecord(value) || value.format !== FORMAT || !supportedVersion(value.version) || !Array.isArray(value.arenas)) return
  const profiles = parseRoster(value.profiles, value.version === 2 || value.version === 3)
  const calibrations = parseCalibrations(value.calibrations)
  const legacyRound = value.legacyRound === undefined ? undefined : parseRound(value.legacyRound)
  if (!profiles || !calibrations || (value.legacyRound !== undefined && legacyRound?.version !== 1)) return

  const ids = new Set(profiles.flatMap(profile => profile.characters.map(character => character.id)))
  const validCharacters = (characters: unknown): characters is string[] => Array.isArray(characters) &&
    characters.length >= 1 && characters.length <= 3 && new Set(characters).size === characters.length &&
    Array.from(characters).every(id => validId(id) && ids.has(id))
  const keys = new Set<string>()
  const arenas: Checkpoint[] = []
  for (const entry of value.arenas as unknown[]) {
    if (!isRecord(entry) || !validCharacters(entry.characters)) return
    const characters = entry.characters
    const round = parseRound(entry.round, characters.length)
    if (!round) return
    const supportsForest = value.version === 5 || value.version === SAVE_VERSION
    const forest = supportsForest && entry.forest !== undefined ? parseForest(entry.forest, round) : undefined
    if (supportsForest && entry.forest !== undefined && !forest) return
    const key = checkpointKey(characters, !!forest)
    if (keys.has(key)) return
    keys.add(key)
    arenas.push({ characters, round, ...(forest ? { forest } : {}) })
  }
  const dungeons: DungeonCheckpoint[] = []
  if (value.version === SAVE_VERSION && value.dungeons !== undefined) {
    if (!Array.isArray(value.dungeons)) return
    for (const entry of value.dungeons as unknown[]) {
      if (!isRecord(entry) || !validCharacters(entry.characters)) return
      const dungeon = parseDungeon(entry.dungeon, entry.characters.length)
      if (!dungeon) return
      const key = dungeonKey(dungeon.mapId, entry.characters)
      if (keys.has(key)) return
      keys.add(key)
      dungeons.push({ characters: entry.characters, dungeon })
    }
  }
  return { format: FORMAT, version: SAVE_VERSION, profiles, calibrations, arenas, legacyRound,
    ...(dungeons.length ? { dungeons } : {}) }
}

export function parseImport(text: string, current: GameSave): { data: GameSave; legacy: boolean } {
  let value: unknown
  try { value = JSON.parse(text) } catch { throw new Error('El archivo no contiene JSON válido.') }
  if (isRecord(value) && value.format === FORMAT && !supportedVersion(value.version)) {
    throw new Error('Esta versión del guardado no es compatible.')
  }
  const save = parseSave(value)
  if (save) return { data: save, legacy: false }
  const legacyRound = parseRound(value)
  if (legacyRound?.version === 1) return { data: { ...current, legacyRound }, legacy: true }
  throw new Error('La copia contiene datos de partida inválidos.')
}

export function roundExperience(previous: RoundState | undefined, next: RoundState): number {
  const reward = next.rewards
  if (!reward) return 0
  const old = previous?.rewards
  const already = old?.run === reward.run ? old.foes
    : !old ? previous?.enemies.flatMap((enemy, index) => enemy.life === 0 ? [index] : []) ?? [] : []
  const objective = old?.run === reward.run ? old.objective
    : !old && !!previous?.enemies.every(enemy => enemy.life === 0)
  return reward.foes.reduce((xp, index) => xp + (already.includes(index) ? 0
    : PROGRESSION.enemyXp[next.enemies[index]?.archetype ?? 'basic']), 0) +
    (reward.objective && !objective ? PROGRESSION.arenaObjectiveXp : 0)
}

function checkpointKey(characters: string[], forest: boolean): string {
  return (forest ? 'forest:' : 'arena:') + partyKey(characters)
}

export function findCheckpoint(data: GameSave, characters: string[], forest: boolean): Checkpoint | undefined {
  const key = checkpointKey(characters, forest)
  return data.arenas.find(entry => checkpointKey(entry.characters, !!entry.forest) === key)
}

export function recordRound(data: GameSave, characters: string[], round: RoundState, forest?: ForestState): GameSave {
  if (characters.length === 0) return { ...data, legacyRound: round }
  const key = checkpointKey(characters, !!forest)
  const previous = findCheckpoint(data, characters, !!forest)
  const prior = previous?.forest
  const xp = forest
    ? Math.max(0, forestXp(forest) - (prior?.run === forest.run ? forestXp(prior) : 0))
    : roundExperience(previous?.round, round)
  const profiles = shareXp(data.profiles, characters, xp)
  const checkpoint = { characters, round, ...(forest ? { forest } : {}) }
  return { ...data, profiles, arenas: [checkpoint, ...data.arenas.filter(entry =>
    checkpointKey(entry.characters, !!entry.forest) !== key)] }
}

function dungeonKey(mapId: string, characters: string[]): string {
  return `dungeon:${mapId}:${partyKey(characters)}`
}

export function findDungeonCheckpoint(data: GameSave, mapId: string, characters: string[]): DungeonCheckpoint | undefined {
  const key = dungeonKey(mapId, characters)
  return data.dungeons?.find(entry => dungeonKey(entry.dungeon.mapId, entry.characters) === key)
}

export function recordDungeon(data: GameSave, map: DungeonMap, characters: string[], dungeon: DungeonSave): GameSave {
  const key = dungeonKey(map.id, characters)
  const prior = findDungeonCheckpoint(data, map.id, characters)?.dungeon
  const xp = Math.max(0, dungeonXp(map, dungeon) - (prior?.run === dungeon.run ? dungeonXp(map, prior) : 0))
  const profiles = shareXp(data.profiles, characters, xp)
  return { ...data, profiles, dungeons: [{ characters, dungeon }, ...(data.dungeons ?? []).filter(entry =>
    dungeonKey(entry.dungeon.mapId, entry.characters) !== key)] }
}
