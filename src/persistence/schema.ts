import { isPlanetStar } from '../content/planet/masteries.ts'
import { isPrehistoricStar } from '../content/prehistoric/catalog.ts'
import { isCandyStar } from '../content/candy/catalog.ts'
import { isDesertStar } from '../content/desert/rules.ts'
import { campaignIdentity, isWaterStar, WORLDS, type CampaignStar } from '../content/worlds.ts'
import { campaignUnlocked, challengePassed, challengeUnlocked, participantProfiles } from '../domain/campaign.ts'
import type { DungeonMap, Point } from '../content/maps/types.ts'
import { dungeonMap } from '../content/maps/index.ts'
import { dungeonXp, parseDungeon, type DungeonSave } from '../domain/dungeon.ts'
import { PROGRESSION } from '../content/progression.ts'
import { forestXp, parseForest, type ForestState } from '../domain/forest.ts'
import { deriveStats, shareXp } from '../domain/progression.ts'
import { addToBackpack, characterById, parseSavedItem, replaceCharacter } from '../domain/inventory.ts'
import { adventureRewards, type LootDrop } from '../domain/loot.ts'
import { availableStockIds, creditAdventure, stockId } from '../domain/village.ts'
import { partyKey } from '../domain/party.ts'
import { parseRoster, validId, type Character, type PlayerProfile } from '../domain/roster.ts'
import { MAX_LIFE, MAX_MANA } from '../game/arena.ts'
import { loadLegacyRound, parseRound, type RoundState } from '../game/save.ts'
import { parseProfile, type Profile } from '../input/bindings.ts'
import { isRecord, readLocal } from '../storage.ts'
import { seal } from './immutable.ts'

export const FORMAT = 'wildverse.save'
export const SAVE_VERSION = 16
export const LEGACY_CONTROLS_KEY = 'family-arpg.controls.v1'
export const MAX_PASTE_BYTES = 4 * 1024 * 1024
export const MAX_IMPORT_BYTES = 64 * 1024 * 1024
const IMPORT_SIZE_ERROR = 'La copia supera el límite de importación de 64 MiB.'

export function checkImportSize(bytes: number): void {
  if (bytes > MAX_IMPORT_BYTES) throw new Error(IMPORT_SIZE_ERROR)
}

// UTF-8 needs at most three bytes per UTF-16 code unit. Encode only near
// the limit, and reject oversized strings without allocating another copy.
export function exceedsTextLimit(text: string, limit: number): boolean {
  return text.length > limit || (text.length * 3 > limit && new Blob([text]).size > limit)
}

export type Calibrations = [Array<[string, Profile]>, Array<[string, Profile]>]

export interface Checkpoint {
  characters: string[]
  round: RoundState
  forest?: ForestState
}

export interface DungeonCheckpoint {
  characters: string[]
  dungeon: DungeonSave
  loot?: LootDrop[]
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
  return version === SAVE_VERSION || version === 15 || version === 14 || version === 13 || version === 12 || version === 11 || version === 10 || version === 9 || version === 8 || version === 7 || version === 6 || version === 5 || version === 4 || version === 3 || version === 2
}

const sealedArenas = new WeakSet<Checkpoint>()
const sealedDungeons = new WeakSet<DungeonCheckpoint>()

export function parseSave(value: unknown, reuse = false): GameSave | undefined {
  if (!isRecord(value) || value.format !== FORMAT || !supportedVersion(value.version) || !Array.isArray(value.arenas)) return
  const planet = value.version === SAVE_VERSION
  const prehistoric = planet || value.version === 15
  const candy = prehistoric || value.version === 14
  const desert = candy || value.version === 13
  const water = desert || value.version === 12 || value.version === 11
  const campaign = water || value.version === 10 || value.version === 9
  const economy = campaign || value.version === 8
  const inventory = economy || value.version === 7
  const profiles = parseRoster(value.profiles, value.version === 2 || value.version === 3, inventory, reuse, economy, campaign, water, desert, candy, prehistoric, planet)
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
    const cached = reuse && inventory && sealedArenas.has(entry as unknown as Checkpoint)
      ? entry as unknown as Checkpoint : undefined
    if (cached) {
      const key = checkpointKey(characters, !!cached.forest)
      if (keys.has(key)) return
      keys.add(key)
      arenas.push(cached)
      continue
    }
    const round = parseRound(entry.round, characters.length)
    if (!round) return
    const supportsForest = value.version === 5 || value.version === 6 || inventory
    const forest = supportsForest && entry.forest !== undefined ? parseForest(entry.forest, round) : undefined
    if (supportsForest && entry.forest !== undefined && !forest) return
    const key = checkpointKey(characters, !!forest)
    if (keys.has(key)) return
    keys.add(key)
    const parsed = { characters: [...characters], round, ...(forest ? { forest } : {}) }
    if (reuse) sealedArenas.add(seal(parsed))
    arenas.push(parsed)
  }
  const dungeons: DungeonCheckpoint[] = []
  const itemIds = new Set(profiles.flatMap(profile => profile.characters.flatMap(character => character.items?.map(item => item.id) ?? [])))
  if ((value.version === 6 || inventory) && value.dungeons !== undefined) {
    if (!Array.isArray(value.dungeons)) return
    for (const entry of value.dungeons as unknown[]) {
      if (!isRecord(entry) || !validCharacters(entry.characters)) return
      const cached = reuse && inventory && sealedDungeons.has(entry as unknown as DungeonCheckpoint)
        ? entry as unknown as DungeonCheckpoint : undefined
      const dungeon = cached?.dungeon ?? parseDungeon(entry.dungeon, entry.characters.length)
      if (!dungeon) return
      const world = dungeonMap(dungeon.mapId)?.bestiary
      if ((world === 'water' || world === 'desert' || world === 'candy' || world === 'prehistoric' || world === 'planet') &&
          (!(world === 'water' ? water : world === 'desert' ? desert : world === 'candy' ? candy : world === 'planet' ? planet : prehistoric) ||
           !campaignUnlocked(profiles, entry.characters, dungeon.mapId))) return
      if (!desert && value.version !== 12 && dungeon.wildDefeats?.length) return
      const key = dungeonKey(dungeon.mapId, entry.characters)
      if (keys.has(key)) return
      keys.add(key)
      if (cached) {
        for (const drop of cached.loot ?? []) {
          if (itemIds.has(drop.item.id)) return
          itemIds.add(drop.item.id)
        }
        dungeons.push(cached)
        continue
      }
      const loot: LootDrop[] = []
      if (inventory && entry.loot !== undefined) {
        if (!Array.isArray(entry.loot)) return
        const { geometry } = dungeonMap(dungeon.mapId)!
        for (const raw of entry.loot) {
          if (!isRecord(raw) || typeof raw.owner !== 'string' || !entry.characters.includes(raw.owner) || !isRecord(raw.position)) return
          const item = parseSavedItem(economy || !isRecord(raw.item) ? raw.item : { ...raw.item, upgrade: undefined }, candy, prehistoric, planet)
          const { x, y } = raw.position
          if (!item || item.favorite || itemIds.has(item.id) || typeof x !== 'number' || typeof y !== 'number' ||
              !(x >= 0 && x < geometry.columns * geometry.tileSize && y >= 0 && y < geometry.rows * geometry.tileSize)) return
          itemIds.add(item.id)
          loot.push({ item, owner: raw.owner, position: { x, y } })
        }
      }
      const parsed = { characters: [...entry.characters], dungeon, ...(loot.length ? { loot } : {}) }
      if (reuse) sealedDungeons.add(seal(parsed))
      dungeons.push(parsed)
    }
  }
  for (const profile of profiles) for (const character of profile.characters) {
    for (const index of availableStockIds(character)) {
      if (itemIds.has(stockId(character.id, character.stock!.rotation, index))) return
    }
  }
  return { format: FORMAT, version: SAVE_VERSION, profiles, calibrations, arenas, legacyRound,
    ...(dungeons.length ? { dungeons } : {}) }
}

export function parseImport(text: string, current: GameSave): { data: GameSave; legacy: boolean } {
  if (exceedsTextLimit(text, MAX_IMPORT_BYTES)) throw new Error(IMPORT_SIZE_ERROR)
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

export function recordDungeon(data: GameSave, map: DungeonMap, characters: string[], dungeon: DungeonSave,
  positions?: ReadonlyMap<string, Point>): GameSave {
  if (dungeon.mapId !== map.id || !campaignUnlocked(data.profiles, characters, map.id)) return data
  const key = dungeonKey(map.id, characters)
  const checkpoint = findDungeonCheckpoint(data, map.id, characters)
  const prior = checkpoint?.dungeon
  const xp = Math.max(0, dungeonXp(map, dungeon) - (prior?.run === dungeon.run ? dungeonXp(map, prior) : 0))
  let profiles = shareXp(data.profiles, characters, xp)
  const members = characters.map(id => characterById(data.profiles, id))
  const rewards = members.every(member => member !== undefined)
    ? adventureRewards(map, members, dungeon, prior, checkpoint?.loot ?? [], positions) : undefined
  if (rewards && (rewards.gold || rewards.victory)) profiles = profiles.map(profile => {
    if (!profile.characters.some(character => characters.includes(character.id))) return profile
    return { ...profile, characters: profile.characters.map(character => characters.includes(character.id)
      ? creditAdventure(character, rewards.gold, rewards.victory) : character) }
  })
  const identity = campaignIdentity(map.id)
  if (rewards?.victory && identity) {
    const owners = new Set(participantProfiles(profiles, characters))
    const { victories } = WORLDS[identity.world]
    profiles = profiles.map(profile => owners.has(profile) && !profile[victories]?.includes(map.id)
      ? { ...profile, [victories]: [...profile[victories] ?? [], map.id] } : profile)
  }
  const loot = rewards?.loot ?? []
  return { ...data, profiles, dungeons: [{ characters, dungeon, ...(loot.length ? { loot } : {}) }, ...(data.dungeons ?? []).filter(entry =>
    dungeonKey(entry.dungeon.mapId, entry.characters) !== key)] }
}

export function collectDungeonLoot(data: GameSave, mapId: string, characters: string[], owner: string, id: string): GameSave | undefined {
  return collectDungeonLootBatch(data, mapId, characters, owner, [id])
}

export function collectDungeonLootBatch(data: GameSave, mapId: string, characters: string[], owner: string,
  ids: readonly string[], run?: string): GameSave | undefined {
  const checkpoint = findDungeonCheckpoint(data, mapId, characters)
  const character = characterById(data.profiles, owner)
  if (!checkpoint || !character || (run && checkpoint.dungeon.run !== run) || !checkpoint.loot?.length) return
  const personal = new Map(checkpoint.loot.filter(drop => drop.owner === owner).map(drop => [drop.item.id, drop]))
  const removed = new Set<string>()
  let next = character
  for (const id of ids) {
    const drop = personal.get(id)
    if (!drop || removed.has(id)) continue
    const picked = addToBackpack(next, drop.item)
    if (picked !== next) removed.add(id)
    next = picked
  }
  if (!removed.size) return
  const loot = checkpoint.loot.filter(entry => !removed.has(entry.item.id))
  return { ...data, profiles: replaceCharacter(data.profiles, next),
    dungeons: data.dungeons?.map(entry => entry === checkpoint ? { ...checkpoint, loot } : entry) }
}

export function recordEquipment(data: GameSave, before: Character, after: Character): GameSave {
  const profiles = replaceCharacter(data.profiles, after)
  const old = deriveStats(before)
  const next = deriveStats(after)
  if (old.life === next.life && old.mana === next.mana) return { ...data, profiles }
  const recalculate = (characters: string[], players: RoundState['players']): RoundState['players'] => players.map((player, index) =>
    characters[index] !== before.id ? player : {
      ...player, life: Math.min(MAX_LIFE, player.life * old.life / next.life), mana: Math.min(MAX_MANA, player.mana * old.mana / next.mana),
    })
  return {
    ...data, profiles,
    arenas: data.arenas.map(entry => entry.characters.includes(before.id) && entry.round.version !== 1 ? {
      ...entry, round: { ...entry.round, players: recalculate(entry.characters, entry.round.players) },
    } : entry),
    dungeons: data.dungeons?.map(entry => entry.characters.includes(before.id) ? {
      ...entry, dungeon: { ...entry.dungeon, players: recalculate(entry.characters, entry.dungeon.players) },
    } : entry),
  }
}

export function recordMastery(data: GameSave, ids: string[], star: CampaignStar, map: DungeonMap, snapshot: DungeonSave): GameSave | undefined {
  if (ids.length !== snapshot.stats.length || !challengeUnlocked(data.profiles, ids, star) || !challengePassed(star, map, snapshot)) return
  const { earned, mastery, stars } = WORLDS[isPlanetStar(star)?'planet':isPrehistoricStar(star) ? 'prehistoric' : isCandyStar(star) ? 'candy' : isDesertStar(star) ? 'desert' : isWaterStar(star) ? 'water' : 'forest']
  const owners = participantProfiles(data.profiles, ids).filter(profile =>
    !(profile[earned] as readonly CampaignStar[] | undefined)?.includes(star))
  let next = data
  for (const owner of owners) {
    if ((owner[earned]?.length ?? 0) === stars.length - 1) {
      for (const character of owner.characters) next = recordEquipment(next, character, { ...character, [mastery]: true })
    }
    next = { ...next, profiles: next.profiles.map(profile => profile.id === owner.id
      ? { ...profile, [earned]: [...owner[earned] ?? [], star] } : profile) }
  }
  return next
}
