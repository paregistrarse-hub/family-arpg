import type { EnemyId } from '../combat.ts'


export type WorldId = 'forest' | 'water' | 'desert'
export type DesertBiome = 'dunes' | 'oasis' | 'necropolis' | 'hive' | 'temple'
export type ForestMotif = 'glade' | 'trail' | 'hollow' | 'silk' | 'runes'
export type WaterBiome = 'reef' | 'kelp' | 'ruins' | 'abyss' | 'temple'
export type BossAppearance = 'spider' | 'guardian' | 'crab-captain' | 'shark' | 'kraken' | 'temple-guardian' | 'ant-queen' | 'eternal-pharaoh'
export interface Point { x: number; y: number }
export interface Rectangle extends Point { width: number; height: number }
export type TileRect = readonly [column: number, row: number, columns: number, rows: number]

export interface MapGeometry {
  columns: number
  rows: number
  tileSize: number
  walkable: readonly TileRect[]
  obstacles: readonly TileRect[]
  gates: readonly { after: string; tiles: TileRect }[]
}

export interface MapPalette {
  ground: string
  path: string
  shade: string
  moss: string
  light: string
  accent: string
}

export interface MapRegion {
  motif?: ForestMotif | WaterBiome | DesertBiome
  bounds: TileRect
  palette: MapPalette
}

export interface MapLandmark {
  position: Point
  kind: 'web' | 'runes' | 'crystals'
  color: number
}

export interface MapBoss {
  name: string
  appearance: BossAppearance
  strategy?: 'guardian' | 'kraken' | 'desert-guardian' | 'desert-queen' | 'desert-pharaoh' | 'temple-guardian' | 'ant-queen' | 'eternal-pharaoh'
  archetype: EnemyId
  life: number
  soloRecovery?: number
}

export interface MapEncounter {
  id: string
  zone: string
  position: Point
  enemies: readonly EnemyId[]
  legacyEnemies?: readonly EnemyId[]
  boss?: MapBoss
  requires?: readonly string[]
}

export interface MapZone {
  id: string
  name: string
  hint: string
  checkpoint: Point
  required: readonly string[]
  xp: number
  life: number
  damage: number
}

export interface MapChest {
  id: string
  zone: string
  position: Point
  name: string
  xp: number
}

export interface DungeonMap {
  id: string
  bestiary?: WorldId
  name: string
  geometry: MapGeometry
  regions: readonly MapRegion[]
  paths: readonly (readonly Point[])[]
  landmarks: readonly MapLandmark[]
  zones: readonly MapZone[]
  encounters: readonly MapEncounter[]
  chests: readonly MapChest[]
  victoryXp: number
  wildlife?: false
}
