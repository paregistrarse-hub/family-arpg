import { planetAmbience } from '../audio/game-audio.ts'
import type { PlanetBiomeAudio } from '../audio/wildverse-audio.ts'
import { preloadPlanetPilot } from '../graphics/planet-pilot.ts'
import { preloadPrehistoricRewardFx } from '../graphics/prehistoric-rewards.ts'
import { deriveStats } from '../domain/progression.ts'
import { prehistoricMusic, PREHISTORIC_VICTORY_MUSIC } from '../audio/prehistoric-audio.ts'
import { preloadPrehistoricScenery } from '../graphics/prehistoric-scenery.ts'
import { preloadPrehistoricActors, releasePrehistoricActors } from '../graphics/prehistoric-actors.ts'
import { preloadPrehistoricNests } from './prehistoric-nests.ts'
import { prehistoricProfile } from '../content/prehistoric/bestiary.ts'
import { preloadCandyScenery } from '../graphics/candy-scenery.ts'
import { preloadCandyVfx } from '../graphics/candy-vfx.ts'
import { preloadCandyIcons } from '../graphics/candy-icons.ts'
import { preloadCandy } from '../graphics/candy-art.ts'
import { candyMusic } from '../content/candy/catalog.ts'
import { candyProfile } from '../content/candy/bestiary.ts'
import { DESERT_BODIES, sandLarva } from '../content/desert/bestiary.ts'
import { desertMusic } from '../content/desert/rules.ts'
import { preloadQa02 } from '../graphics/qa02-art.ts'
import { preloadQa03Terrain } from '../graphics/qa03-terrain.ts'
import { preloadCampaignArt, preloadPolishBolts } from '../graphics/campaign-art.ts'
import { WATER_BODIES, jellyling } from '../content/water/bestiary.ts'
import { audioMapping } from '../content/water/assets.ts'
import { waterMusic } from '../content/water/rules.ts'
import { preloadWater } from '../graphics/water-art.ts'
import { music, playerSound, resetSounds, sound, prehistoricAmbience, prehistoricSound } from '../audio/game-audio.ts'
import { preloadEnrichment } from '../graphics/enrichment.ts'
import Phaser from 'phaser'
import type { DungeonMap } from '../content/maps/types.ts'
import { dungeonXp, retryDungeon, startDungeon, unlockedZone, type DungeonSave } from '../domain/dungeon.ts'
import { Dungeon, upcomingBosses, type DungeonView } from './dungeon.ts'
import type { LootAccess } from './dungeon-loot.ts'
import { preloadLoot } from '../graphics/loot-effects.ts'
import { PROGRESSION } from '../content/progression.ts'
import { FOREST, FOREST_BOSSES, FOREST_ENCOUNTERS } from '../content/forest.ts'
import { FOREST_BODIES, FOREST_BESTIARY } from '../content/forest-enemies.ts'
import { forestRound, forestScale, startForest, type ForestState } from '../domain/forest.ts'
import type { Progression } from '../domain/progression.ts'
import { SKILL_LEVELS, COMBAT, ENEMIES, type EnemyId } from '../content/combat.ts'
import { cooperativeScale, distance, limitSeparation, reviveProgress } from '../domain/combat.ts'
import { ARENA_COLLISION, ENEMY_LIFE, ENEMY_RADIUS, HEIGHT, PARTY, WIDTH, canOccupy, clearPath, type Point } from './arena.ts'
import { drawArena } from './arena-art.ts'
import { drawForest, loadForest } from './forest-art.ts'
import { Guardian } from './guardian.ts'
import { attack } from './combat.ts'
import { EnemyAI } from './enemy-ai.ts'
import { Skills, floatText } from './skills.ts'
import { Enemy } from './enemy.ts'
import { Navigation } from './navigation.ts'
import { Player } from './player.ts'
import { combatRound, freshRound, stressRound, type RoundRewards, type RoundState, type StressEnemyCount } from './save.ts'
import type { Command } from '../input/controls.ts'
import type { Character } from '../domain/roster.ts'
import { CharacterResources, type GraphicsMode } from '../graphics/resources.ts'
import { CharacterView } from '../graphics/character-view.ts'
import { GraphicsPreview, type PreviewOptions } from '../graphics/preview.ts'
import { EnemyEffects, EnemyResources } from '../graphics/enemy-art.ts'
import { EnemyPreview, type EnemyPreviewOptions } from '../graphics/enemy-preview.ts'

export type Phase = 'ready' | 'playing' | 'respite' | 'checkpoint' | 'victory' | 'defeat'
export type SaveStatus = 'pending' | 'saved' | 'recovered' | 'unavailable' | 'laboratory'

export interface ArenaView {
  phase: Phase
  life: number[]
  mana: number[]
  enemies: number
  special: boolean[]
  reviving: number[]
  summons: number
  progression: (Progression | undefined)[]
  maxLife: number[]
  maxMana: number[]
  skillNames: ({ basic: string; special: string; cost: number } | undefined)[]
  save: SaveStatus
  dungeon?: DungeonView
  forest?: {
    encounter: number
    wave: number
    boss?: { life: number; maximum: number; phase?: number; tell?: string }
    result?: ForestState
  }
}

export interface LaboratoryOptions {
  archetype?: EnemyId
  stressEnemies?: StressEnemyCount
  critical: boolean
  graphics?: GraphicsMode
  preview?: PreviewOptions
  enemyPreview?: EnemyPreviewOptions
  showEffects?: (ids: string[]) => void
  showPreview?: (sample: string) => void
  report: (event: string) => void
}

interface ArenaOptions {
  characters: readonly (Character | undefined)[]
  round?: RoundState
  forest?: ForestState
  dungeon?: { map: DungeonMap; state: DungeonSave; recovered: boolean;
    save: (snapshot: DungeonSave, positions: ReadonlyMap<string, Point>) => Promise<boolean>; loot?: LootAccess; inhabited?: boolean }
  laboratory?: LaboratoryOptions
  commands: () => readonly Command[]
  save: (round: RoundState, forest?: ForestState) => Promise<boolean>
}

const CONTACT_RANGE = 27
const CONTACT_DAMAGE = 11
const SAVE_INTERVAL = 3000

export class ArenaScene extends Phaser.Scene {
  private players: Player[] = []
  private playerViews: CharacterView[] = []
  private resources?: CharacterResources
  private waterSuspended = false
  private preview?: GraphicsPreview | EnemyPreview
  private enemyResources?: EnemyResources
  private enemyEffects?: EnemyEffects
  private afterResult = 0
  private enemies: Enemy[] = []
  private ordinaryEnemies: Enemy[] = []
  private forest?: ForestState
  private dungeon?: Dungeon
  private dungeonXpTotal = 0
  private nextDungeon?: DungeonSave
  private boss?: Enemy
  private guardian?: Guardian
  private navigation = new Navigation()
  private phase: Phase = 'ready'
  private elapsed = 0
  private nextSave = 0
  private nextView = 0
  private lastSave: string | undefined
  private saveStatus: SaveStatus = 'pending'
  private rewards?: RoundRewards
  private sessionCharacters: (Character | undefined)[]
  private nextRound?: RoundState
  private nextSnapshot?: Promise<boolean>
  private generation = 0
  private blocked = new Set<number>()
  private skills?: Skills
  private enemyAI?: EnemyAI
  private revives = new Map<Player, { rescuer: Player; started: number; progress: number }>()
  private modern: boolean
  private readonly report: (event: string) => void
  private walls?: Phaser.Physics.Arcade.StaticGroup

  constructor(private options: ArenaOptions, private show: (view: ArenaView) => void) {
    super('arena')
    this.sessionCharacters = [...options.characters]
    this.forest = options.forest && structuredClone(options.forest)
    this.modern = options.characters.some(Boolean)
    this.report = options.laboratory?.report ?? (() => {})
    this.nextRound = options.round && this.modern && options.round.version === 1
      ? combatRound(options.characters.length, undefined, options.round) : options.round
  }

  preload(): void {
    this.resources ??= new CharacterResources(this)
    const preview = this.options.laboratory?.enemyPreview
    if (preview) this.resources.preload([], undefined, 'provisional')
    else if (this.modern) this.resources.preload(this.sessionCharacters.filter(character => character !== undefined),
      this.options.laboratory?.preview, this.options.laboratory?.graphics)
    if (this.forest) loadForest(this, this.forest.encounter)
    const config = this.options.dungeon
    if (this.modern && !preview && this.options.laboratory?.graphics !== 'provisional')
      preloadQa02(this, this.sessionCharacters.flatMap(c => c && c.progression.level >= 39 ? [c.role] : []))
    preloadEnrichment(this, !!config && config.map.bestiary !== 'water', this.sessionCharacters.some(character => character?.role === 'summoner'))
    if (config?.map.planetBiome) preloadPlanetPilot(this,config.map)
    if (config) preloadQa03Terrain(this, config.map)
    if (config?.loot) preloadLoot(this)
    const world = config?.map.bestiary
    if (world !== 'prehistoric' && this.sessionCharacters.some(c=>c && deriveStats(c).prehistoricLegendary))
      preloadPrehistoricRewardFx(this)
    if(world==='prehistoric' && config) {
      preloadPrehistoricScenery(this,config.map)
      preloadPrehistoricActors(this, config.map)
      if (config.map.prehistoricNests?.length) preloadPrehistoricNests(this)
      preloadPolishBolts(this,false)
    } else if(world==='candy' && config) {
      preloadCandy(this,config.map)
      preloadCandyIcons(this)
      preloadCandyVfx(this)
      preloadCandyScenery(this,config.map)
      preloadPolishBolts(this,false)
    } else if (world && world!=='planet' && config) {
      this.enemyResources ??= new EnemyResources(this, world)
      if (world === 'water') preloadWater(this)
      preloadCampaignArt(this, world)
      preloadPolishBolts(this, world === 'desert')
      const progress = this.nextDungeon ?? config.state
      const objective = unlockedZone(config.map, progress)
      this.enemyResources.preload([...(world === 'water' ? WATER_BODIES : world === 'desert' ? DESERT_BODIES : FOREST_BODIES), ...upcomingBosses(config.map, objective, progress.cleared)])
    } else if (preview) {
      this.enemyResources ??= new EnemyResources(this)
      this.enemyResources.preload([preview.enemy], true)
    } else this.enemyResources?.preload([])
  }

  create(): void {
    resetSounds()
    if (this.options.dungeon?.map.bestiary === 'prehistoric') prehistoricSound('portal-open',{priority:3,gain:.5})
    else if (this.options.dungeon) sound(this.options.dungeon.map.bestiary === 'desert' ? 'desert-portal' : this.options.dungeon.map.bestiary === 'water' ? audioMapping.portal : 'portal', { priority: 3, gain: .5 })
    const forest = this.forest
    const config = this.options.dungeon
    if(config?.map.bestiary==='planet')planetAmbience(config.map.planetBiome)
    else prehistoricAmbience(config?.map.id)
    const enemyArt = config?.map.bestiary && config.map.bestiary!=='candy' && config.map.bestiary!=='prehistoric' ? this.enemyResources : undefined
    this.enemyEffects = enemyArt && config?.map.bestiary === 'forest' ? new EnemyEffects(this, enemyArt) : undefined
    const dungeon = config && new Dungeon(this, config.map, this.nextDungeon ?? config.state, enemyArt, this.enemyEffects, config.loot, config.inhabited)
    this.dungeon = dungeon
    this.waterSuspended = false
    const resetWater = () => dungeon?.water?.reset()
    if (dungeon?.water) this.events.on(Phaser.Scenes.Events.PAUSE, resetWater)
    this.dungeonXpTotal = dungeon ? dungeonXp(dungeon.map, dungeon.state) : 0
    this.nextDungeon = undefined
    this.afterResult = 0
    const collision = dungeon?.collision ?? ARENA_COLLISION
    this.physics.world.setBounds(0, 0, collision.width, collision.height)
    this.walls = dungeon?.walls ?? (forest ? drawForest(this, forest.encounter) : drawArena(this))
    this.options.laboratory?.showEffects?.(this.resources!.effects)
    const graphics = this.options.laboratory?.graphics ?? 'final'
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.PAUSE, resetWater)
      if (config?.map.bestiary === 'prehistoric') {
        prehistoricAmbience()
        dungeon?.disposePrehistory()
        releasePrehistoricActors(this)
      }
      this.playerViews = []
      this.preview = undefined
      this.dungeon = undefined
      this.enemyEffects = undefined
    })
    const heroPreview = this.options.laboratory?.preview
    const enemyPreview = this.options.laboratory?.enemyPreview
    if (heroPreview || enemyPreview) {
      this.players = []
      this.enemies = []
      this.skills = undefined
      this.enemyAI = undefined
      this.revives.clear()
      this.cameras.main.setZoom(enemyPreview ? 2 : 3).centerOn(WIDTH / 2, HEIGHT / 2)
      this.preview = enemyPreview ? new EnemyPreview(this, this.enemyResources!, enemyPreview) :
        new GraphicsPreview(this, this.resources!, heroPreview!, graphics)
      this.showGraphicsPreview(0)
      return
    }
    this.cameras.main.setZoom(1).setScroll(0, 0)
    if (dungeon) this.cameras.main.setBounds(0, 0, collision.width, collision.height)
    const recovered = this.generation === 0 && (config?.recovered || this.nextRound !== undefined)
    const round = dungeon ? { players: dungeon.state.players, enemies: [], rewards: undefined } : this.nextRound ?? this.checkpoint()
    this.generation++
    this.nextRound = undefined
    this.rewards = this.modern && !this.options.laboratory && !forest && !dungeon ? (round.rewards ?? {
      run: crypto.randomUUID(),
      foes: round.enemies.flatMap((enemy, index) => enemy.life === 0 ? [index] : []),
      objective: round.enemies.every(enemy => enemy.life === 0),
    }) : undefined

    this.players = round.players.map((state, index) => {
      const character = this.sessionCharacters[index]
      const color = character ? Number.parseInt(character.color.slice(1), 16) : PARTY[index]!.color
      const view = new CharacterView(this, this.resources!, graphics, character, color, index + 1, state.heading, state.life > 0)
      if (character?.items) view.setEquipment(character)
      this.playerViews.push(view)
      const stats = forest?.players[index] ?? dungeon?.state.stats[index]
      const player: Player = new Player(this, state, color, index + 1, character, signal => {
        view.signal(signal)
        playerSound(signal, index + 1, player.loadout?.role ?? 'warrior',
          signal.kind === 'special' && player.stats?.special.shape === 'summon')
      }, stats && ((amount, fell) => {
        stats.received += amount
        if (fell) stats.downs++
      }))
      if (character && recovered) player.recoveryAt = COMBAT.recoveryDelay
      return player
    })
    const count = this.options.characters.length
    const scale = forest ? forestScale(forest.encounter, count) : cooperativeScale(count)
    const boss = forest && FOREST_ENCOUNTERS[forest.encounter]!.waves[forest.wave]!.boss
    this.enemies = dungeon?.enemies ?? round.enemies.map((state, index) => {
      if (!boss || index !== 0 || !forest) return new Enemy(this, state, this.modern ? scale.life : 1)
      const config = FOREST_BOSSES[boss]
      const lifeScale = forestScale(forest.encounter, count).bossLife * config.life / ENEMIES[config.archetype].life
      return new Enemy(this, state, lifeScale, false, boss === 'spider' ? 0xd887be : 0x88ba87, boss)
    })
    this.boss = boss ? this.enemies[0] : undefined
    this.guardian = boss === 'guardian' && this.boss ? new Guardian(this, this.boss, scale.damage) : undefined
    this.ordinaryEnemies = dungeon?.ordinaryEnemies ?? (this.guardian ? this.enemies.slice(1) : this.enemies)
    for (const actor of dungeon ? this.players : [...this.players, ...this.enemies]) this.physics.add.collider(actor.sprite, this.walls)
    this.revives.clear()
    if (this.modern) {
      this.skills = new Skills(this, this.spawn.bind(this), this.report, () => !!this.options.laboratory?.critical, (player, at) =>
        (!dungeon || dungeon.clearBossBody(player.position, at)) && this.players.every(other => other === player || !other.alive ||
          distance(at, other.position) <= Math.max(COMBAT.separation, distance(player.position, other.position))),
      graphics === 'final' ? this.resources : undefined,
      (forest || dungeon) && ((player, amount) => {
        const stats = (forest?.players ?? dungeon!.state.stats)[player.number - 1]!
        stats.damage += amount
      }), collision)
      this.enemyAI = new EnemyAI(this, this.spawn.bind(this),
        dungeon ? enemy => dungeon.enemyDamage(enemy) : scale.damage, this.report, collision, this.enemyEffects, !!dungeon?.inhabited, dungeon?.map.bestiary)
    }

    this.navigation = new Navigation()
    const result = this.result()
    this.phase = forest && result === 'victory' ? this.forestPhase(forest) :
      result ?? (forest && forest.wave > 0 && !recovered ? 'playing' : 'ready')
    this.elapsed = 0
    this.nextSave = SAVE_INTERVAL
    this.nextView = this.phase === 'respite' ? FOREST.respiteMs : 0
    this.lastSave = undefined
    this.nextSnapshot = undefined
    if (this.phase === 'playing') this.blocked.clear()
    else this.blockHeldInputs()
    this.saveStatus = this.options.laboratory ? 'laboratory' : recovered ? 'recovered' : 'pending'
    dungeon?.reveal(this.players)
    dungeon?.camera(this.players, 0, true)
    if (dungeon) this.refreshDungeonEnemies(dungeon)
    this.drawActors(0)
    if (!recovered) this.persist()
    this.updateView()
  }

  update(_time: number, delta: number): void {
    const visualDelta = Math.min(delta, 50)
    if (this.preview) {
      this.showGraphicsPreview(visualDelta)
      return
    }
    if (this.phase === 'respite') {
      this.elapsed += visualDelta
      this.drawPlayers(visualDelta)
      if (this.elapsed >= this.nextView) this.nextWave()
      return
    }
    if (this.phase !== 'ready' && this.phase !== 'playing') {
      if (this.dungeon) {
        this.afterResult += visualDelta
        this.dungeon.updatePrehistoryPortal(this.elapsed+this.afterResult)
        if (this.phase === 'victory' && this.options.dungeon?.loot) {
          this.dungeon.victoryLoot(this.players, this.options.commands(), this.elapsed + this.afterResult)
          if (this.elapsed + this.afterResult >= this.nextView) {
            this.nextView = this.elapsed + this.afterResult + 80
            this.updateView()
          }
        }
        this.drawActors(visualDelta, this.elapsed + this.afterResult)
      } else if (this.modern) this.drawPlayers(visualDelta)
      return
    }
    const water = this.dungeon?.water
    if (water && (document.hidden || !document.hasFocus())) {
      if (!this.waterSuspended) {
        this.waterSuspended = true
        water.reset()
        for (const actor of [...this.players, ...this.enemies, ...this.enemyAI?.reinforcements ?? [], ...this.skills?.companions ?? []]) actor.body.stop()
      }
      return
    }
    if (this.waterSuspended) {
      this.waterSuspended = false
      this.blockHeldInputs()
    }
    const commands = this.options.commands().map((command, index) => {
      if (!this.hasInput(command)) this.blocked.delete(index)
      return this.blocked.has(index) ? undefined : command
    })
    if (this.phase === 'ready') {
      if (!commands.some((command, index) => command && this.players[index]?.alive && this.hasInput(command))) {
        water?.draw(this.elapsed, false)
        if (this.dungeon) this.drawActors(visualDelta)
        else if (this.modern) this.drawPlayers(visualDelta)
        return
      }
      this.phase = 'playing'
    }

    delta = Math.min(delta, 50)
    this.elapsed += delta
    if (this.forest) this.forest.elapsed += delta
    const dungeon = this.dungeon
    let dungeonChanged = false
    if (dungeon) {
      dungeon.state.elapsed += delta
      dungeonChanged = dungeon.beforeCombat(this.players, commands, this.elapsed)
      if (dungeonChanged) this.refreshDungeonEnemies(dungeon)
      dungeon.camera(this.players, delta)
    }
    water?.draw(this.elapsed, true)
    const reinforcements = this.enemyAI?.reinforcements
    const opponents = reinforcements?.length ? [...this.enemies, ...reinforcements] : this.enemies
    for (const [index, player] of this.players.entries()) {
      const command = commands[index]
      player.move(command ?? { x: 0, y: 0, basic: false, special: false, interact: false }, delta, this.elapsed)
      if (water) {
        const reviving = !!command?.interact && !command.x && !command.y && this.players.some(fallen => !fallen.alive &&
          distance(player.position, fallen.position) <= COMBAT.reviveRange && clearPath(player.position, fallen.position, 0, dungeon?.collision))
        water.move(player, this.elapsed, delta, reviving)
      }
      dungeon?.bossMotion(player)
      if ((this.forest || dungeon) && player.alive && this.elapsed - Math.max(0, player.hurtAt) >= FOREST.recoveryDelay) {
        player.life = Math.min(player.maxLife, player.life + player.maxLife * FOREST.recoveryPerSecond * delta / 1000)
      }
      if (!command || (command.interact && this.modern)) continue
      const strike = (kind: 'basic' | 'special') => this.skills
        ? this.skills.attack(player, opponents, kind, this.elapsed)
        : attack(this, player, this.enemies, kind, this.elapsed)
      if (command.special && strike('special')) {
        if (dungeon?.desertBossActive) dungeon.state.bossSpecials = (dungeon.state.bossSpecials ?? 0) + 1
        continue
      }
      if (command.basic) strike('basic')
    }

    const activePlayers = this.players.filter(player => player.alive)
    if (this.skills && this.enemyAI) {
      const positions = activePlayers.map(player => player.position)
      const velocities = activePlayers.map(player => player.body.velocity)
      const seconds = Math.max(1, Math.ceil(delta * 60 / 1000)) / 60
      for (const [index, velocity] of limitSeparation(positions, velocities, seconds).entries()) {
        activePlayers[index]!.body.setVelocity(velocity.x, velocity.y)
      }
      this.skills.update(opponents, this.elapsed, delta)
      this.enemyAI.update(this.ordinaryEnemies, activePlayers, dungeon?.prehistoryNestTargets.length ? [...this.skills.companions,...dungeon.prehistoryNestTargets] : this.skills.companions, this.elapsed, delta)
      this.guardian?.update(activePlayers, this.skills.companions, this.elapsed, delta)
      if (dungeon?.afterCombat(activePlayers, this.skills.companions, this.elapsed, delta)) {
        this.refreshDungeonEnemies(dungeon)
        dungeonChanged = true
      }
      this.updateRevives(commands, delta)
    } else {
      this.navigation.update(activePlayers.map(player => player.position))
      for (const enemy of this.enemies) {
        if (!enemy.alive) continue
        enemy.chase(activePlayers, this.navigation, delta)
        for (const player of activePlayers) {
          if (distance(enemy.position, player.position) <= CONTACT_RANGE) player.hurt(CONTACT_DAMAGE, this.elapsed)
        }
      }
    }

    if (dungeon && dungeonChanged) {
      const total = dungeonXp(dungeon.map, dungeon.state)
      const gained = total - this.dungeonXpTotal
      this.dungeonXpTotal = total
      if (gained > 0) this.awardExperience(gained)
      this.nextSave = this.elapsed
      this.nextView = this.elapsed
    }
    const result = this.result()
    if (this.collectExperience(result === 'victory')) void this.persist()
    if (result) {
      this.phase = result
      if (this.forest && result === 'victory') {
        const encounter = FOREST_ENCOUNTERS[this.forest.encounter]!
        this.forest.cleared = this.forest.wave === encounter.waves.length - 1
        this.phase = this.forestPhase(this.forest)
        if (this.forest.cleared) this.awardExperience(encounter.xp + (this.phase === 'victory' ? FOREST.victoryXp : 0))
      }
      this.nextView = this.elapsed + FOREST.respiteMs
      this.guardian?.clear()
      this.enemyAI?.clearProjectiles()
      if (this.phase === 'victory' || this.phase === 'defeat') {
        resetSounds()
        if (this.phase === 'victory' && dungeon?.prehistoricBossDefeatedThisTick)
          prehistoricSound('boss-defeat', { priority: 5, gain: .65 })
        else sound(this.phase, { priority: 5, gain: .65 })
      } else if (this.phase === 'checkpoint') sound('checkpoint', { priority: 3 })
      if (this.phase === 'victory') for (const player of this.players) {
        if (player.alive) player.signal({ kind: 'celebrate' })
      }
      for (const actor of [...this.players, ...this.enemies, ...(this.skills?.companions ?? []),
        ...(this.enemyAI?.reinforcements ?? [])]) actor.body.stop()
      this.persist()
      this.updateView()
    } else {
      if (this.elapsed >= this.nextSave) {
        this.nextSave = this.elapsed + SAVE_INTERVAL
        this.persist()
      }
      if (this.elapsed >= this.nextView) {
        this.nextView = this.elapsed + 80
        this.updateView()
      }
    }

    this.drawActors(visualDelta)
  }

  private refreshDungeonEnemies(dungeon: Dungeon): void {
    this.enemies = dungeon.enemies
    this.ordinaryEnemies = dungeon.ordinaryEnemies
  }

  private collectExperience(victory: boolean): boolean {
    const ledger = this.rewards
    if (!ledger) return false
    let xp = 0
    for (const [index, enemy] of this.enemies.entries()) {
      if (enemy.alive || ledger.foes.includes(index)) continue
      ledger.foes.push(index)
      xp += PROGRESSION.enemyXp[enemy.archetype!]
    }
    if (victory && !ledger.objective) {
      ledger.objective = true
      xp += PROGRESSION.arenaObjectiveXp
    }
    if (!xp) return false
    this.awardExperience(xp)
    return true
  }

  private awardExperience(xp: number): void {
    for (const player of this.players) {
      const previous = player.progression?.level ?? PROGRESSION.firstLevel
      player.gainXp(xp)
      const level = player.progression?.level ?? previous
      if (level > previous) {
        sound('level-up', { priority: 3, cooldownMs: 300, gain: .5 })
        const unlocked = SKILL_LEVELS.some(step => step > previous && step <= level)
        floatText(this, player.position, unlocked ? `Nivel ${level} · Nuevas habilidades` : `¡Nivel ${level}!`, '#ffe191')
      } else if (level < PROGRESSION.maxLevel) floatText(this, player.position, `+${xp} XP`, '#a8ddff')
    }
    this.sessionCharacters = this.players.map(player => player.loadout)
  }

  configurePractice(characters: readonly (Character | undefined)[]): void {
    if (!this.options.laboratory) return
    this.sessionCharacters = [...characters]
  }

  setEquipment(character: Character): void {
    if (this.options.laboratory) return
    const index = this.sessionCharacters.findIndex(member => member?.id === character.id)
    if (index < 0) return
    const player = this.players[index]
    player?.setEquipment(character)
    if (player) this.skills?.syncEquipment(player)
    this.sessionCharacters[index] = player?.loadout ?? character
    this.playerViews[index]?.setEquipment(character)
    if (this.players.length) {
      this.drawActors(0, this.elapsed + this.afterResult)
      this.updateView()
    }
  }

  private hasInput(command: Command): boolean {
    return Boolean(command.x || command.y || command.basic || command.special || (this.modern && command.interact))
  }

  private result(): 'victory' | 'defeat' | undefined {
    const wiped = this.players.every(player => !player.alive)
    if (this.dungeon) return this.dungeon.won ? 'victory' : wiped ? 'defeat' : undefined
    if (this.forest && wiped && this.forest.wave < FOREST_ENCOUNTERS[this.forest.encounter]!.waves.length - 1) return 'defeat'
    if (this.enemies.every(enemy => !enemy.alive)) return 'victory'
    if (wiped) return 'defeat'
  }

  private drawActors(delta: number, time = this.elapsed): void {
    this.drawPlayers(delta)
    this.dungeon?.drawPatrolGuide(this.players,this.phase === 'ready' || this.phase === 'playing')
    const camera = this.cameras.main
    const radius = WIDTH / (2 * camera.zoom) + 85
    const vertical = HEIGHT / (2 * camera.zoom) + 85
    const visible = (enemy: Enemy) => Math.abs(enemy.position.x - camera.scrollX - WIDTH / 2) <= radius &&
      Math.abs(enemy.position.y - camera.scrollY - HEIGHT / 2) <= vertical
    for (const enemy of this.enemies) enemy.render(time, delta, !this.dungeon || enemy.isBoss || visible(enemy))
    this.dungeon?.drawWaiting(time, delta, visible)
    this.dungeon?.drawFallen(time, delta, visible)
    this.enemyEffects?.update(time)
  }

  private drawPlayers(delta: number): void {
    for (const [index, player] of this.players.entries()) {
      this.playerViews[index]!.render({
        position: player.position, heading: player.heading, alive: player.alive,
        moving: player.alive && (player.body.velocity.x !== 0 || player.body.velocity.y !== 0),
        flash: player.protectedAt(this.elapsed) && Math.floor(this.elapsed / 80) % 2 === 0,
        buffed: Boolean(player.buff && player.buff.until > this.elapsed), reviveRatio: player.reviveRatio,
      }, delta)
    }
  }

  private showGraphicsPreview(delta: number): void {
    const sample = this.preview!.update(delta)
    this.options.laboratory?.showPreview?.(sample)
  }

  get combatRunning(): boolean {
    return !this.preview && this.phase === 'playing'
  }

  get finalCharacters(): number {
    return this.playerViews.filter(view => view.source === 'final').length
  }

  private updateView(): void {
    const dungeon = this.dungeon?.view(this.players, this.elapsed, this.phase === 'victory')
    if (!this.options.laboratory) {
      const terminal = this.phase === 'victory' || this.phase === 'defeat' || this.phase === 'checkpoint'
      const boss = !!dungeon?.boss || !!this.boss?.alive
      const mapId = this.dungeon?.map.id ?? ''
      if (terminal && this.dungeon?.map.bestiary === 'prehistoric') prehistoricAmbience()
      if(this.dungeon?.map.bestiary==='planet'){
        if(terminal)planetAmbience()
        else planetAmbience(this.dungeon.map.planetBiome)
        music(terminal ? this.phase==='victory'?'planet-victory':undefined : boss?'planet-boss':`planet-${this.dungeon.map.planetBiome as PlanetBiomeAudio}`)
      }else
      music(terminal ? this.phase === 'victory' ? this.dungeon?.map.bestiary === 'prehistoric' ? PREHISTORIC_VICTORY_MUSIC :
        this.dungeon?.map.bestiary === 'candy' ? 'candy-victoria-dulces' : undefined : undefined :
        (prehistoricMusic(mapId,this.dungeon?.activePrehistoricBoss ?? false) ?? candyMusic(mapId,boss) ??
          desertMusic(mapId,boss) ?? waterMusic(mapId,boss)) ?? (boss ? 'boss' : 'forest'))
    }
    this.show({
      phase: this.phase,
      dungeon,
      forest: this.forest && {
        encounter: this.forest.encounter,
        wave: this.forest.wave,
        boss: this.boss?.alive ? {
          life: this.boss.life, maximum: this.boss.maxLife, phase: this.guardian?.phase, tell: this.guardian?.tell,
        } : undefined,
        result: this.phase === 'victory' ? this.forest : undefined,
      },
      life: this.players.map(player => player.life),
      mana: this.players.map(player => player.mana),
      enemies: this.dungeon?.combatCount ?? this.enemies.filter(enemy => enemy.alive).length,
      save: this.saveStatus,
      special: this.players.map(player => player.alive && player.mana >= (player.stats?.special.cost ?? 30) &&
        this.elapsed >= player.nextAttack),
      reviving: this.players.map(player => player.reviveRatio),
      summons: this.skills?.companions.length ?? 0,
      progression: this.players.map(player => player.progression),
      maxLife: this.players.map(player => player.maxLife),
      maxMana: this.players.map(player => player.maxMana),
      skillNames: this.players.map(({ stats }) => stats && {
        basic: stats.basic.name, special: stats.special.name, cost: stats.special.cost,
      }),
    })
  }

  persist(): Promise<boolean> {
    if (this.options.laboratory) return Promise.resolve(true)
    if ((this.forest && this.nextRound) || this.nextDungeon) return this.nextSnapshot ?? Promise.resolve(false)
    if (this.players.length !== this.options.characters.length) return Promise.resolve(false)
    const dungeon = this.dungeon?.snapshot(this.players)
    const round: RoundState | undefined = dungeon ? undefined : {
      version: this.modern ? 2 : 1,
      ...(this.rewards ? { rewards: { ...this.rewards, foes: [...this.rewards.foes] } } : {}),
      players: this.players.map(player => player.snapshot()),
      enemies: this.enemies.map(enemy => enemy.snapshot()),
    }
    const forest = this.forest && structuredClone(this.forest)
    const snapshot = JSON.stringify(dungeon ?? (forest ? { round, forest } : round))
    if (snapshot === this.lastSave && this.nextSnapshot) return this.nextSnapshot
    this.lastSave = snapshot
    const generation = this.generation
    const save = dungeon ? this.options.dungeon!.save(dungeon, this.dungeon!.dropPositions) : this.options.save(round!, forest)
    this.nextSnapshot = save.then(saved => {
      if (this.generation === generation && this.lastSave === snapshot) {
        this.saveStatus = saved ? 'saved' : 'unavailable'
        if (!saved) this.lastSave = undefined
        if (this.sys.isActive() || this.sys.isPaused()) this.updateView()
      }
      return saved
    })
    return this.nextSnapshot
  }

  claimVictoryLoot(): void {
    if (this.phase === 'victory') this.dungeon?.victoryLoot(this.players, [], this.elapsed + this.afterResult, true)
  }

  blockHeldInputs(): void {
    this.blocked.clear()
    this.options.commands().forEach((command, index) => {
      if (this.hasInput(command)) this.blocked.add(index)
    })
  }

  get activeEntities(): number {
    return this.players.filter(player => player.alive).length +
      this.enemies.filter(enemy => enemy.alive).length +
      (this.enemyAI?.reinforcements.filter(enemy => enemy.alive).length ?? 0) +
      (this.skills?.activeEntities ?? 0)
  }

  private checkpoint(): RoundState {
    if (this.forest) return forestRound(this.forest)
    const count = this.options.laboratory?.stressEnemies
    if (count) return stressRound(this.options.characters.length, count)
    return this.modern ? combatRound(this.options.characters.length, this.options.laboratory?.archetype)
      : freshRound(this.options.characters.length)
  }

  private spawn(position: Point, ally: boolean, life: number = COMBAT.ally.life, color?: number): Enemy | undefined {
    const offsets = [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]] as const
    const map = this.dungeon?.collision ?? ARENA_COLLISION
    const point = offsets.map(([x, y]) => ({ x: position.x + x, y: position.y + y }))
      .find(point => canOccupy(point, ENEMY_RADIUS, map) && clearPath(position, point, 0, map))
    if (!point) return
    const lifeScale = this.dungeon?.reinforcementLife() ?? (this.forest ? forestScale(this.forest.encounter, this.players.length).life :
      cooperativeScale(this.players.length).life)
    const drone = !ally && this.dungeon?.map.bestiary==='planet' ?
      {enemyId:'pulse-drone',archetype:'shooter' as const,position:point,radius:12,life:1,damage:1} : undefined
    const actor = new Enemy(this, { ...point, life: ENEMY_LIFE, archetype: drone?.archetype??'basic' },
      ally ? life / ENEMIES.basic.life : lifeScale, ally, color, undefined, map,
      ally ? undefined : this.dungeon?.map.bestiary==='prehistoric' ? prehistoricProfile('basic') : this.dungeon?.map.bestiary==='candy' ? candyProfile('basic') : this.dungeon?.map.bestiary === 'desert' ? sandLarva : this.dungeon?.water ? jellyling :
        this.dungeon?.map.bestiary === 'forest' ? FOREST_BESTIARY.basic : undefined, this.enemyResources, drone)
    actor.collider = this.physics.add.collider(actor.sprite, this.walls!)
    return actor
  }

  private updateRevives(commands: readonly (Command | undefined)[], delta: number): void {
    const used = new Set<Player>()
    const time = this.elapsed
    for (const fallen of this.players) {
      if (fallen.alive) continue
      const previous = this.revives.get(fallen)
      const eligible = (rescuer: Player, index: number) => !used.has(rescuer) && rescuer.alive &&
        commands[index]?.interact && !commands[index]?.x && !commands[index]?.y &&
        distance(fallen.position, rescuer.position) <= COMBAT.reviveRange && clearPath(fallen.position, rescuer.position, 0, this.dungeon?.collision)
      const rescuer = previous && eligible(previous.rescuer, this.players.indexOf(previous.rescuer))
        ? previous.rescuer : this.players.find(eligible)
      if (!rescuer || previous?.rescuer === rescuer && rescuer.hurtAt >= previous.started) {
        this.revives.delete(fallen)
        fallen.reviveRatio = 0
        continue
      }
      used.add(rescuer)
      const current = previous?.rescuer === rescuer ? previous : { rescuer, started: time, progress: 0 }
      if (current === previous) current.progress = reviveProgress(current.progress, delta, true)
      fallen.reviveRatio = current.progress / COMBAT.reviveMs
      this.revives.set(fallen, current)
      if (current.progress >= COMBAT.reviveMs) {
        fallen.revive(time)
        const stats = this.forest?.players ?? this.dungeon?.state.stats
        if (stats) stats[rescuer.number - 1]!.revives++
        this.revives.delete(fallen)
        this.report(`Jugador ${fallen.number} resucitado`)
        this.nextSave = time
      }
    }
  }

  private forestPhase(forest: ForestState): Phase {
    if (!forest.cleared) return 'respite'
    return forest.encounter === FOREST_ENCOUNTERS.length - 1 ? 'victory' : 'checkpoint'
  }

  private nextWave(): void {
    const forest = this.forest!
    forest.wave++
    const players = this.players.map(player => {
      if (player.alive) {
        player.life = Math.min(player.maxLife, player.life + player.maxLife * FOREST.respiteLife)
        player.restoreMana(player.maxMana * FOREST.respiteMana)
      }
      return player.snapshot()
    })
    this.nextRound = forestRound(forest, players)
    this.scene.restart()
  }

  restartRound(): void {
    const dungeon = this.dungeon
    if (dungeon) {
      if (this.nextDungeon) return
      this.nextDungeon = this.phase === 'victory'
        ? startDungeon(dungeon.map, this.players.length, crypto.randomUUID())
        : retryDungeon(dungeon.map, dungeon.snapshot(this.players))
      this.scene.restart()
      return
    }
    const forest = this.forest
    if (forest) {
      if (this.nextRound) return
      if (this.phase === 'victory') this.forest = startForest(forest.players.length, crypto.randomUUID())
      else {
        if (this.phase === 'checkpoint') forest.encounter++
        forest.wave = 0
        forest.cleared = false
      }
      this.nextRound = this.checkpoint()
      this.scene.restart()
      return
    }
    this.nextRound = this.checkpoint()
    if (this.rewards && this.phase !== 'victory') {
      this.nextRound.rewards = { ...this.rewards, foes: [...this.rewards.foes] }
      const spawns = this.nextRound.enemies
      this.nextRound.enemies = this.enemies.map((enemy, index) => ({
        ...(spawns[index] ?? enemy.snapshot()), life: ENEMY_LIFE, archetype: enemy.archetype,
      }))
    }
    this.scene.restart()
  }
}
