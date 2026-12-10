import { FOREST_DIFFICULTIES, FOREST_DIFFICULTY_IDS, type ForestDifficulty } from '../forest-campaign.ts'
import type { DungeonMap, MapBoss, MapEncounter, MapPalette, Point, TileRect } from '../maps/types.ts'
import type { EnemyId } from '../combat.ts'
import { PREHISTORIC_BOSSES, type PrehistoricBossId } from './bestiary.ts'

export const PREHISTORIC_PHASES = [
  { id: 'prehistoria-fase-1', name: 'Valle de los Helechos Gigantes', recommended: 33, lootMin: 33, lootMax: 34 },
  { id: 'prehistoria-fase-2', name: 'Pantano del Ámbar Vivo', recommended: 34, lootMin: 34, lootMax: 35 },
  { id: 'prehistoria-fase-3', name: 'Cañón del Meteoro Caído', recommended: 35, lootMin: 35, lootMax: 37 },
  { id: 'prehistoria-fase-4', name: 'Río Magmático de la Caldera', recommended: 37, lootMin: 37, lootMax: 38 },
  { id: 'prehistoria-fase-5', name: 'Trono del Rey de la Prehistoria', recommended: 39, lootMin: 39, lootMax: 40 },
] as const

export const PREHISTORIC_STARS = [
  { id: 'prehistoria-habilidad', name: 'Estampida intacta', mapId: 'prehistoria-fase-1-heroic', minimum: 1,
    description: 'Completa el Valle en Heroico evitando las tres estampidas obligatorias, sin impactos de la manada ni caídas.' },
  { id: 'prehistoria-cooperacion', name: 'Defender los tres nidos', mapId: 'prehistoria-fase-2-heroic', minimum: 2,
    description: 'Defiende los tres nidos durante dos oleadas cada uno y completa el Pantano en Heroico sin perder nidos ni sufrir caídas.' },
  { id: 'prehistoria-dominio', name: 'Tríada ancestral', mapId: 'prehistoria-reto-dominio', minimum: 1,
    description: 'Derrota en orden al Dimetrodón alfa, Tricerátops élite y Anquilosaurio ígneo sin caídas.' },
] as const
export type PrehistoricStar = typeof PREHISTORIC_STARS[number]['id']
export const isPrehistoricStar = (value: unknown): value is PrehistoricStar => PREHISTORIC_STARS.some(star => star.id === value)
export const TRIAD_ENCOUNTERS = ['trial-dimetrodon', 'trial-triceratops-elite', 'trial-ankylo'] as const
export const prehistoricMapId = (id: string, tier: ForestDifficulty) => tier === 'adventurer' ? id : id + '-' + tier
export function prehistoricIdentity(id: string) {
  for (const phase of PREHISTORIC_PHASES) for (const difficulty of FOREST_DIFFICULTY_IDS) {
    if (prehistoricMapId(phase.id, difficulty) === id) return { phase: phase.id, difficulty }
  }
}
export function prehistoricUnlocked(id: string, known: readonly string[] = [], candyComplete = false) {
  const identity = prehistoricIdentity(id)
  if (!identity || !candyComplete) return false
  const won = new Set(known)
  const previous = FOREST_DIFFICULTY_IDS[FOREST_DIFFICULTY_IDS.indexOf(identity.difficulty) - 1]
  return (!previous || PREHISTORIC_PHASES.every(p => won.has(prehistoricMapId(p.id, previous)))) &&
    PREHISTORIC_PHASES.slice(0, PREHISTORIC_PHASES.findIndex(p => p.id === identity.phase))
      .every(p => won.has(prehistoricMapId(p.id, identity.difficulty)))
}

const tileSize = 128
const at = (col: number, row: number): Point => ({ x: (col + .5) * tileSize, y: (row + .5) * tileSize })
type Stage = {
  bounds: readonly [TileRect, TileRect, TileRect]; links: readonly [TileRect, TileRect]
  checkpoints: readonly Point[]; anchors: readonly Point[]; obstacles: readonly TileRect[]
  landmarks: readonly string[]; biome: string; palette: MapPalette
  names: readonly string[]; hint: string
}
const palette = (ground: string, path: string, shade: string, moss: string, light: string, accent: string): MapPalette =>
  ({ ground, path, shade, moss, light, accent })
const stages: readonly Stage[] = [
  { bounds: [[1,4,7,9],[9,1,7,11],[17,5,8,9]], links: [[7,6,3,2],[15,8,3,2]], 
    checkpoints: [at(2,7), at(9,7), at(17,9)], anchors: [at(5,7),at(12,5),at(21,8)], obstacles: [[4,10,2,1],[12,2,2,1],[20,11,2,1]],
    landmarks: ['bone-arch','camp-gate','saurian-pond'], biome: 'fern-valley',
    palette: palette('#4a5531','#7b512b','#252617','#394a23','#a67f3d','#d5aa62'),
    names: ['Campamento fósil','Sendero de las raíces','Charca del saurio'], hint: 'Las huellas y el polvo avisan: sal de la trayectoria de la manada.' },
  { bounds: [[1,2,7,9],[9,4,7,10],[17,2,8,10]], links: [[7,6,3,2],[15,8,3,2]],
    checkpoints: [at(2,6), at(9,7), at(17,8)], anchors: [at(5,6),at(12,8),at(21,6)], obstacles: [[3,3,3,1],[12,11,2,2],[22,9,2,1]],
    landmarks: ['three-nests','ancestral-amber','root-bridge'], biome: 'amber-swamp',
    palette: palette('#404832','#6c6236','#202d22','#404f31','#a47a39','#e1b054'),
    names: ['Isla de los juncos','Pasarela de raíces','Nidos de ámbar'], hint: 'La resina ralentiza; esquiva el lodo cuando empiece a burbujear.' },
  { bounds: [[1,5,7,8],[9,3,7,9],[17,1,8,12]], links: [[7,7,3,2],[15,5,3,2]],
    checkpoints: [at(2,8), at(9,8), at(17,6)], anchors: [at(5,8),at(12,6),at(21,5)], obstacles: [[4,10,2,1],[12,9,2,1],[21,9,2,2]],
    landmarks: ['great-crater','ruined-watchtower','fossil-gate'], biome: 'meteor-canyon',
    palette: palette('#493936','#78604a','#2e2222','#563e30','#b98951','#ffbd6d'),
    names: ['Cornisa fósil','Torreón de vigía','Plaza del impacto'], hint: 'Aléjate del círculo antes del impacto y deja espacio para la explosión.' },
  { bounds: [[1,2,7,10],[9,3,7,10],[17,4,8,10]], links: [[7,6,3,2],[15,6,3,2]],
    checkpoints: [at(2,7), at(9,7), at(17,7)], anchors: [at(5,7),at(12,8),at(21,8)], obstacles: [[4,3,2,1],[11,11,2,1],[20,11,2,1]],
    landmarks: ['smoke-tower','forge-bridge','magma-altar'], biome: 'magma-river',
    palette: palette('#43332f','#65574b','#241d21','#51352e','#aa6341','#fa894a'),
    names: ['Torre del humo','Puente basáltico','Forja antigua'], hint: 'El puente de basalto es seguro. Evita la lava y los géiseres entre cruces.' },
  { bounds: [[1,4,7,8],[9,2,7,11],[17,1,10,13]], links: [[7,7,3,2],[15,7,3,2]],
    checkpoints: [at(2,8), at(9,8), at(17,8)], anchors: [at(5,8),at(12,6),at(22,7)], obstacles: [[4,5,2,1],[12,9,2,1],[20,3,1,1],[23,11,1,1]],
    landmarks: ['lava-amphitheater','fossil-throne','bone-portal'], biome: 'fossil-throne',
    palette: palette('#503b36','#806b52','#211a1b','#583e36','#9f6b49','#ff9965'),
    names: ['Antesala ritual','Anfiteatro de lava','Arena de la corona sauria'], hint: 'Lee las señales del Rey y no te quedes entre un ataque y una grieta.' },
]
const enemySets: readonly (readonly (readonly EnemyId[])[])[] = [
  [['basic','swift'],['basic','shooter','swift'],['charger','basic','shooter']],
  [['basic','healer','shooter'],['caller','swift','charger'],['basic','shooter']],
  [['shooter','swift','healer'],['basic','caller','shooter'],['basic','swift']],
  [['charger','basic','shooter'],['shooter','healer','caller'],['charger','basic']],
  [['swift','charger','shooter'],['healer','caller','charger'],['shooter','swift']],
]
const bosses: readonly (PrehistoricBossId | 'triceratops-elite' | undefined)[] =
  [undefined,'dimetrodon-alfa','triceratops-elite','anquilosaurio-igneo','rey-de-la-prehistoria']
const makeBoss = (id: NonNullable<typeof bosses[number]>): MapBoss => {
  if (id === 'triceratops-elite') return { name: 'Tricerátops élite', appearance: id, strategy: id, archetype: 'charger', life: 5300, soloRecovery: 1.4 }
  return { ...PREHISTORIC_BOSSES[id], appearance: id, strategy: id, archetype: 'tank' }
}
const zoneIds = ['entrada','travesia','recinto'] as const
const zone = (n: number) => zoneIds[n]!
const herd = (n: number, x: number, y: number, reverse = false) => ({
  id: 'herd-' + (n + 1), kind: 'gallimimus-herd' as const, zone: zone(n),
  from: at(x, y), to: at(x + 4, y + (reverse ? -2 : 1)), count: 15, offsetMs: 650,
})
const hazardsByStage: readonly NonNullable<DungeonMap['prehistoricHazards']>[] = [
  [herd(0,2,8),herd(1,10,6,true),herd(2,18,8)],
  [{ id:'amber', zone:zone(0), kind:'amber-resin-pool', position:at(5,8), radius:100 },
   { id:'mud', zone:zone(1),kind:'mud-burst',position:at(13,7),radius:90,periodMs:7200,offsetMs:1200 },
   { id:'amber-nests',zone:zone(2),kind:'amber-resin-pool',position:at(22,7),radius:94 }],
  [{ id:'falling-rocks',zone:zone(0),kind:'falling-rocks',position:at(5,7),radius:78,periodMs:7000 },
   { id:'meteor-middle',zone:zone(1),kind:'meteor-shower',position:at(12,5),radius:100,periodMs:7200 },
   { id:'meteor-elite-a',zone:zone(2),kind:'meteor-shower',position:at(20,4),radius:105,periodMs:8200 },
   { id:'meteor-elite-b',zone:zone(2),kind:'meteor-shower',position:at(23,6),radius:95,periodMs:8200,offsetMs:4600 }],
  [{ id:'geyser-entry',zone:zone(0),kind:'magma-geyser',position:at(5,6),radius:86,periodMs:6700 },
   { id:'river',zone:zone(1),kind:'lava-river',area:{x:11*tileSize,y:3*tileSize,width:tileSize,height:10*tileSize},safe:[{x:11*tileSize,y:6*tileSize,width:tileSize,height:2*tileSize}] },
   { id:'lava-bank',zone:zone(1),kind:'lava-splash-edge',position:at(12,9),radius:72,periodMs:6900 },
   { id:'geyser-altar',zone:zone(2),kind:'magma-geyser',position:at(22,7),radius:94,periodMs:8400 }],
  [{ id:'cracks',zone:zone(0),kind:'lava-cracks',position:at(5,7),radius:90,periodMs:6700 },
   { id:'meteor-amphitheater',zone:zone(1),kind:'meteor-shower',position:at(12,5),radius:110,periodMs:8300 },
   { id:'cracks-throne',zone:zone(2),kind:'lava-cracks',position:at(23,8),radius:110,periodMs:9200 },
   { ...herd(2,19,9,true),kind:'gallimimus-herd-scripted',offsetMs:3800 }],
]
// Only these zone clears and victories count toward the 32 → 40 reference.
// Award increasingly more as later threats grow, with level 37/39 reached
// during the approach to the Caldera/Throne bosses rather than on entry.
const adventurerXp = [
  { zones: [4300, 4700, 4800], victory: 3800 },
  { zones: [4900, 5300, 5700], victory: 4300 },
  { zones: [5500, 6100, 5900], victory: 4800 },
  { zones: [6000, 6200, 7400], victory: 5300 },
  { zones: [6500, 6700, 8100], victory: 5900 },
] as const
const bases = PREHISTORIC_PHASES.map((phase, i): DungeonMap => {
  const stage = stages[i]!
  const xp = adventurerXp[i]!
  const [rooms, connectors] = [stage.bounds, stage.links]
  const ids = zoneIds.map(z => z + '-encuentro')
  const boss = bosses[i]
  const encounters: MapEncounter[] = zoneIds.map((z,j) => ({
    id: ids[j]!, zone:z, position:stage.anchors[j]!, enemies:enemySets[i]![j]!,
    ...(j === 2 && boss ? {boss:makeBoss(boss)} : {}),
  }))
  const landmarks = stage.landmarks.map((key,j) => {
    const [x,y,w] = rooms[j]!
    const display = key === 'forge-bridge' ? at(11,7) : key === 'bone-portal' ? at(25,6) : at(x+w-2,y+2)
    return { position:display,kind:'crystals' as const,color:0xcc9b5b,assetId:stage.biome+'/landmark/'+key }
  })
  return {
    ...phase,bestiary:'prehistoric',wildlife:false,
    geometry:{columns:28,rows:16,tileSize,walkable:[...rooms,...connectors],obstacles:stage.obstacles,
      gates:connectors.map(([x,y,,h],j)=>({after:zone(j),tiles:[x+1,y,1,h]}))},
    regions:[{bounds:[0,0,28,16],palette:stage.palette}],
    paths:[[stage.checkpoints[0]!,stage.anchors[0]!,at(8,connectors[0][1]),stage.checkpoints[1]!,
      stage.anchors[1]!,at(16,connectors[1][1]),stage.checkpoints[2]!,stage.anchors[2]!]],
    landmarks,encounters,
    zones:zoneIds.map((id,j)=>({id,name:stage.names[j]!,hint:stage.hint,checkpoint:stage.checkpoints[j]!,required:[ids[j]!],
      life:10+.5*i+.16*j,damage:1.28+.07*i+.03*j,xp:xp.zones[j]!})),
    chests:[{id:'prehistoria-cache-a',zone:zone(0),position:at(6,rooms[0][1]+3),name:'Alijo fósil',xp:900},
      {id:'prehistoria-cache-b',zone:zone(1),position:at(14,rooms[1][1]+5),name:'Cofre de ámbar',xp:1100}],
    victoryXp:xp.victory, prehistoricHazards:hazardsByStage[i]!,
  }
})
export const PREHISTORIC_VARIANTS: readonly DungeonMap[] = bases.flatMap(map => FOREST_DIFFICULTY_IDS.map(tier => {
  if (tier === 'adventurer') return map
  const f = FOREST_DIFFICULTIES[tier]
  return { ...map,id:prehistoricMapId(map.id,tier),name:map.name+' · '+f.name,
    victoryXp:Math.round(map.victoryXp*f.xp),
    zones:map.zones.map(z=>({...z,life:z.life*f.life,damage:z.damage*f.damage,xp:Math.round(z.xp*f.xp)})),
    chests:map.chests.map(c=>({...c,xp:Math.round(c.xp*f.xp)})) }
}))
const throne = PREHISTORIC_VARIANTS.find(map=>map.id==='prehistoria-fase-5-heroic')!
export const PREHISTORIC_TRIAD: DungeonMap = {
  ...throne,id:'prehistoria-reto-dominio',name:'Tríada ancestral',victoryXp:0,chests:[],prehistoricHazards:[],
  zones:[{ ...throne.zones[2]!,checkpoint:at(18,7),required:TRIAD_ENCOUNTERS,xp:0 }],
  geometry:{...throne.geometry,walkable:[stages[4]!.bounds[2]],gates:[],
    obstacles:stages[4]!.obstacles.filter(([x])=>x>=17)},
  paths:[[at(18,7),at(22,7)]],
  encounters:TRIAD_ENCOUNTERS.map((id,i)=>({
    id,zone:zone(2),position:at(22,7),enemies:[],boss:makeBoss((['dimetrodon-alfa','triceratops-elite','anquilosaurio-igneo'] as const)[i]!),
    requires:TRIAD_ENCOUNTERS.slice(0,i),
  })),
}
export function withPrehistoricNests(map:DungeonMap): DungeonMap {
  const anchors=[at(4,6),at(11,8),at(20,6)]
  const waves=anchors.flatMap((position,i)=>[1,2].map(n=>({
    id:`nest-${i+1}-wave-${n}`,zone:zone(i),
    position:{x:position.x+102,y:position.y+(n===1?-55:55)},enemies:(n===1?['basic','swift']:['basic','charger','shooter']) as EnemyId[],
    requires:n===2?[`nest-${i+1}-wave-1`]:[],
  })))
  return {...map, prehistoricNests:anchors, encounters:[...waves,...map.encounters.map((pack,i)=>({...pack,requires:[
    ...pack.requires??[],`nest-${i+1}-wave-2`,
  ]}))],zones:map.zones.map((entry,i)=>({...entry,required:[...waves.filter(w=>w.zone===zone(i)).map(w=>w.id),...entry.required]}))}
}
