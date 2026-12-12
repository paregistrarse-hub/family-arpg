import { Navigation } from './navigation.ts'
import { PlanetBoss } from './planet-boss.ts'
import { PilotLasers } from './planet-pilot-lasers.ts'
import { planetGate } from '../graphics/planet-pilot.ts'
import { PREHISTORIC_BOSS_RADIUS, prehistoricProfile, isPrehistoricBoss, type PrehistoricBossId } from '../content/prehistoric/bestiary.ts'
import { prehistoricImage, prehistoricLoop } from '../graphics/prehistoric-actors.ts'
import { PrehistoricBoss } from './prehistoric-boss.ts'
import { PrehistoricHazards } from './prehistoric-hazards.ts'
import { prehistoricGate } from './prehistoric-gate.ts'
import { PrehistoricNests } from './prehistoric-nests.ts'
import { isHerd, placementOrigin } from '../domain/prehistoric-hazards.ts'
import { TRIAD_ENCOUNTERS } from '../content/prehistoric/catalog.ts'
import { prehistoricSound } from '../audio/game-audio.ts'
import { candyBurst } from '../graphics/candy-vfx.ts'
import { candyBossRadius, candyProfile, isCandyBoss } from '../content/candy/bestiary.ts'
import { candyImage, candyGate } from '../graphics/candy-art.ts'
import { CandyBoss } from './candy-boss.ts'
import { CandyHazards } from './candy-hazards.ts'
import { DESERT } from '../content/desert/catalog.ts'
import { DESERT_BOSS_RADIUS, desertEnemyProfile, isDesertBoss } from '../content/desert/bestiary.ts'
import { desertImage } from '../graphics/campaign-art.ts'
import { DesertBoss } from './desert-boss.ts'
import { desertGate } from './desert-props.ts'
import { DIFFICULTIES, campaignIdentity } from '../content/worlds.ts'
import { audioMapping } from '../content/water/assets.ts'
import { waterEnemyProfile } from '../content/water/bestiary.ts'
import { WaterBoss, type BossBehavior } from './water-boss.ts'
import { WaterHazards } from './water-hazards.ts'
import { openWaterChest, waterChest, waterGate, waterShrine } from './water-props.ts'
import { sound } from '../audio/game-audio.ts'
import { dungeonResidents } from '../domain/residents.ts'
import Phaser from 'phaser'
import { COMBAT, ENEMIES } from '../content/combat.ts'
import { forestProfile } from '../content/forest-enemies.ts'
import type { BossAppearance, DungeonMap, MapEncounter, MapZone, Point } from '../content/maps/types.ts'
import { adventureScale, distance, traceFraction } from '../domain/combat.ts'
import {
  DUNGEON, activeGates, dungeonWalls, dungeonXp, encounterSpawn, packArchetypes, tileIndex, unlockedZone, visibleTiles,
  zoneCleared, type DungeonSave,
} from '../domain/dungeon.ts'
import { dungeonCollision, sharedView } from '../domain/map-geometry.ts'
import type { Command } from '../input/controls.ts'
import type { EnemyEffects, EnemyResources } from '../graphics/enemy-art.ts'
import { HEIGHT, WIDTH, PLAYER_RADIUS, canOccupy, clearPath, type CollisionMap } from './arena.ts'
import { gateArt, DungeonTerrain } from './dungeon-art.ts'
import { checkpointArt, chestArt, openChestArt, type ForestProp } from './forest-props.ts'
import { Enemy } from './enemy.ts'
import { Guardian } from './guardian.ts'
import type { Player } from './player.ts'
import { floatText } from './skills.ts'
import { DungeonLoot, type LootAccess } from './dungeon-loot.ts'
import { Wildlife } from './wildlife.ts'

interface EncounterDefinition {
  pack: MapEncounter
  zone: MapZone
  zoneIndex: number
  optional: boolean
}

interface ActivePack extends EncounterDefinition {
  enemies: Enemy[]
  behavior?: BossBehavior
}

export function upcomingBosses(map: DungeonMap, objective: number, cleared: readonly string[]): Exclude<BossAppearance, import('../content/candy/rules.ts').CandyBossId | PrehistoricBossId | 'triceratops-elite' | 'planet-boss'>[] {
  return map.encounters.flatMap(({ id, boss, zone }) =>
    boss && !isCandyBoss(boss.appearance) && !isPrehistoricBoss(boss.appearance) && boss.appearance !== 'triceratops-elite' && boss.appearance !== 'planet-boss' && !cleared.includes(id) && map.zones.findIndex(candidate => candidate.id === zone) <= objective + 1 ? [boss.appearance] : [])
}

export interface DungeonView {
  map: DungeonMap
  zone: number
  completed: number
  cleared: number
  required: number
  xp: number
  elapsed: number
  seen: ReadonlySet<number>
  chests: readonly string[]
  players: readonly Point[]
  rescues?: readonly ({ helper: number; inRange: boolean } | undefined)[]
  goal?: Point
  prompt?: string
  lootPrompt?: string
  pendingLoot?: boolean
  boss?: { name: string; life: number; maximum: number; phase?: number; tell?: string }
  result?: DungeonSave
}

export class Dungeon {
  readonly state: DungeonSave
  readonly collision: CollisionMap
  readonly walls: Phaser.Physics.Arcade.StaticGroup
  private readonly terrain: DungeonTerrain
  private readonly gates: ReturnType<typeof activeGates>
  private gateViews = new Map<number, { body: Phaser.GameObjects.Rectangle; art: Phaser.GameObjects.GameObject }>()
  private readonly shrines: ForestProp[]
  private chestViews = new Map<string, ForestProp>()
  private definitions: EncounterDefinition[]
  private active: ActivePack[] = []
  private residents = new Map<string, ActivePack>()
  private homes: ReturnType<typeof dungeonResidents>
  private nextPresence = 0
  private fallen: Enemy[] = []
  private scales = new WeakMap<Enemy, number>()
  private readonly discovered: Set<number>
  private nextPack = 0
  private lastReveal = ''
  private notice?: { message: string; until: number }
  private hint?: string
  private readonly rescueMarkers = new Map<number, Phaser.GameObjects.Text>()
  private readonly chestNearby = new Set<number>()
  private objective = 0
  private entranceMarker: Phaser.GameObjects.Graphics
  private readonly patrolArrow: Phaser.GameObjects.Graphics
  private readonly reducePatrolMotion = matchMedia('(prefers-reduced-motion: reduce)')
  private patrolNavigation?: Navigation
  private nextPatrolGuide = 0
  private patrolWaypoint?: Point
  private readonly loot?: DungeonLoot
  private readonly pilotLasers?: PilotLasers
  readonly water?: WaterHazards
  private readonly candyHazards?: CandyHazards
  readonly prehistoricHazards?: PrehistoricHazards
  private readonly prehistoricNests?: PrehistoricNests
  private prehistoryPortal?: Phaser.GameObjects.Image
  private prehistoryPortalLoop?: ReturnType<typeof prehistoricLoop>
  private prehistoryPortalAt?: Point
  private prehistoryPortalOpened?: number
  prehistoricBossDefeatedThisTick = false
  private readonly wildlife: Wildlife
  readonly dropPositions = new Map<string, Point>()

  constructor(private scene: Phaser.Scene, readonly map: DungeonMap, save: DungeonSave,
    private resources?: EnemyResources, private effects?: EnemyEffects, access?: LootAccess, readonly inhabited = true) {
    this.state = structuredClone(save)
    this.homes = inhabited ? dungeonResidents(map, save.players.length) : new Map()
    this.discovered = new Set(save.seen)
    this.gates = activeGates(map, this.state)
    this.objective = unlockedZone(map, this.state)
    this.collision = dungeonCollision(map.geometry, [...dungeonWalls(map), ...this.gates.values()])
    if (access) this.loot = new DungeonLoot(scene, this.collision, save.run, access)
    this.walls = scene.physics.add.staticGroup()
    this.wildlife = new Wildlife(scene, map, this.state, this.collision, this.walls, resources)
    if (map.bestiary === 'water' || map.bestiary === 'desert') this.water = new WaterHazards(scene, map, this.collision, () => {
      if (map.bestiary === 'desert') this.state.trapHits = (this.state.trapHits ?? 0) + 1
    })
    if (map.bestiary === 'candy') this.candyHazards = new CandyHazards(scene,map,this.collision,()=>{
      this.state.trapHits=(this.state.trapHits??0)+1
    })
    if (map.bestiary === 'prehistoric') {
      this.prehistoricHazards = new PrehistoricHazards(scene,map,this.collision,()=>{})
      if (map.prehistoricNests) this.prehistoricNests = new PrehistoricNests(scene,map.prehistoricNests,this.state.players.length)
      const exit = map.landmarks.find(mark=>mark.assetId?.endsWith('/bone-portal'))
      if (map.id !== 'prehistoria-reto-dominio' && exit) {
        this.prehistoryPortalAt = exit.position
        this.prehistoryPortal = prehistoricImage(scene,'environment/portal','prehistoria-portal/inactive',exit.position,158)?.setOrigin(.5,.9).setDepth(-.4)
      } else {
        const {x,y}=map.zones[0]!.checkpoint
        this.prehistoryPortalLoop = prehistoricLoop(scene,'prehistoria-portal-active',{x:x-108,y:y+14},128)
        this.prehistoryPortalLoop?.image.setOrigin(.5,.9).setDepth(-.4)
      }
    }
    this.definitions = map.encounters.map(pack => {
      const zoneIndex = map.zones.findIndex(zone => zone.id === pack.zone)
      const zone = map.zones[zoneIndex]!
      return { pack, zone, zoneIndex, optional: !zone.required.includes(pack.id) }
    })
    if(map.planetGenerators)this.prehistoricNests=new PrehistoricNests(scene,map.planetGenerators,this.state.players.length,true)
    this.terrain = new DungeonTerrain(scene, map)
    if(map.planetBiome) this.pilotLasers=new PilotLasers(scene,map.id,this.collision,()=>{this.state.trapHits=(this.state.trapHits??0)+1},id=>{
      const safe=this.state.safeCircuits??=[];if(!safe.includes(id))safe.push(id)
    })
    this.shrines = map.zones.map((zone, index) => map.bestiary === 'candy'
      ? candyImage(scene,zone.checkpoint,'interactives',index <= save.checkpoint?'checkpoint-active':'checkpoint-inactive',84)?.setDepth(-.5) ??
        checkpointArt(scene,zone.checkpoint,index <= save.checkpoint)
      : map.bestiary === 'desert'
      ? desertImage(scene, zone.checkpoint, 'shrine-' + (index < save.checkpoint ? 'cleared' : index === save.checkpoint ? 'active' : 'inactive'), 102)
        ?.setOrigin(.5, .76).setDepth(-.5) ?? checkpointArt(scene, zone.checkpoint, index === save.checkpoint)
      : this.water
      ? waterShrine(scene, zone.checkpoint, index < save.checkpoint ? 'cleared' : index === save.checkpoint ? 'active' : 'inactive') ??
        checkpointArt(scene, zone.checkpoint, index <= save.checkpoint)
      : checkpointArt(scene, zone.checkpoint, index <= save.checkpoint))
    for (const rect of dungeonWalls(map)) {
      this.walls.add(scene.add.rectangle(rect.x, rect.y, rect.width, rect.height).setVisible(false))
    }
    for (const [index, gate] of this.gates) {
      const body = scene.add.rectangle(gate.x, gate.y, gate.width, gate.height).setVisible(false)
      this.walls.add(body)
      this.gateViews.set(index, { body, art: map.planetBiome ? planetGate(scene, gate, map.geometry.tileSize) : map.bestiary === 'candy' ? candyGate(scene, gate) : map.bestiary === 'desert' ? desertGate(scene, gate) : map.bestiary === 'prehistoric' ? prehistoricGate(scene, gate) : this.water ? waterGate(scene, gate, true) : gateArt(scene, gate) })
    }
    for (const chest of map.chests) {
      const opened = save.chests.includes(chest.id)
      this.chestViews.set(chest.id, ((map.bestiary === 'candy' ? candyImage(scene,chest.position,'interactives',opened?'chest-open':'chest-closed',68) : map.bestiary === 'desert' ? desertImage(scene, chest.position, opened ? 'chest-open' : 'chest-closed', 59)?.setOrigin(.5, .65) : this.water && waterChest(scene, chest.position, opened)) ??
        chestArt(scene, chest.position, opened)).setVisible(opened))
    }
    if(map.bestiary==='candy'){
      const at=map.zones[0]!.checkpoint
      candyImage(scene,{x:at.x-100,y:at.y+5},'interactives','candy-portal-active',110)?.setDepth(-1)
      if(!save.elapsed)candyBurst(scene,'portal-activation',{x:at.x-100,y:at.y+5},108)
    }
    this.entranceMarker = scene.add.graphics().setDepth(1).setVisible(false)
    this.entranceMarker.fillStyle(0x1d2b30, 0.85).fillTriangle(-8, -56, 8, -56, 0, -46)
    this.entranceMarker.fillStyle(0xffdd9d, 0.95).fillTriangle(-5, -55, 5, -55, 0, -49)
    this.patrolArrow = scene.add.graphics().setDepth(5.3).setVisible(false).setName('patrol-guide')
    const arrow = [{x:13,y:0},{x:-1,y:-8},{x:-1,y:-4},{x:-10,y:-4},{x:-10,y:4},{x:-1,y:4},{x:-1,y:8}]
    this.patrolArrow.fillStyle(0xa6f3df).lineStyle(2,0x263346).fillPoints(arrow,true).strokePoints(arrow,true)
    for (const entry of save.active) {
      this.addPack(this.definitions.find(({ pack }) => pack.id === entry.id)!, entry.enemies, false, true)
    }
  }

  private accessible(entry: EncounterDefinition): boolean {
    return entry.zoneIndex <= this.objective && (this.prehistoricNests?.allows(entry.pack.id) ?? true) &&
      !(entry.pack.requires?.some(id => !this.state.cleared.includes(id)))
  }

  private get bossAdds(): Enemy[] {
    return this.active.flatMap(pack => (pack.behavior instanceof DesertBoss || pack.behavior instanceof PlanetBoss) ? pack.behavior.adds.filter(enemy => enemy.alive) : [])
  }
  get prehistoryNestTargets(): readonly Enemy[] { return this.prehistoricNests?.targets ?? [] }
  get activePrehistoricBoss(): string | undefined {
    return this.active.find(pack=>pack.behavior instanceof PrehistoricBoss && pack.enemies[0]?.alive)?.pack.boss?.appearance
  }
  disposePrehistory(): void {
    this.prehistoricHazards?.destroy()
    this.prehistoricNests?.destroy()
    for (const pack of this.active) if (pack.behavior instanceof PrehistoricBoss || pack.behavior instanceof PlanetBoss) pack.behavior.destroy()
  }
  updatePrehistoryPortal(time:number) {
    if (this.prehistoryPortalAt && this.won && this.prehistoryPortalOpened===undefined) {
      this.prehistoryPortalOpened = time
      this.prehistoryPortal?.destroy()
      this.prehistoryPortalLoop = prehistoricLoop(this.scene,'prehistoria-portal-active',this.prehistoryPortalAt,158)
      this.prehistoryPortalLoop?.image.setOrigin(.5,.9).setDepth(-.4)
      prehistoricSound('portal-open')
    }
    this.prehistoryPortalLoop?.setTime(time-(this.prehistoryPortalOpened??0))
  }
  get desertBossActive(): boolean {
    return this.active.some(pack => pack.behavior instanceof DesertBoss && pack.enemies[0]?.alive)
  }
  get enemies(): Enemy[] {
    return [...this.active, ...Array.from(this.residents.values()).filter(entry => this.accessible(entry))]
      .flatMap(({ pack, enemies }) => pack.boss && !enemies[0]?.canBeTargeted ? enemies.slice(1) : enemies)
      .concat(this.wildlife.enemies, this.bossAdds)
  }

  drawWaiting(time: number, delta: number, visible: (enemy: Enemy) => boolean): void {
    this.wildlife.draw(time, delta, visible)
    for (const resident of this.residents.values()) if (!this.accessible(resident)) {
      for (const enemy of resident.enemies) enemy.render(time, delta, visible(enemy))
    }
  }
  get combatCount(): number { return this.active.reduce((sum, pack) => sum + pack.enemies.filter(enemy => enemy.alive).length, 0) }
  get ordinaryEnemies(): Enemy[] {
    return this.active.flatMap(pack => pack.behavior ? pack.enemies.slice(1) : pack.enemies).concat(this.wildlife.enemies, this.bossAdds)
  }
  private pendingHerd(zone: MapZone) {
    if (!this.map.prehistoricTrial || this.map.id !== 'prehistoria-fase-1-heroic') return
    return this.map.prehistoricHazards?.find(placement => isHerd(placement) && placement.zone === zone.id &&
      !this.prehistoricHazards?.completedHerdIds.includes(placement.id))
  }

  private ready(zone: MapZone): boolean {
    return zoneCleared(zone, this.state) && !this.pendingHerd(zone)
  }

  get won(): boolean { return this.ready(this.map.zones.at(-1)!) }

  private scale(zone: MapZone) {
    return adventureScale(zone.life, zone.damage, this.state.players.length)
  }

  private addPack(definition: EncounterDefinition, states = encounterSpawn(definition.pack, this.state.players.length, this.collision), dormant = false, recovering = false): ActivePack {
    const { pack, zone } = definition
    const scale = this.scale(zone)
    const current = packArchetypes(pack, this.state.players.length)
    const legacy = states.some((state, index) => state.archetype !== current[index])
    const identity = campaignIdentity(this.map.id)
    const bossDifficulty = identity ? DIFFICULTIES[identity.difficulty].life : this.map.id === 'prehistoria-reto-dominio' ? DIFFICULTIES.heroic.life : 1
    const enemies = states.map((state, index) => {
      const boss = index === 0 ? pack.boss : undefined
      const bossScale = this.map.bestiary === 'water' || this.map.bestiary === 'desert' || (this.map.bestiary === 'candy' || this.map.bestiary === 'prehistoric') ? adventureScale(1, zone.damage, this.state.players.length).bossLife : scale.bossLife
      const lifeScale = boss?.appearance === 'triceratops-elite' ? scale.life :
        boss ? boss.life * bossScale * bossDifficulty / ENEMIES[boss.archetype].life : scale.life
      const tint = boss?.appearance === 'spider' ? 0xd887be : boss ? 0x88ba87 : undefined
      const profile = state.archetype && (this.map.bestiary === 'water' ? waterEnemyProfile(state.archetype, boss?.appearance) :
        this.map.bestiary === 'desert' ? desertEnemyProfile(state.archetype, boss?.appearance) :
        this.map.bestiary === 'prehistoric' ? prehistoricProfile(state.archetype,boss?.appearance) :
        this.map.bestiary === 'candy' ? candyProfile(state.archetype,boss?.appearance) :
        this.map.bestiary === 'forest' ? forestProfile(state.archetype,
          boss?.appearance === 'guardian' || boss?.appearance === 'spider' ? boss.appearance : undefined, legacy) : undefined) || undefined
      const anchored = boss?.appearance === 'kraken' || isDesertBoss(boss?.appearance) || isCandyBoss(boss?.appearance) || isPrehistoricBoss(boss?.appearance)
      const mobileRadius = isDesertBoss(boss?.appearance) ? DESERT_BOSS_RADIUS :
        isCandyBoss(boss?.appearance) ? candyBossRadius(boss.appearance) : boss?.appearance === 'kraken' ? 62 : isPrehistoricBoss(boss?.appearance) ? PREHISTORIC_BOSS_RADIUS : 0
      const restored = recovering && mobileRadius > 0 && canOccupy(state, mobileRadius, this.collision)
      const position = anchored && !restored ? { ...state, ...pack.position } : state
      const planet = pack.fixedPatrol?.[index]
      const enemy = new Enemy(this.scene, position, lifeScale * (planet?.life ?? 1), false, tint, boss?.appearance, this.collision, profile, this.resources, planet)
      if (dormant) enemy.body.enable = false
      this.scales.set(enemy, scale.damage * (planet?.damage ?? 1))
      return enemy
    })
    const entry = { ...definition, enemies }
    if (dormant) this.residents.set(pack.id, entry)
    else this.activate(entry)
    return entry
  }

  private activate(entry: ActivePack): void {
    // Ordinary residents can take projectile hits before waking. A preloaded
    // boss only enters combat when its body is enabled here.
    this.residents.delete(entry.pack.id)
    for (const enemy of entry.enemies) {
      if (!enemy.alive) continue
      enemy.body.enable = true
      enemy.collider = this.scene.physics.add.collider(enemy.sprite, this.walls)
    }
    const boss = entry.pack.boss
    const actor = entry.enemies[0]
    if (actor?.alive && boss) {
      const solo = this.state.players.length === 1
      const scale = this.scale(entry.zone).damage
      if (boss.strategy && Object.hasOwn(DESERT.patterns, boss.strategy)) {
        entry.behavior = new DesertBoss(this.scene, actor, boss.strategy as keyof typeof DESERT.patterns, scale,
          this.collision, solo ? boss.soloRecovery ?? 1.45 : 1, this.walls, this.resources)
      }
      if (isCandyBoss(boss.appearance)) entry.behavior = new CandyBoss(this.scene,actor,boss.appearance,scale,this.collision,
        ()=>{this.state.bossHits=(this.state.bossHits??0)+1},
        id=>{const seen=this.state.bossPatterns??=[]; if(!seen.includes(id))seen.push(id)},solo?boss.soloRecovery??1:1)
      if (isPrehistoricBoss(boss.appearance)) entry.behavior = new PrehistoricBoss(this.scene,actor,boss.appearance,
        scale,this.collision,()=>{},()=>{},solo?boss.soloRecovery??1:1)
      if (boss.appearance==='planet-boss')entry.behavior=new PlanetBoss(this.scene,actor,scale,this.collision,this.walls,
        solo?boss.soloRecovery??1:1,entry.pack.position,(id,hit)=>{
          if(hit)this.state.bossHits=(this.state.bossHits??0)+1
          else {const seen=this.state.bossPatterns??=[];if(!seen.includes(id))seen.push(id)}
        })
      if (boss.strategy === 'guardian') entry.behavior = new Guardian(this.scene, actor, scale, this.collision,
        solo ? boss.soloRecovery : undefined, this.effects)
      if (boss.appearance === 'kraken' || boss.appearance === 'crab-captain' || boss.appearance === 'shark') {
        entry.behavior = new WaterBoss(this.scene, actor, boss.appearance, scale, this.collision, solo ? boss.soloRecovery ?? 1.4 : 1)
      }
    }
    this.active.push(entry)
  }

  enemyDamage(enemy: Enemy): number {
    return this.scales.get(enemy) ?? this.wildlife.damageScale(enemy) ?? this.scale(this.map.zones[this.state.checkpoint]!).damage
  }

  reinforcementLife(): number {
    return this.scale(this.map.zones[this.state.checkpoint]!).life
  }

  reveal(players: readonly Player[]): void {
    const size = this.map.geometry.tileSize / 2
    const signature = `${this.collision.revision}:${players.filter(player => player.alive).map(player =>
      `${Math.floor(player.position.x / size)},${Math.floor(player.position.y / size)}`).join('/')}`
    if (signature === this.lastReveal) return
    this.lastReveal = signature
    for (const player of players) {
      if (!player.alive) continue
      for (const tile of visibleTiles(this.map.geometry, player.position, this.collision)) this.discovered.add(tile)
    }
  }

  private reachable(origin: Point, at: Point, range: number): boolean {
    return distance(origin, at) <= range && clearPath(origin, at, 0, this.collision)
  }

  beforeCombat(players: readonly Player[], commands: readonly (Command | undefined)[], time: number): boolean {
    const living = players.filter(player => player.alive)
    for (const pack of this.active) pack.enemies[0]?.blockPlayers(players)
    this.reveal(living)
    let changed = this.wildlife.update(living, this.objective, time)
    this.hint = undefined
    this.chestNearby.clear()

    this.prehistoricNests?.update(players,this.state.cleared,time)
    this.updatePrehistoryPortal(time)
    const nextCheckpoint = this.state.checkpoint + 1
    const checkpoint = this.map.zones[nextCheckpoint]
    if (checkpoint && nextCheckpoint <= this.objective &&
        living.some(player => this.reachable(player.position, checkpoint.checkpoint, DUNGEON.checkpointRange))) {
      this.state.checkpoint = nextCheckpoint
      if (this.map.bestiary === 'prehistoric') prehistoricSound('checkpoint',{priority:3,gain:.6})
      else sound(this.map.bestiary === 'candy' ? 'candy-checkpoint-dulces' : this.map.bestiary === 'desert' ? 'desert-checkpoint' : this.water ? audioMapping.checkpoint : 'checkpoint', { priority: 3, gain: .6 })
      const shrine = this.shrines[nextCheckpoint]
      if (this.map.bestiary==='candy' && shrine?.type==='Image') {
        (shrine as Phaser.GameObjects.Image).setFrame('checkpoint-active')
        candyBurst(this.scene,'checkpoint-activation',checkpoint.checkpoint,120)
      }
      else if (this.water && shrine?.type === 'Image') {
        const current = shrine as Phaser.GameObjects.Image
        const previous = this.shrines[nextCheckpoint - 1] as Phaser.GameObjects.Image
        current.setFrame('shrine-active')
        previous.setFrame('shrine-cleared')
      } else checkpointArt(this.scene, checkpoint.checkpoint, true, shrine)
      for (const [index, player] of players.entries()) {
        if (!player.alive) {
          player.revive(time)
          player.body.reset(checkpoint.checkpoint.x - index * 30, checkpoint.checkpoint.y + 26)
        }
        player.life = player.maxLife
        player.mana = player.maxMana
      }
      this.notice = { message: `Punto de control · ${checkpoint.name}`, until: time + 3800 }
      changed = true
    }

    for (const chest of this.map.chests) {
      if (this.state.chests.includes(chest.id)) continue
      this.chestViews.get(chest.id)?.setVisible(living.some(player => this.reachable(player.position, chest.position, 218)))
      for (const [index, player] of players.entries()) {
        if (!player.alive || !this.reachable(player.position, chest.position, DUNGEON.interactionRange)) continue
        this.chestNearby.add(index)
        this.hint = `${chest.name} · E o △ para abrir`
        const command = commands[index]
        if (!command?.interact || command.x || command.y || players.some(other => !other.alive &&
            this.reachable(player.position, other.position, COMBAT.reviveRange))) continue
        this.state.chests.push(chest.id)
        if (this.map.bestiary === 'prehistoric') prehistoricSound('chest-open',{priority:3,gain:.6})
        else sound(this.map.bestiary === 'candy' ? 'candy-cofre-confiteria' : this.map.bestiary === 'desert' ? 'desert-chest' : this.water ? audioMapping.chest : 'chest', { priority: 3, gain: .6 })
        const art = this.chestViews.get(chest.id)
        if (art?.type==='Image' && this.map.bestiary==='candy') {
          (art as Phaser.GameObjects.Image).setFrame('chest-open')
          candyBurst(this.scene,'chest-opening',chest.position,85)
        }
        else if (art?.type === 'Image' && this.map.bestiary === 'desert') (art as Phaser.GameObjects.Image).setFrame('chest-open')
        else if (art?.type === 'Image' && this.water) openWaterChest(this.scene, art as Phaser.GameObjects.Image)
        else if (art) openChestArt(this.scene, art)
        if(this.map.bestiary!=='candy')this.loot?.effects.play('chest-open', chest.position)
        this.notice = { message: `${chest.name}${chest.xp ? ' · +' + chest.xp + ' XP para cada jugador' : ''}`, until: time + 4200 }
        this.hint = undefined
        changed = true
        break
      }
    }
    this.loot?.update(players, commands, time, this.chestNearby)

    if (this.inhabited) {
      changed = this.populate(living, time) || changed
      for (const resident of this.residents.values()) {
        if (!this.accessible(resident)) continue
        if (!resident.enemies.some(enemy => enemy.alive && living.some(player =>
            this.reachable(player.position, enemy.position, DUNGEON.activationRange)))) continue
        this.activate(resident)
        changed = true
      }
    } else if (this.active.length < DUNGEON.activeLimit && time >= this.nextPack) {
      const encounter = this.nearestEncounter(living)
      if (encounter) {
        this.addPack(encounter)
        this.nextPack = time + DUNGEON.packDelay
        floatText(this.scene, encounter.pack.position, encounter.pack.boss?.name ?? '¡Patrulla!', '#ffd991')
        changed = true
      }
    }
    return changed
  }

  private populate(players: readonly Player[], time: number, snap = false): boolean {
    if (!this.inhabited || (!snap && time < this.nextPresence)) return false
    this.nextPresence = time + 180
    const camera = this.scene.cameras.main
    const radius = Math.max(WIDTH, WIDTH / camera.zoom) / 2 + 300
    const vertical = Math.max(HEIGHT, HEIGHT / camera.zoom) / 2 + 300
    const center = { x: camera.scrollX + WIDTH / 2, y: camera.scrollY + HEIGHT / 2 }
    let changed = false
    for (const entry of this.definitions) {
      const { pack } = entry
      if (entry.zoneIndex > this.objective + 1 || this.state.cleared.includes(pack.id) || this.residents.has(pack.id) ||
          this.active.some(active => active.pack.id === pack.id)) continue
      if (pack.boss && (!this.accessible(entry) || (isDesertBoss(pack.boss.appearance) || isCandyBoss(pack.boss.appearance) || isPrehistoricBoss(pack.boss.appearance)) && players.some(p => distance(p.position, pack.position) < 95) || !players.some(player =>
        this.reachable(player.position, pack.position, DUNGEON.activationRange)))) continue
      const mask = this.state.defeats?.[pack.id] ?? 0
      const homes = this.homes.get(pack.id)!
      const allDefeated = this.accessible(entry) && homes.every((at, index) => !at.life || (mask & (1 << index)) !== 0)
      if (!allDefeated && !homes.some((at, index) => at.life > 0 && !(mask & (1 << index)) && (
        Math.abs(at.x - center.x) <= radius && Math.abs(at.y - center.y) <= vertical ||
        players.some(player => distance(at, player.position) <= 740)))) continue
      this.addPack(entry, homes.map((at, index) => ({ ...at, life: mask & (1 << index) ? 0 : at.life })), !allDefeated)
      changed = true
    }
    return changed
  }

  private nearestEncounter(players: readonly Player[]): EncounterDefinition | undefined {
    const optionalActive = this.active.some(pack => pack.optional)
    let nearest: EncounterDefinition | undefined
    let best = Infinity
    for (const definition of this.definitions) {
      const { pack, optional } = definition
      if (!this.accessible(definition) || optional && optionalActive || this.state.cleared.includes(pack.id) ||
          this.active.some(active => active.pack.id === pack.id) ||
          pack.requires?.some(id => !this.state.cleared.includes(id))) continue
      let closest = Infinity
      let reachable = false
      for (const player of players) {
        const from = player.position
        const range = distance(from, pack.position)
        closest = Math.min(closest, range)
        if (!reachable && range <= DUNGEON.activationRange) reachable = clearPath(from, pack.position, 0, this.collision)
      }
      if (reachable && closest < best) {
        nearest = definition
        best = closest
      }
    }
    return nearest
  }

  afterCombat(players: readonly Player[], allies: readonly Enemy[], time: number, delta: number): boolean {
    this.prehistoricBossDefeatedThisTick = false
    this.pilotLasers?.update(players,this.enemies,this.map.zones[this.objective]!.id,time)
    this.candyHazards?.update(players,this.map.zones[this.objective]!.id,time)
    this.prehistoricHazards?.update(players,this.map.zones[this.objective]!.id,time,
      this.active.some(pack=>pack.behavior instanceof PrehistoricBoss && pack.behavior.warningActive))
    const wildlifeFallen = this.wildlife.collectDefeats()
    for (const enemy of wildlifeFallen) {
      enemy.releaseCollider()
      this.fallen.push(enemy)
    }
    let awakened = false
    for (const [id, pack] of this.residents) {
      if (!this.accessible(pack)) continue
      if (!pack.enemies.some((enemy, index) => !(this.state.defeats?.[id] && this.state.defeats[id]! & (1 << index)) &&
          enemy.life < enemy.maxLife)) continue
      this.activate(pack)
      awakened = true
    }
    const adds = this.bossAdds.length
    for (const pack of this.active) pack.behavior?.update(players, allies, time, delta)
    awakened ||= adds !== this.bossAdds.length
    let defeated = wildlifeFallen.length > 0
    for (const { pack, enemies } of this.active) {
      const current = this.state.defeats?.[pack.id] ?? 0
      const mask = enemies.reduce((bits, enemy, index) => {
        const bit = 1 << index
        if (enemy.alive || bits & bit) return bits
        if (this.loot) this.dropPositions.set(`enemy-${pack.id}-${index}`, { ...enemy.position })
        return bits | bit
      }, current)
      if (mask !== current) {
        const defeats = this.state.defeats ??= {}
        defeats[pack.id] = mask
        defeated = true
      }
    }
    const cleared = this.active.filter(pack => pack.enemies.every(enemy => !enemy.alive))
    if (!cleared.length) {
      // The final pack can be beaten before the mandatory warning ends.
      // Keep that corridor and its event active until the herd leaves.
      if (this.map.prehistoricTrial && this.map.id === 'prehistoria-fase-1-heroic') {
        return this.advanceObjective(time) || defeated || awakened
      }
      return defeated || awakened
    }
    for (const pack of cleared) {
      this.state.cleared.push(pack.pack.id)
      if (this.map.id === 'prehistoria-reto-dominio' && TRIAD_ENCOUNTERS.some(id=>id===pack.pack.id))
        (this.state.trialEncounterIds ??= []).push(pack.pack.id)
      if (isPrehistoricBoss(pack.pack.boss?.appearance)) this.prehistoricBossDefeatedThisTick = true
      for (const enemy of pack.enemies) {
        if (enemy.deathFinished(time)) enemy.destroy()
        else {
          enemy.releaseCollider()
          this.fallen.push(enemy)
        }
      }
      pack.behavior?.destroy()
    }
    this.prehistoricNests?.update(players,this.state.cleared,time)
    this.active = this.active.filter(pack => !cleared.includes(pack))
    this.advanceObjective(time)
    // Terminal combat is reset by the scene in the same tick; let it play that
    // encounter's stinger afterwards rather than cancelling it during decode.
    if (this.prehistoricBossDefeatedThisTick && !this.won) prehistoricSound('boss-defeat')
    return true
  }

  private advanceObjective(time: number): boolean {
    const previousObjective = this.objective
    const next = this.map.zones.findIndex(zone => !this.ready(zone))
    this.objective = next < 0 ? this.map.zones.length - 1 : next
    if (this.objective > previousObjective) {
      if (this.resources) {
        const loaded = upcomingBosses(this.map, previousObjective, this.state.cleared)
        for (const id of upcomingBosses(this.map, this.objective, this.state.cleared)) if (!loaded.includes(id)) this.resources.warm(id)
      }
      this.notice = { message: 'Paso abierto · sigue el sendero al próximo punto de control', until: time + 5200 }
      for (const [index, gate] of this.gateViews) {
        if (!this.ready(this.map.zones[index]!)) continue
        this.walls.remove(gate.body, true, true)
        gate.art.destroy()
        const bounds = this.gates.get(index)
        if(this.map.bestiary==='candy'&&bounds){
          const at={x:bounds.x,y:bounds.y}
          candyGate(this.scene,bounds,false)
          candyBurst(this.scene,'gate-opening',at,125)
          sound('candy-puerta-caramelo',{priority:3,gain:.5})
        }
        if (this.map.bestiary === 'water' && bounds) waterGate(this.scene, bounds, false)
        this.gateViews.delete(index)
        this.gates.delete(index)
      }
      this.collision.obstacles = [...dungeonWalls(this.map), ...this.gates.values()]
      this.collision.revision!++
    }
    return this.objective > previousObjective
  }

  clearBossBody(from: Point, to: Point): boolean {
    return this.active.every(pack => {
      const boss = pack.enemies[0]
      if (!pack.pack.boss || !boss?.alive || !boss.extraReach) return true
      const radius = boss.hitRadius + PLAYER_RADIUS
      if (distance(from, boss.position) <= radius) {
        const outward = (from.x - boss.position.x) * (to.x - from.x) + (from.y - boss.position.y) * (to.y - from.y)
        return outward >= 0 && distance(to, boss.position) > radius
      }
      return traceFraction(from, to, boss.position, radius) === undefined
    })
  }

  bossMotion(player: Player): void {
    if (this.water) for (const pack of this.active) pack.behavior?.motion?.(player)
  }

  victoryLoot(players: readonly Player[], commands: readonly (Command | undefined)[], time: number, claim = false): void {
    this.loot?.update(players, commands, time, undefined, true, claim)
  }

  drawFallen(time: number, delta: number, visible: (enemy: Enemy) => boolean): void {
    for (let index = this.fallen.length - 1; index >= 0; index--) {
      const enemy = this.fallen[index]!
      if (enemy.deathFinished(time)) {
        this.fallen.splice(index, 1)
        enemy.destroy()
      } else enemy.render(time, delta, visible(enemy))
    }
  }

  camera(players: readonly Player[], delta: number, snap = false): void {
    const living = players.filter(player => player.alive)
    const active = living.length ? living : players
    const nearFallen = players.filter(player => !player.alive &&
      active.some(other => distance(player.position, other.position) < 280))
    const { center, zoom } = sharedView([...active, ...nearFallen].map(player => player.position), WIDTH, HEIGHT)
    const camera = this.scene.cameras.main
    const blend = snap ? 1 : 1 - Math.exp(-delta / 135)
    camera.setZoom(Phaser.Math.Linear(camera.zoom, zoom, blend))
    camera.centerOn(Phaser.Math.Linear(camera.scrollX + WIDTH / 2, center.x, blend),
      Phaser.Math.Linear(camera.scrollY + HEIGHT / 2, center.y, blend))
    this.terrain.update(camera,(this.map.bestiary==='candy'||this.map.bestiary==='prehistoric')?players.map(p=>p.position):undefined)
    if (snap) {
      this.populate(active, -1, true)
      this.wildlife.update(active, this.objective, 0, true)
    }
  }

  /** Local direction only: preserve fog and never mark optional or locked encounters. */
  drawPatrolGuide(players: readonly Player[], searching: boolean): void {
    const origin = players[0]?.position
    const arrow = this.patrolArrow
    const blocked = !searching || !origin || this.objective > this.state.checkpoint || players.some(p => !p.alive) ||
      this.active.some(({pack,enemies}) => enemies.some(enemy => enemy.alive && (pack.boss ||
        players.some(player => distance(player.position,enemy.position) <= 410))))
    if (blocked || !origin) {
      if (arrow.visible) arrow.setVisible(false)
      this.patrolWaypoint = undefined
      this.nextPatrolGuide = 0
      return
    }
    const now = this.scene.time.now
    if (now >= this.nextPatrolGuide) {
      this.nextPatrolGuide = now + 180
      this.patrolWaypoint = undefined
      const targets: Point[] = []
      for (const entry of this.definitions) {
        const { pack } = entry
        if (entry.zoneIndex !== this.objective || entry.optional || pack.boss || !this.accessible(entry) || this.state.cleared.includes(pack.id)) continue
        const visiblePack = this.active.find(entry => entry.pack.id === pack.id) ?? this.residents.get(pack.id)
        const homes = this.homes.get(pack.id)
        if (visiblePack) targets.push(...visiblePack.enemies.filter(e => e.alive).map(e => e.position))
        else if (homes) targets.push(...homes.filter((_, i) => !((this.state.defeats?.[pack.id] ?? 0) & (1 << i))))
        else targets.push(pack.position)
      }
      targets.sort((a,b) => distance(a,origin)-distance(b,origin))
      for (const target of targets) {
        if (clearPath(origin,target,PLAYER_RADIUS,this.collision)) {
          this.patrolWaypoint = target
          break
        }
        this.patrolNavigation ??= new Navigation(this.collision,PLAYER_RADIUS)
        this.patrolNavigation.update([target])
        const waypoint = this.patrolNavigation.waypoint(origin)
        if (waypoint && clearPath(origin,waypoint,PLAYER_RADIUS,this.collision)) {
          this.patrolWaypoint = waypoint
          break
        }
      }
    }
    const waypoint = this.patrolWaypoint
    if (!waypoint || this.won || distance(waypoint,origin)<5) {
      if (arrow.visible) arrow.setVisible(false)
      return
    }
    const scale = 1 / this.scene.cameras.main.zoom
    arrow.setVisible(true).setPosition(origin.x,origin.y-58*scale).setScale(scale)
      .setRotation(Math.atan2(waypoint.y-origin.y,waypoint.x-origin.x))
      .setAlpha(this.reducePatrolMotion.matches ? .92 : .66 + .26*Math.cos(now*2*Math.PI/1550))
  }

  private goal(players: readonly Player[]): Point | undefined {
    if (this.won) return
    if (this.objective > this.state.checkpoint) return this.map.zones[this.state.checkpoint + 1]!.checkpoint
    const targets = this.definitions.filter(({ pack, zoneIndex, optional }) => zoneIndex === this.objective &&
      !optional && (this.prehistoricNests?.allows(pack.id) ?? true) && !this.state.cleared.includes(pack.id) && (!pack.requires || pack.requires.every(id => this.state.cleared.includes(id))))
      .map(({ pack }) => pack)
    const origin = players.find(player => player.alive)?.position ?? players[0]!.position
    const positions = targets.flatMap(pack => (this.active.find(entry => entry.pack === pack) ?? this.residents.get(pack.id))?.enemies
      .filter(enemy => enemy.alive).map(enemy => enemy.position) ?? this.homes.get(pack.id)?.filter((_, index) => !(this.state.defeats?.[pack.id] && this.state.defeats[pack.id]! & (1 << index))) ?? [pack.position])
    const pendingHerd = this.pendingHerd(this.map.zones[this.objective]!)
    return positions.sort((a, b) => distance(a, origin) - distance(b, origin))[0] ?? this.prehistoricNests?.objective ??
      (pendingHerd && placementOrigin(pendingHerd))
  }

  // The camera follows the survivors. Keep a second signal in the HUD for
  // anyone left off-screen, using the same reach and cover as the interaction.
  private rescueHints(players: readonly Player[], victory: boolean): DungeonView['rescues'] {
    if (players.every(player => player.alive)) {
      for (const marker of this.rescueMarkers.values()) if (marker.visible) marker.setVisible(false)
      return
    }
    const living = players.filter(player => player.alive)
    return players.map(fallen => {
      let marker = this.rescueMarkers.get(fallen.number)
      if (fallen.alive || !living.length || victory) {
        marker?.setVisible(false)
        return
      }
      const at = fallen.position
      const nearby = living.find(player => this.reachable(player.position, at, COMBAT.reviveRange))
      const helper = nearby ?? living.reduce((a, b) => distance(a.position, at) < distance(b.position, at) ? a : b)
      if (!marker) {
        marker = this.scene.add.text(0, 0, `✚  J${fallen.number}`, {
          fontFamily: 'sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#ffffff',
          padding: { x: 6, y: 3 }, resolution: 2,
        }).setOrigin(.5, 1).setDepth(5.5)
        this.rescueMarkers.set(fallen.number, marker)
      }
      const color = fallen.reviveRatio ? '#166451' : '#892f40'
      if (marker.style.backgroundColor !== color) marker.setBackgroundColor(color)
      const stacked = players.some(other => other.number < fallen.number && !other.alive &&
        Math.abs(other.position.x - at.x) < 50 && Math.abs(other.position.y - at.y) < 25)
      marker.setPosition(at.x, at.y - (stacked ? 60 : 35)).setVisible(true)
      return { helper: helper.number - 1, inRange: !!nearby }
    })
  }

  view(players: readonly Player[], time: number, victory: boolean): DungeonView {
    const zone = this.map.zones[this.objective]!
    const necessary = zone.required
    const boss = this.active.find(({ pack, enemies }) => pack.boss && enemies[0]?.alive)
    const target = this.goal(players)
    const nextTriad = this.map.id === 'prehistoria-reto-dominio' && !boss && this.definitions.find(entry =>
      entry.pack.boss && this.accessible(entry) && !this.state.cleared.includes(entry.pack.id) &&
      !this.active.some(active => active.pack.id === entry.pack.id))
    const blockedTriad = nextTriad && players.some(p => p.alive && distance(p.position, nextTriad.pack.position) < 95)
    const herdPending = zoneCleared(zone, this.state) && this.pendingHerd(zone)
    const trialHint = blockedTriad ? 'Dejad libre el centro para que aparezca el siguiente rival.' :
      herdPending ? 'Estampida obligatoria · acercaos al corredor y dejad pasar a la manada desde un lateral.' : undefined
    const hint = trialHint ?? this.hint ?? (this.notice && this.notice.until > time ? this.notice.message : undefined)
    const marking = target && this.discovered.has(tileIndex(this.map.geometry, target))
    this.entranceMarker.setVisible(!!marking)
    if (marking) this.entranceMarker.setPosition(target.x, target.y)
    return {
      map: this.map, zone: this.objective, completed: this.map.zones.filter(zone => this.ready(zone)).length,
      cleared: necessary.filter(id => this.state.cleared.includes(id)).length, required: necessary.length,
      xp: dungeonXp(this.map, this.state), elapsed: this.state.elapsed, seen: this.discovered, chests: this.state.chests, goal: target, prompt: hint ?? this.water?.hint,
      lootPrompt: this.loot?.hint, pendingLoot: this.loot?.pending,
      rescues: this.rescueHints(players, victory),
      players: players.map(player => player.position), result: victory ? this.snapshot(players) : undefined,
      boss: boss && { name: boss.pack.boss!.name, life: boss.enemies[0]!.life, maximum: boss.enemies[0]!.maxLife,
        phase: boss.behavior?.phase, tell: boss.behavior?.tell },
    }
  }

  snapshot(players: readonly Player[]): DungeonSave {
    return structuredClone({
      ...this.state, ...(this.prehistoricHazards && this.map.prehistoricTrial && this.map.id === 'prehistoria-fase-1-heroic' ? this.prehistoricHazards.statistics : {}),
      ...this.prehistoricNests?.statistics, seen: [...this.discovered], players: players.map(player => player.snapshot()),
      active: this.active.map(({ pack, enemies }) => ({ id: pack.id, enemies: enemies.map(enemy => enemy.snapshot()) })),
    })
  }
}
