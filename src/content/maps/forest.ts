import { FOREST, FOREST_BOSSES, FOREST_ENCOUNTERS } from '../forest.ts'
import { forestArchetype } from '../forest-enemies.ts'
import type { DungeonMap, MapBoss, MapEncounter, MapZone, Point } from './types.ts'

const tileSize = 180
const point = (column: number, row: number): Point => ({ x: column * tileSize, y: row * tileSize })
const positions = [
  [[6.5, 15.5], [4.5, 13.5], [7, 17.5], [8, 15.7]],
  [[13, 16.4], [12.4, 12.5], [18, 12.5], [18.5, 6.5], [20.4, 7.5]],
  [[25, 6.2], [26.2, 4.4], [28.8, 10.1], [27.9, 13.5], [30.5, 5], [32, 9.5], [33, 8.5]],
  [[36.4, 12.5], [36.5, 18.5], [39, 13], [42.5, 17.5]],
  [[47.6, 14.8], [48.5, 10.6], [51.6, 8.5], [54.5, 4.5]],
] as const
const bosses: Record<'spider' | 'guardian', MapBoss> = {
  spider: { ...FOREST_BOSSES.spider, name: FOREST_BOSSES.spider.title, appearance: 'spider' },
  guardian: { ...FOREST_BOSSES.guardian, name: FOREST_BOSSES.guardian.title, life: 3600, soloRecovery: 1.5, appearance: 'guardian', strategy: 'guardian' },
}
const routes: readonly (readonly (readonly [number, number])[])[] = [
  [[2.3,15.5],[5,15.5],[8.8,15.8],[11.3,15.8],[12.5,16],[12.5,11],[12.5,5.5],[16,5.5],[19.4,6.7],[24.8,6.7]],
  [[12.5,16],[17.7,16],[17.7,9],[18.5,6.5]],
  [[12.5,9.5],[10.45,9.5]],
  [[24.8,6.7],[27,6.7],[30.5,6.7],[31.5,8.7],[35.8,8.7],[36.2,12.5],[38.5,13.2],[42.6,14],[42.6,16.6],[47.6,16.6]],
  [[26.4,7],[27.5,9.5],[27.5,14.5],[31.5,14.5],[31.5,9.5]],
  [[36.2,12.5],[36.2,18.5],[39,18.5],[42.6,17]],
  [[47.6,16.6],[47.6,12.5],[49.5,10.6],[51.8,8.3],[54.5,4.5]],
  [[47.6,12.5],[46.5,11.5],[45.5,10.5]],
]
const stops: readonly (readonly [number, number])[] = [[2.3,15.5],[10.7,15.8],[24.5,6.7],[35.6,8.7],[46.7,16.7]]
const gates = [[9,15,1,2], [22,6,1,2], [34,8,1,2], [45,16,1,2]] as const
const ids = ['entrada', 'senderos', 'emboscada', 'nido', 'santuario']
const names = ['Umbral del bosque', 'Bifurcación de los helechos', 'Hondonada de la emboscada', 'Nido de la Araña gigante', 'Santuario del Guardián']
const hints = [
  'Sigue el sendero de tierra y despeja las patrullas del umbral.',
  'Los dos ramales se reúnen al norte. Busca el desvío entre los helechos.',
  'Cruza la hondonada. Las luces moradas señalan el paso al nido.',
  'Encuentra la Araña gigante al fondo del nido y esquiva su embestida.',
  'Alcanza el claro de las runas y vence al Guardián.',
]

const packId = (zone: number, pack: number) => `${ids[zone]}-${pack + 1}`
const optional = (zone: number, pack: number) => zone === 2 && pack === 3 || zone === 3 && pack === 1
const required = FOREST_ENCOUNTERS.map(({ waves }, zone) => waves.flatMap((_, pack) =>
  optional(zone, pack) ? [] : [packId(zone, pack)]))

export const FOREST_DUNGEON: DungeonMap = {
  id: 'bosque-encantado',
  bestiary: 'forest',
  name: 'Bosque encantado',
  geometry: {
    columns: 58, rows: 21, tileSize,
    gates: gates.map((tiles, index) => ({ after: ids[index]!, tiles })),
    walkable: [
      [1,12,8,7], [9,15,3,2],
      [11,14,9,4], [11,4,3,11], [16,5,4,10], [11,4,11,4], [10,8,2,3], [19,6,8,2],
      [24,3,10,8], [26,10,3,6], [30,10,3,6], [26,13,7,3],
      [33,8,5,2], [35,9,3,11], [37,12,8,8],
      [44,16,5,2], [47,10,3,7], [45,10,3,2], [48,2,9,10],
    ],
    obstacles: [
      [4,14,1,1], [5,17,1,1], [7,13,1,1], [14,15,1,1], [17,9,1,1], [15,4,1,1],
      [27,5,1,1], [29,8,2,1], [31,4,1,1], [28,12,1,1], [32,12,1,1],
      [37,11,1,1], [39,15,2,1], [43,13,1,1], [43,19,1,1],
      [48,12,1,1], [51,5,1,1], [55,7,1,1], [50,9,1,1],
    ],
  },
  regions: [
    { bounds: [0,0,10,21], motif: 'glade', palette: { ground: '#466752', path: '#97765a', shade: '#243c34', moss: '#609155', light: '#aeca72', accent: '#ffe2a0' } },
    { bounds: [10,0,13,21], motif: 'trail', palette: { ground: '#375952', path: '#826952', shade: '#223936', moss: '#4f845c', light: '#8bb381', accent: '#ffcb81' } },
    { bounds: [23,0,12,21], motif: 'hollow', palette: { ground: '#314b49', path: '#725c50', shade: '#202e34', moss: '#50746b', light: '#82a798', accent: '#caafd8' } },
    { bounds: [35,0,11,21], motif: 'silk', palette: { ground: '#303b4d', path: '#675761', shade: '#211e35', moss: '#485772', light: '#8290b4', accent: '#eab5d0' } },
    { bounds: [46,0,12,21], motif: 'runes', palette: { ground: '#243e44', path: '#546169', shade: '#162931', moss: '#3a6668', light: '#70b4a1', accent: '#9cf0d3' } },
  ],
  paths: routes.map(route => route.map(([x, y]) => point(x, y))),
  landmarks: [
    { kind: 'crystals', position: point(29.5, 14.5), color: 0xcaa7f5 },
    { kind: 'web', position: point(42.4, 17.4), color: 0xd3c0e0 },
    { kind: 'web', position: point(38.1, 13.15), color: 0x9d8dbb },
    { kind: 'runes', position: point(54.5, 4.5), color: 0x86dfcb },
    { kind: 'crystals', position: point(53.8, 3.2), color: 0xa2f0e2 },
    { kind: 'crystals', position: point(55.8, 5.7), color: 0x75dfad },
  ],
  zones: FOREST_ENCOUNTERS.map((encounter, index): MapZone => ({
    id: ids[index]!, name: names[index]!, hint: hints[index]!, required: required[index]!,
    checkpoint: point(...stops[index]!), xp: encounter.xp, life: encounter.life * [1.32, 1.60, 1.72, 1.80, 1.88][index]!, damage: encounter.damage,
  })),
  encounters: FOREST_ENCOUNTERS.flatMap(({ waves }, index) => waves.map(({ enemies, boss }, pack): MapEncounter => ({
    id: packId(index, pack), zone: ids[index]!,
    position: point(positions[index]![pack]![0], positions[index]![pack]![1]),
    enemies: enemies.map(id => forestArchetype[id]), legacyEnemies: enemies,
    boss: boss && bosses[boss], requires: boss ? required[index]!.filter(id => id !== packId(index, pack)) : undefined,
  }))),
  chests: [
    { id: 'helechos', zone: 'senderos', position: point(10.55,9.5), name: 'Cofre entre los helechos', xp: 75 },
    { id: 'luciérnagas', zone: 'emboscada', position: point(29.5,14.9), name: 'Cofre de las luciérnagas', xp: 90 },
    { id: 'telarañas', zone: 'nido', position: point(35.55,19.5), name: 'Cofre cubierto de seda', xp: 110 },
    { id: 'piedraluna', zone: 'santuario', position: point(45.65,10.5), name: 'Cofre de piedra lunar', xp: 125 },
  ],
  victoryXp: FOREST.victoryXp,
}
