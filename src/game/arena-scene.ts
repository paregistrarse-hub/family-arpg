import Phaser from 'phaser'
import { HEIGHT, PARTY, WIDTH } from './arena.ts'
import { drawArena } from './arena-art.ts'
import { attack } from './combat.ts'
import { Enemy } from './enemy.ts'
import { Navigation } from './navigation.ts'
import { Player } from './player.ts'
import { freshRound, type RoundState } from './save.ts'
import type { Command } from '../input/controls.ts'
import type { Character } from '../domain/roster.ts'

export type Phase = 'ready' | 'playing' | 'victory' | 'defeat'
export type SaveStatus = 'pending' | 'saved' | 'recovered' | 'unavailable'

export interface ArenaView {
  phase: Phase
  life: number[]
  mana: number[]
  enemies: number
  save: SaveStatus
}

interface ArenaOptions {
  characters: readonly (Character | undefined)[]
  round?: RoundState
  commands: () => readonly Command[]
  save: (round: RoundState) => Promise<boolean>
}

const CONTACT_RANGE = 27
const CONTACT_DAMAGE = 11
const SAVE_INTERVAL = 3000

export class ArenaScene extends Phaser.Scene {
  private players: Player[] = []
  private enemies: Enemy[] = []
  private navigation = new Navigation()
  private phase: Phase = 'ready'
  private elapsed = 0
  private nextSave = 0
  private nextView = 0
  private lastSave: string | undefined
  private saveStatus: SaveStatus = 'pending'
  private nextRound?: RoundState
  private nextSnapshot?: Promise<boolean>
  private generation = 0
  private blocked = new Set<number>()

  constructor(private options: ArenaOptions, private show: (view: ArenaView) => void) {
    super('arena')
    this.nextRound = options.round
  }

  create(): void {
    this.physics.world.setBounds(0, 0, WIDTH, HEIGHT)
    const walls = drawArena(this)
    const recovered = this.generation === 0 && this.nextRound !== undefined
    const round = this.nextRound ?? freshRound(this.options.characters.length)
    this.generation++
    this.nextRound = undefined

    this.players = round.players.map((state, index) => {
      const character = this.options.characters[index]
      const color = character ? Number.parseInt(character.color.slice(1), 16) : PARTY[index]!.color
      return new Player(this, state, color, index + 1, character)
    })
    this.enemies = round.enemies.map(state => new Enemy(this, state))
    for (const actor of [...this.players, ...this.enemies]) this.physics.add.collider(actor.sprite, walls)

    this.navigation = new Navigation()
    this.phase = this.result() ?? 'ready'
    this.elapsed = 0
    this.nextSave = SAVE_INTERVAL
    this.nextView = 0
    this.lastSave = undefined
    this.nextSnapshot = undefined
    this.blockHeldInputs()
    this.saveStatus = recovered ? 'recovered' : 'pending'
    this.drawActors()
    if (!recovered) this.persist()
    this.updateView()
  }

  update(_time: number, delta: number): void {
    if (this.phase === 'victory' || this.phase === 'defeat') return
    const commands = this.options.commands().map((command, index) => {
      if (!this.hasInput(command)) this.blocked.delete(index)
      return this.blocked.has(index) ? undefined : command
    })
    if (this.phase === 'ready') {
      if (!commands.some((command, index) => command && this.players[index]?.alive && this.hasInput(command))) return
      this.phase = 'playing'
    }

    delta = Math.min(delta, 50)
    this.elapsed += delta
    for (const [index, player] of this.players.entries()) {
      const command = commands[index]
      player.move(command ?? { x: 0, y: 0, basic: false, special: false }, delta)
      if (!command) continue
      if (command.special && attack(this, player, this.enemies, 'special', this.elapsed)) continue
      if (command.basic) attack(this, player, this.enemies, 'basic', this.elapsed)
    }

    const activePlayers = this.players.filter(player => player.alive)
    this.navigation.update(activePlayers.map(player => player.position))
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue
      enemy.chase(activePlayers, this.navigation, delta)
      for (const player of activePlayers) {
        if (Phaser.Math.Distance.BetweenPoints(enemy.position, player.position) <= CONTACT_RANGE) {
          player.hurt(CONTACT_DAMAGE, this.elapsed)
        }
      }
    }

    const result = this.result()
    if (result) {
      this.phase = result
      for (const actor of [...this.players, ...this.enemies]) actor.body.stop()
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

    this.drawActors()
  }

  private hasInput(command: Command): boolean {
    return Boolean(command.x || command.y || command.basic || command.special)
  }

  private result(): 'victory' | 'defeat' | undefined {
    if (this.enemies.every(enemy => !enemy.alive)) return 'victory'
    if (this.players.every(player => !player.alive)) return 'defeat'
  }

  private drawActors(): void {
    for (const actor of [...this.players, ...this.enemies]) actor.render(this.elapsed)
  }

  private updateView(): void {
    this.show({
      phase: this.phase,
      life: this.players.map(player => player.life),
      mana: this.players.map(player => player.mana),
      enemies: this.enemies.filter(enemy => enemy.alive).length,
      save: this.saveStatus,
    })
  }

  persist(): Promise<boolean> {
    if (this.players.length !== this.options.characters.length) return Promise.resolve(false)
    const round: RoundState = {
      version: 1,
      players: this.players.map(player => player.snapshot()),
      enemies: this.enemies.map(enemy => enemy.snapshot()),
    }
    const snapshot = JSON.stringify(round)
    if (snapshot === this.lastSave && this.nextSnapshot) return this.nextSnapshot
    this.lastSave = snapshot
    const generation = this.generation
    this.nextSnapshot = this.options.save(round).then(saved => {
      if (this.generation === generation && this.lastSave === snapshot) {
        this.saveStatus = saved ? 'saved' : 'unavailable'
        if (!saved) this.lastSave = undefined
        if (this.scene.isActive() || this.scene.isPaused()) this.updateView()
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

  restartRound(): void {
    this.nextRound = freshRound(this.options.characters.length)
    this.scene.restart()
  }
}
