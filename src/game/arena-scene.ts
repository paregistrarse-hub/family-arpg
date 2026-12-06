import Phaser from 'phaser'
import { HEIGHT, PARTY, WIDTH } from './arena.ts'
import { drawArena } from './arena-art.ts'
import { attack } from './combat.ts'
import { Enemy } from './enemy.ts'
import { Navigation } from './navigation.ts'
import { Player } from './player.ts'
import { freshRound, loadRound, saveRound, type RoundState } from './save.ts'
import type { Command, Controls } from '../input/controls.ts'

export type Phase = 'ready' | 'playing' | 'victory' | 'defeat'
export type SaveStatus = 'pending' | 'saved' | 'recovered' | 'unavailable'

export interface ArenaView {
  phase: Phase
  life: number[]
  mana: number[]
  enemies: number
  save: SaveStatus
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

  constructor(private controls: Controls, private show: (view: ArenaView) => void) {
    super('arena')
  }

  create(): void {
    this.physics.world.setBounds(0, 0, WIDTH, HEIGHT)
    const walls = drawArena(this)
    const recovered = this.nextRound ? undefined : loadRound()
    const round = this.nextRound ?? recovered ?? freshRound()
    this.nextRound = undefined

    this.players = round.players.map((state, index) => new Player(this, state, PARTY[index]!.color, index + 1))
    this.enemies = round.enemies.map(state => new Enemy(this, state))
    for (const actor of [...this.players, ...this.enemies]) this.physics.add.collider(actor.sprite, walls)

    this.navigation = new Navigation()
    this.phase = this.result() ?? 'ready'
    this.elapsed = 0
    this.nextSave = SAVE_INTERVAL
    this.nextView = 0
    this.lastSave = undefined
    this.saveStatus = recovered ? 'recovered' : 'pending'
    this.drawActors()
    if (!recovered) this.persist()
    this.updateView()
  }

  update(_time: number, delta: number): void {
    this.controls.poll()
    if (this.phase === 'victory' || this.phase === 'defeat') return
    const commands = this.controls.commands()
    if (this.phase === 'ready') {
      if (!commands.some((command, index) => this.players[index]?.alive && this.hasInput(command))) return
      this.phase = 'playing'
    }

    delta = Math.min(delta, 50)
    this.elapsed += delta
    for (const [index, player] of this.players.entries()) {
      const command = commands[index]!
      player.move(command, delta)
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

  persist(): void {
    if (this.players.length !== PARTY.length) return
    const round: RoundState = {
      version: 1,
      players: this.players.map(player => player.snapshot()),
      enemies: this.enemies.map(enemy => enemy.snapshot()),
    }
    const snapshot = JSON.stringify(round)
    if (snapshot === this.lastSave) return
    if (saveRound(round)) {
      this.lastSave = snapshot
      this.saveStatus = 'saved'
    } else {
      this.saveStatus = 'unavailable'
    }
  }

  restartRound(): void {
    this.nextRound = freshRound()
    this.scene.restart()
  }
}
