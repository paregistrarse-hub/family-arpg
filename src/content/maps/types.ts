import type { PrehistoricBossId } from '../prehistoric/bestiary.ts'
import type { PrehistoricHazardPlacement } from '../../domain/prehistoric-hazards.ts'
import type { CandyBossId } from '../candy/rules.ts'
import type { EnemyId } from '../combat.ts'


export type WorldId = 'forest' | 'water' | 'desert' | 'candy' | 'prehistoric' | 'planet'
export type CandyBiome = 'sugar-meadow' | 'licorice-wood' | 'chocolate-river' | 'caramel-fortress' | 'nightmare-palace'
export type CandyHazardKind = 'syrup' | 'licorice-snare' | 'hot-chocolate' | 'caramel-fracture' | 'nightmare-fracture'
export type DesertBiome = 'dunes' | 'oasis' | 'necropolis' | 'hive' | 'temple'
export type ForestMotif = 'glade' | 'trail' | 'hollow' | 'silk' | 'runes'
export type WaterBiome = 'reef' | 'kelp' | 'ruins' | 'abyss' | 'temple'
export type BossAppearance = 'planet-boss' | 'spider' | 'guardian' | 'crab-captain' | 'shark' | 'kraken' | 'temple-guardian' | 'ant-queen' | 'eternal-pharaoh' | CandyBossId | PrehistoricBossId | 'triceratops-elite'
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
  motif?: ForestMotif | WaterBiome | DesertBiome | CandyBiome
  bounds: TileRect
  palette: MapPalette
}

export interface MapLandmark {
  position: Point
  kind: 'web' | 'runes' | 'crystals'
  color: number
  assetId?: string
}

export interface MapBoss {
  name: string
  appearance: BossAppearance
  strategy?: 'guardian' | 'kraken' | 'desert-guardian' | 'desert-queen' | 'desert-pharaoh' | 'temple-guardian' | 'ant-queen' | 'eternal-pharaoh' | CandyBossId | PrehistoricBossId | 'triceratops-elite'
  archetype: EnemyId
  life: number
  soloRecovery?: number
}

export interface PlanetPatrolMember { enemyId: string; archetype: EnemyId; position: Point; radius: number; life: number; damage: number; reinforcement?: number }

export interface MapEncounter {
  id: string
  zone: string
  position: Point
  enemies: readonly EnemyId[]
  fixedPatrol?: readonly PlanetPatrolMember[]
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

export interface MapHazard {
  id: string
  kind: CandyHazardKind
  zone: string
  position: Point
  radius: number
  warningMs: number
  activeMs: number
  periodMs: number
}

export interface DungeonMap {
  id: string
  bestiary?: WorldId
  planetBiome?: string
  planetGenerators?: readonly Point[]
  name: string
  geometry: MapGeometry
  regions: readonly MapRegion[]
  paths: readonly (readonly Point[])[]
  landmarks: readonly MapLandmark[]
  zones: readonly MapZone[]
  encounters: readonly MapEncounter[]
  chests: readonly MapChest[]
  victoryXp: number
  hazards?: readonly MapHazard[]
  prehistoricHazards?: readonly PrehistoricHazardPlacement[]
  prehistoricTrial?: true
  prehistoricNests?: readonly Point[]
  wildlife?: false
}
