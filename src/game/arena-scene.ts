import Phaser from 'phaser'
import { PROGRESSION } from '../content/progression.ts'
import { FOREST, FOREST_BOSSES, FOREST_ENCOUNTERS } from '../content/forest.ts'
import { forestRound, forestScale, startForest, type ForestState } from '../domain/forest.ts'
import type { Progression } from '../domain/progression.ts'
import { SKILL_LEVELS, COMBAT, ENEMIES, type EnemyId } from '../content/combat.ts'
import { cooperativeScale, distance, limitSeparation, reviveProgress } from '../domain/combat.ts'
import { ENEMY_LIFE, ENEMY_RADIUS, HEIGHT, PARTY, WIDTH, canOccupy, clearPath, type Point } from './arena.ts'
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
  showEffects?: (ids: string[]) => void
  showPreview?: (sample: string) => void
  report: (event: string) => void
}

interface ArenaOptions {
  characters: readonly (Character | undefined)[]
  round?: RoundState
  forest?: ForestState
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
  private preview?: GraphicsPreview
  private enemies: Enemy[] = []
  private ordinaryEnemies: Enemy[] = []
  private forest?: ForestState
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
    if (this.modern) this.resources.preload(this.sessionCharacters.filter(character => character !== undefined),
      this.options.laboratory?.preview, this.options.laboratory?.graphics)
    if (this.forest) loadForest(this, this.forest.encounter)
  }

  create(): void {
    this.physics.world.setBounds(0, 0, WIDTH, HEIGHT)
    const forest = this.forest
    this.walls = forest ? drawForest(this, forest.encounter) : drawArena(this)
    this.options.laboratory?.showEffects?.(this.resources!.effects)
    const graphics = this.options.laboratory?.graphics ?? 'final'
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.playerViews = []
      this.preview = undefined
    })
    if (this.options.laboratory?.preview) {
      this.players = []
      this.enemies = []
      this.skills = undefined
      this.enemyAI = undefined
      this.revives.clear()
      this.cameras.main.setZoom(3).centerOn(WIDTH / 2, HEIGHT / 2)
      this.preview = new GraphicsPreview(this, this.resources!, this.options.laboratory.preview, graphics)
      this.showGraphicsPreview(0)
      return
    }
    this.cameras.main.setZoom(1).setScroll(0, 0)
    const recovered = this.generation === 0 && this.nextRound !== undefined
    const round = this.nextRound ?? this.checkpoint()
    this.generation++
    this.nextRound = undefined
    this.rewards = this.modern && !this.options.laboratory && !forest ? (round.rewards ?? {
      run: crypto.randomUUID(),
      foes: round.enemies.flatMap((enemy, index) => enemy.life === 0 ? [index] : []),
      objective: round.enemies.every(enemy => enemy.life === 0),
    }) : undefined

    this.players = round.players.map((state, index) => {
      const character = this.sessionCharacters[index]
      const color = character ? Number.parseInt(character.color.slice(1), 16) : PARTY[index]!.color
      const view = new CharacterView(this, this.resources!, graphics, character, color, index + 1, state.heading, state.life > 0)
      this.playerViews.push(view)
      const stats = forest?.players[index]
      const player = new Player(this, state, color, index + 1, character, signal => view.signal(signal), stats && ((amount, fell) => {
        stats.received += amount
        if (fell) stats.downs++
      }))
      if (character && recovered) player.recoveryAt = COMBAT.recoveryDelay
      return player
    })
    const count = this.options.characters.length
    const scale = forest ? forestScale(forest.encounter, count) : cooperativeScale(count)
    const boss = forest && FOREST_ENCOUNTERS[forest.encounter]!.waves[forest.wave]!.boss
    this.enemies = round.enemies.map((state, index) => {
      if (!boss || index !== 0 || !forest) return new Enemy(this, state, this.modern ? scale.life : 1)
      const config = FOREST_BOSSES[boss]
      const lifeScale = forestScale(forest.encounter, count).bossLife * config.life / ENEMIES[config.archetype].life
      return new Enemy(this, state, lifeScale, false, boss === 'spider' ? 0xd887be : 0x88ba87, boss)
    })
    this.boss = boss ? this.enemies[0] : undefined
    this.guardian = boss === 'guardian' && this.boss ? new Guardian(this, this.boss, scale.damage) : undefined
    this.ordinaryEnemies = this.guardian ? this.enemies.slice(1) : this.enemies
    for (const actor of [...this.players, ...this.enemies]) this.physics.add.collider(actor.sprite, this.walls)
    this.revives.clear()
    if (this.modern) {
      this.skills = new Skills(this, this.spawn.bind(this), this.report, () => !!this.options.laboratory?.critical, (player, at) =>
        this.players.every(other => other === player || !other.alive ||
          distance(at, other.position) <= Math.max(COMBAT.separation, distance(player.position, other.position))),
      graphics === 'final' ? this.resources : undefined,
      forest && ((player, amount) => { forest.players[player.number - 1]!.damage += amount }))
      this.enemyAI = new EnemyAI(this, this.spawn.bind(this), scale.damage, this.report)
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
      if (this.modern) this.drawPlayers(visualDelta)
      return
    }
    const commands = this.options.commands().map((command, index) => {
      if (!this.hasInput(command)) this.blocked.delete(index)
      return this.blocked.has(index) ? undefined : command
    })
    if (this.phase === 'ready') {
      if (!commands.some((command, index) => command && this.players[index]?.alive && this.hasInput(command))) {
        if (this.modern) this.drawPlayers(visualDelta)
        return
      }
      this.phase = 'playing'
    }

    delta = Math.min(delta, 50)
    this.elapsed += delta
    if (this.forest) this.forest.elapsed += delta
    for (const [index, player] of this.players.entries()) {
      const command = commands[index]
      player.move(command ?? { x: 0, y: 0, basic: false, special: false, interact: false }, delta, this.elapsed)
      if (this.forest && player.alive && this.elapsed - Math.max(0, player.hurtAt) >= FOREST.recoveryDelay) {
        player.life = Math.min(player.maxLife, player.life + player.maxLife * FOREST.recoveryPerSecond * delta / 1000)
      }
      if (!command || (command.interact && this.modern)) continue
      const strike = (kind: 'basic' | 'special') => this.skills
        ? this.skills.attack(player, [...this.enemies, ...this.enemyAI!.reinforcements], kind, this.elapsed)
        : attack(this, player, this.enemies, kind, this.elapsed)
      if (command.special && strike('special')) continue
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
      this.skills.update([...this.enemies, ...this.enemyAI.reinforcements], this.elapsed, delta)
      this.enemyAI.update(this.ordinaryEnemies, activePlayers, this.skills.companions, this.elapsed, delta)
      this.guardian?.update(activePlayers, this.skills.companions, this.elapsed, delta)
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

  private hasInput(command: Command): boolean {
    return Boolean(command.x || command.y || command.basic || command.special || (this.modern && command.interact))
  }

  private result(): 'victory' | 'defeat' | undefined {
    const wiped = this.players.every(player => !player.alive)
    if (this.forest && wiped && this.forest.wave < FOREST_ENCOUNTERS[this.forest.encounter]!.waves.length - 1) return 'defeat'
    if (this.enemies.every(enemy => !enemy.alive)) return 'victory'
    if (wiped) return 'defeat'
  }

  private drawActors(delta: number): void {
    this.drawPlayers(delta)
    for (const enemy of this.enemies) enemy.render(this.elapsed)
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
    this.show({
      phase: this.phase,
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
      enemies: this.enemies.filter(enemy => enemy.alive).length,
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
    if (this.forest && this.nextRound) return this.nextSnapshot ?? Promise.resolve(false)
    if (this.players.length !== this.options.characters.length) return Promise.resolve(false)
    const round: RoundState = {
      version: this.modern ? 2 : 1,
      ...(this.rewards ? { rewards: { ...this.rewards, foes: [...this.rewards.foes] } } : {}),
      players: this.players.map(player => player.snapshot()),
      enemies: this.enemies.map(enemy => enemy.snapshot()),
    }
    const forest = this.forest && structuredClone(this.forest)
    const snapshot = JSON.stringify(forest ? { round, forest } : round)
    if (snapshot === this.lastSave && this.nextSnapshot) return this.nextSnapshot
    this.lastSave = snapshot
    const generation = this.generation
    this.nextSnapshot = this.options.save(round, forest).then(saved => {
      if (this.generation === generation && this.lastSave === snapshot) {
        this.saveStatus = saved ? 'saved' : 'unavailable'
        if (!saved) this.lastSave = undefined
        if (this.sys.isActive() || this.sys.isPaused()) this.updateView()
      }
      return saved
    })
    return this.nextSnapshot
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
    const point = offsets.map(([x, y]) => ({ x: position.x + x, y: position.y + y }))
      .find(point => canOccupy(point, ENEMY_RADIUS) && clearPath(position, point))
    if (!point) return
    const actor = new Enemy(this, { ...point, life: ENEMY_LIFE, archetype: 'basic' },
      ally ? life / ENEMIES.basic.life : this.forest ? forestScale(this.forest.encounter, this.players.length).life :
        cooperativeScale(this.players.length).life, ally, color)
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
        distance(fallen.position, rescuer.position) <= COMBAT.reviveRange && clearPath(fallen.position, rescuer.position)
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
        if (this.forest) this.forest.players[rescuer.number - 1]!.revives++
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
