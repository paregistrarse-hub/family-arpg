import { PLANET_STARS, isPlanetStar, type PlanetStar } from '../content/planet/masteries.ts'
import { PLANET_PHASES } from '../content/planet/catalog.ts'
import { planetRouteUnlocked } from '../content/planet/catalog.ts'
import { PREHISTORIC_PHASES, PREHISTORIC_STARS, isPrehistoricStar, prehistoricUnlocked, type PrehistoricStar } from '../content/prehistoric/catalog.ts'
import { CANDY_PHASES, candyUnlocked, type CandyStar } from '../content/candy/catalog.ts'
import { CANDY_STARS } from '../content/candy/rules.ts'
import { FOREST_PHASES, FOREST_STARS } from '../content/forest-campaign.ts'
import { DESERT_PHASES } from '../content/desert/catalog.ts'
import { desertUnlocked, isDesertStar, type DesertStar } from '../content/desert/rules.ts'
import { WATER_PHASES } from '../content/water/catalog.ts'
import { WATER_STARS, validWaterVictories, type WaterStar } from '../content/water/rules.ts'
import { isWaterStar } from '../content/worlds.ts'
import { isForestStar, validVictories, type ForestStar } from './campaign.ts'
import { VILLAGE_ALPHA as V } from '../content/village-alpha.ts'
import type { MerchantStock } from './village.ts'
import { CLASSES, SPECIES, type ClassId, type SpeciesId } from '../content/characters.ts'
import { BACKPACK_CAPACITY, SLOTS, type Slot } from '../content/items.ts'
import { ATTRIBUTES, PROGRESSION, type Attributes } from '../content/progression.ts'
import { SKILLS } from '../content/skills.ts'
import { grantXp, pointBudget, spentPoints, xpToNext, type Progression } from './progression.ts'
import { isRecord } from '../storage.ts'
import { equippedItems, parseSavedItem, validItemId, type Item } from './inventory.ts'
import { seal } from '../persistence/immutable.ts'

export const MAX_CHARACTERS = 8
export const MAX_NAME = 28

export type DevicePreference = { kind: 'keyboard' } | { kind: 'pad'; fingerprint: string }

export interface Character {
  id: string
  name: string
  species: SpeciesId
  role: ClassId
  color: string
  device?: DevicePreference
  progression: Progression
  attributes: Attributes
  skills: { basic?: string; special?: string }
  equipment: Partial<Record<Slot, string>>
  items?: Item[]
  gold?: number
  stock?: MerchantStock
  forestMastery?: true
  waterMastery?: true
  desertMastery?: true
  candyMastery?: true
  planetMastery?: true
  prehistoriaMastery?: true
  legacyEquipment?: Partial<Record<Slot, string>>
}

export interface PlayerProfile {
  id: string
  name: string
  characters: Character[]
  forestVictories?: string[]
  forestStars?: ForestStar[]
  waterVictories?: string[]
  waterStars?: WaterStar[]
  desertVictories?: string[]
  desertStars?: DesertStar[]
  candyVictories?: string[]
  candyStars?: CandyStar[]
  planetVictories?: string[]
  planetStars?: PlanetStar[]
  prehistoriaVictories?: string[]
  prehistoriaStars?: PrehistoricStar[]
}

type Appearance = Pick<Character, 'name' | 'species' | 'role' | 'color'>

export function validId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9_-]{1,100}$/i.test(value)
}

function validName(value: unknown): value is string {
  return typeof value === 'string' && value === value.trim() && value.length > 0 && value.length <= MAX_NAME &&
    !/[\u0000-\u001f\u007f]/.test(value)
}

function validAppearance(value: Record<string, unknown>): value is Record<string, unknown> & Appearance {
  return validName(value.name) && typeof value.species === 'string' && Object.hasOwn(SPECIES, value.species) &&
    typeof value.role === 'string' && Object.hasOwn(CLASSES, value.role) &&
    typeof value.color === 'string' && /^#[\da-f]{6}$/i.test(value.color)
}

function nonNegativeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function dict<T extends string, V>(value: unknown, keys: readonly T[], check: (field: unknown) => field is V) {
  if (!isRecord(value) || !Object.keys(value).every(key => keys.includes(key as T) && check(value[key]))) return
  return { ...value } as Partial<Record<T, V>>
}

function parseCharacter(value: unknown, legacy: boolean, inventory: boolean, economy: boolean, candy: boolean, prehistoric: boolean, planet: boolean): Character | undefined {
  if (!isRecord(value) || !validId(value.id)) return
  // Early v0.2 saves used these IDs. Normalize only when reading a saved character.
  const speciesId = value.species === 'wolf' ? 'tiger' : value.species === 'fox' ? 'monkey' : value.species
  const appearance = { ...value, species: speciesId }
  if (!validAppearance(appearance)) return
  const { id } = value
  const { name, species, role, color } = appearance
  const progression = value.progression
  if (!isRecord(progression) || !nonNegativeInt(progression.level) || progression.level < 1 ||
      progression.level > PROGRESSION.maxLevel || !nonNegativeInt(progression.xp)) return
  let attributes = dict(value.attributes, ATTRIBUTES, nonNegativeInt)
  const savedSkills = dict(value.skills, ['basic', 'special'] as const, validId)
  const equipment = dict(value.equipment, SLOTS, inventory ? validItemId : validId)
  if (!attributes || !savedSkills || !equipment) return
  const skills = { ...savedSkills }
  const level = progression.level
  const xp = progression.xp
  if (legacy && (spentPoints(attributes) > pointBudget(level) ||
      Object.values(attributes).some(value => value > PROGRESSION.maxAllocation))) attributes = {}
  const points = pointBudget(level) - spentPoints(attributes)
  if (points < 0 || Object.values(attributes).some(value => value > PROGRESSION.maxAllocation) ||
      (!legacy && (progression.points !== points || (level === PROGRESSION.maxLevel ? xp !== 0 : xp >= xpToNext(level))))) return
  const progress = legacy ? grantXp({ level, xp, points }, 0) : { level, xp, points }
  for (const kind of ['basic', 'special'] as const) {
    if (!skills[kind] || SKILLS[role].some(skill => skill.id === skills[kind] && skill.kind === kind && skill.level <= progress.level)) continue
    if (!legacy) return
    delete skills[kind]
  }

  let device: DevicePreference | undefined
  if (value.device !== undefined) {
    if (!isRecord(value.device)) return
    if (value.device.kind === 'keyboard') device = { kind: 'keyboard' }
    else if (value.device.kind === 'pad' && typeof value.device.fingerprint === 'string' &&
        value.device.fingerprint.length <= 2048) device = { kind: 'pad', fingerprint: value.device.fingerprint }
    else return
  }
  const character: Character = { id, name, species, role, color, device, progression: progress, attributes, skills, equipment }
  if (!inventory) {
    if (Object.keys(equipment).length) character.legacyEquipment = equipment
    character.equipment = {}
    return character
  }
  if (economy && value.gold !== undefined) {
    if (!nonNegativeInt(value.gold) || value.gold > V.maxGold) return
    if (value.gold) character.gold = value.gold
  }
  if (economy && value.stock !== undefined) {
    const { stock } = value
    if (!isRecord(stock) || !nonNegativeInt(stock.rotation) || !Number.isSafeInteger(stock.rotation) ||
        !nonNegativeInt(stock.level) || stock.level < 1 || stock.level > level ||
        !nonNegativeInt(stock.bought) || stock.bought >= 1 << V.merchant.stockSize) return
    character.stock = { rotation: stock.rotation, level: stock.level, bought: stock.bought }
  }
  if (value.legacyEquipment !== undefined) {
    const archived = dict(value.legacyEquipment, SLOTS, validId)
    if (!archived) return
    character.legacyEquipment = archived
  }
  if (value.items !== undefined) {
    if (!Array.isArray(value.items) || value.items.length > BACKPACK_CAPACITY + SLOTS.length) return
    const items: Item[] = []
    const ids = new Set<string>()
    for (const raw of value.items) {
      const item = parseSavedItem(economy || !isRecord(raw) ? raw : { ...raw, upgrade: undefined }, candy, prehistoric, planet)
      if (!item || ids.has(item.id)) return
      ids.add(item.id)
      items.push(item)
    }
    if (items.length) character.items = items
  }
  const equipped = equippedItems(character).length
  if (equipped !== Object.keys(equipment).length || (character.items?.length ?? 0) - equipped > BACKPACK_CAPACITY) return
  return character
}

const sealedProfiles = new WeakSet<PlayerProfile>()

export function parseRoster(value: unknown, legacy = false, inventory = false, reuse = false, economy = false, campaign = false, water = false, desert = false, candy = false, prehistoric = false, planet = false): PlayerProfile[] | undefined {
  if (!Array.isArray(value)) return
  const profiles: PlayerProfile[] = []
  const ids = new Set<string>()
  const characterIds = new Set<string>()
  const instanceIds = new Set<string>()
  for (const profile of value as unknown[]) {
    if (!isRecord(profile) || !validId(profile.id) || ids.has(profile.id) || !validName(profile.name) ||
        !Array.isArray(profile.characters) || profile.characters.length > MAX_CHARACTERS) return
    const sealed = reuse && water && sealedProfiles.has(profile as unknown as PlayerProfile)
      ? profile as unknown as PlayerProfile : undefined
    const victories = campaign ? profile.forestVictories : undefined
    const stars = campaign ? profile.forestStars : undefined
    if (!sealed && victories !== undefined && !validVictories(victories)) return
    if (!sealed && stars !== undefined && (!Array.isArray(stars) || stars.length > FOREST_STARS.length ||
        !Array.from(stars).every(isForestStar) || new Set(stars).size !== stars.length ||
        !FOREST_PHASES.every(phase => (victories as string[] | undefined)?.includes(phase.id)))) return
    const waterVictories = water ? profile.waterVictories : undefined
    const waterStars = water ? profile.waterStars : undefined
    const desertVictories = desert ? profile.desertVictories : undefined
    const desertStars = desert ? profile.desertStars : undefined
    const waterDone = Array.isArray(waterVictories) && WATER_PHASES.every(phase => waterVictories.includes(phase.id))
    if (!sealed && desertVictories !== undefined && (!Array.isArray(desertVictories) || desertVictories.length > 20 ||
        new Set(desertVictories).size !== desertVictories.length || !Array.from(desertVictories).every(id =>
          typeof id === 'string' && desertUnlocked(id, desertVictories, waterDone)))) return
    if (!sealed && desertStars !== undefined && (!Array.isArray(desertStars) || !Array.from(desertStars).every(isDesertStar) ||
        new Set(desertStars).size !== desertStars.length || !DESERT_PHASES.every(p => (desertVictories as string[] | undefined)?.includes(p.id)))) return
    const candyVictories = candy ? profile.candyVictories : undefined
    const candyStars = candy ? profile.candyStars : undefined
    const desertDone = Array.isArray(desertVictories) && DESERT_PHASES.every(p => desertVictories.includes(p.id))
    if (!sealed && candyVictories !== undefined && (!Array.isArray(candyVictories) || candyVictories.length > 20 ||
        new Set(candyVictories).size !== candyVictories.length || !Array.from(candyVictories).every(id =>
          typeof id === 'string' && candyUnlocked(id, candyVictories, desertDone)))) return
    if (!sealed && candyStars !== undefined && (!Array.isArray(candyStars) ||
        !Array.from(candyStars).every(id => CANDY_STARS.some(star => star.id === id)) ||
        new Set(candyStars).size !== candyStars.length ||
        !CANDY_PHASES.every(phase => (candyVictories as string[] | undefined)?.includes(phase.id)))) return
    const prehistoriaVictories = prehistoric ? profile.prehistoriaVictories : undefined
    const prehistoriaStars = prehistoric ? profile.prehistoriaStars : undefined
    const candyDone = Array.isArray(candyVictories) && CANDY_PHASES.every(p => candyVictories.includes(p.id))
    if (!sealed && prehistoriaVictories !== undefined && (!Array.isArray(prehistoriaVictories) || prehistoriaVictories.length > 20 ||
        new Set(prehistoriaVictories).size !== prehistoriaVictories.length || !Array.from(prehistoriaVictories).every(id =>
          typeof id === 'string' && prehistoricUnlocked(id, prehistoriaVictories, candyDone)))) return
    if (!sealed && prehistoriaStars !== undefined && (!Array.isArray(prehistoriaStars) || !Array.from(prehistoriaStars).every(isPrehistoricStar) ||
        new Set(prehistoriaStars).size !== prehistoriaStars.length ||
        !PREHISTORIC_PHASES.every(p => (prehistoriaVictories as string[] | undefined)?.includes(p.id)))) return
    const planetStars=planet?profile.planetStars:undefined
    const planetVictories=planet?profile.planetVictories:undefined
    const prehistoricDone=Array.isArray(prehistoriaVictories)&&PREHISTORIC_PHASES.every(p=>prehistoriaVictories.includes(p.id))
    if(!sealed&&planetVictories!==undefined&&(!Array.isArray(planetVictories)||planetVictories.length>20||
        new Set(planetVictories).size!==planetVictories.length||!Array.from(planetVictories).every(id=>
          typeof id==='string'&&planetRouteUnlocked(id,planetVictories,prehistoricDone)))) return
    if(!sealed&&planetStars!==undefined&&(!Array.isArray(planetStars)||planetStars.length>3||
      new Set(planetStars).size!==planetStars.length||!Array.from(planetStars).every(isPlanetStar)||
      !Array.isArray(planetVictories)||!PLANET_PHASES.every(p=>planetVictories.includes(p.id))))return
    const forestDone = FOREST_PHASES.every(phase => (victories as string[] | undefined)?.includes(phase.id))
    if (!sealed && waterVictories !== undefined && !validWaterVictories(waterVictories, forestDone)) return
    if (!sealed && waterStars !== undefined && (!Array.isArray(waterStars) || !Array.from(waterStars).every(isWaterStar) ||
        new Set(waterStars).size !== waterStars.length || waterStars.length > WATER_STARS.length ||
        !WATER_PHASES.every(phase => (waterVictories as string[] | undefined)?.includes(phase.id)))) return
    const characters: Character[] = []
    for (const entry of profile.characters) {
      const character: Character | undefined = sealed ? entry : parseCharacter(entry, legacy, inventory, economy, candy, prehistoric, planet)
      if (!character || characterIds.has(character.id)) return
      for (const item of character.items ?? []) {
        if (instanceIds.has(item.id)) return
        instanceIds.add(item.id)
      }
      characterIds.add(character.id)
      if (!sealed && Array.isArray(stars) && stars.length === FOREST_STARS.length) character.forestMastery = true
      if (!sealed && Array.isArray(waterStars) && waterStars.length === WATER_STARS.length) character.waterMastery = true
      if (!sealed && Array.isArray(desertStars) && desertStars.length === 3) character.desertMastery = true
      if (!sealed && Array.isArray(candyStars) && candyStars.length === CANDY_STARS.length) character.candyMastery = true
      if (!sealed && Array.isArray(prehistoriaStars) && prehistoriaStars.length === PREHISTORIC_STARS.length) character.prehistoriaMastery = true
      if(!sealed&&Array.isArray(planetStars)&&planetStars.length===PLANET_STARS.length)character.planetMastery=true
      characters.push(character)
    }
    ids.add(profile.id)
    const parsed = sealed ?? { id: profile.id, name: profile.name, characters,
      ...(Array.isArray(victories) && victories.length ? { forestVictories: [...victories] } : {}),
      ...(Array.isArray(stars) && stars.length ? { forestStars: [...stars] } : {}),
      ...(Array.isArray(waterVictories) && waterVictories.length ? { waterVictories: [...waterVictories] } : {}),
      ...(Array.isArray(waterStars) && waterStars.length ? { waterStars: [...waterStars] } : {}),
      ...(Array.isArray(desertVictories) && desertVictories.length ? { desertVictories: [...desertVictories] } : {}),
      ...(Array.isArray(desertStars) && desertStars.length ? { desertStars: [...desertStars] } : {}),
      ...(Array.isArray(candyVictories) && candyVictories.length ? { candyVictories: [...candyVictories] } : {}),
      ...(Array.isArray(candyStars) && candyStars.length ? { candyStars: [...candyStars] } : {}),
      ...(Array.isArray(planetStars) && planetStars.length ? { planetStars: [...planetStars] } : {}),
      ...(Array.isArray(planetVictories) && planetVictories.length ? { planetVictories: [...planetVictories] } : {}),
      ...(Array.isArray(prehistoriaVictories) && prehistoriaVictories.length ? { prehistoriaVictories: [...prehistoriaVictories] } : {}),
      ...(Array.isArray(prehistoriaStars) && prehistoriaStars.length ? { prehistoriaStars: [...prehistoriaStars] } : {}) }
    if (reuse && water && !sealed) sealedProfiles.add(seal(parsed))
    profiles.push(parsed)
  }
  return profiles
}

export function addProfile(profiles: PlayerProfile[], name: string, id: string): PlayerProfile[] {
  name = name.trim()
  if (!validName(name)) throw new Error(`Escribe un nombre de hasta ${MAX_NAME} caracteres.`)
  if (!validId(id) || profiles.some(profile => profile.id === id)) throw new Error('El identificador del perfil ya existe.')
  return [...profiles, { id, name, characters: [] }]
}

export function addCharacter(
  profiles: PlayerProfile[], profileId: string, appearance: Appearance, id: string,
): PlayerProfile[] {
  const profile = profiles.find(profile => profile.id === profileId)
  if (!profile) throw new Error('Selecciona un perfil.')
  if (profile.characters.length >= MAX_CHARACTERS) throw new Error('Este perfil ya tiene ocho personajes.')
  const character = { ...appearance, name: appearance.name.trim() }
  if (!validAppearance(character)) throw new Error('Revisa el nombre, la especie, la clase y el color.')
  if (!validId(id) || profiles.some(profile => profile.characters.some(character => character.id === id))) {
    throw new Error('El identificador del personaje ya existe.')
  }
  return profiles.map(other => other !== profile ? other : {
    ...profile,
    characters: [...profile.characters, {
      ...character, id, ...(profile.planetStars?.length===3?{planetMastery:true as const}:{}), ...(profile.prehistoriaStars?.length === 3 ? { prehistoriaMastery: true as const } : {}), progression: { level: PROGRESSION.firstLevel, xp: 0, points: 0 }, attributes: {}, skills: {}, equipment: {},
    }],
  })
}
