import Phaser from 'phaser'
import { HEIGHT, WIDTH } from './arena.ts'
import { ArenaScene } from './arena-scene.ts'
import { partyKey, type Device, type Participant } from '../domain/party.ts'
import type { RoundState } from './save.ts'
import type { Controls } from '../input/controls.ts'
import { recordRound } from '../persistence/schema.ts'
import type { SaveSession } from '../persistence/repository.ts'
import { createHud } from '../ui/hud.ts'
import { find } from '../ui/dom.ts'

export class ArenaRuntime {
  private game?: Phaser.Game
  private arena?: ArenaScene
  private timer?: number
  private host = find('#game')

  constructor(private controls: Controls, private saves: SaveSession) {
    window.addEventListener('pagehide', () => { void this.arena?.persist() })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.arena?.persist()
    })
    this.host.addEventListener('pointerdown', () => this.focus())
    for (const selector of ['#restart', '#play-again']) {
      find(selector).addEventListener('click', () => {
        this.arena?.restartRound()
        this.focus()
      })
    }
  }

  get active(): boolean {
    return this.arena !== undefined
  }

  start(participants?: readonly Participant[]): void {
    if (this.active) return
    const characters = participants ? participants.map(({ character }) => character) : [undefined, undefined, undefined]
    const ids = participants?.map(({ character }) => character.id) ?? []
    const checkpoint = this.saves.data.arenas.find(entry => partyKey(entry.characters) === partyKey(ids))
    const round = participants ? checkpoint?.round : this.saves.data.legacyRound
    const save = (next: RoundState) => this.saves.update(recordRound(this.saves.data, ids, next))

    const devices = (): (Device | undefined)[] => participants ? participants.map(({ device }) => device) : [
      { kind: 'keyboard' }, ...([0, 1] as const).map(slot => {
        const pad = this.controls.pad(slot)
        return pad ? { kind: 'pad' as const, index: pad.index, fingerprint: this.controls.fingerprint(pad) } : undefined
      }),
    ]

    const hud = createHud(characters)
    this.controls.suspend(false)
    this.arena = new ArenaScene({
      characters, round, save, commands: () => devices().map(device => this.controls.command(device)),
    }, hud.show)
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: this.host,
      width: WIDTH,
      height: HEIGHT,
      scene: [this.arena],
      banner: false,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
      input: { keyboard: false, mouse: false, touch: false },
      backgroundColor: '#111d27',
    })
    const refresh = () => hud.showDevices(devices().map(device => {
      if (device?.kind === 'keyboard') return 'keyboard'
      const pad = device && this.controls.connectedPad(device)
      if (!pad) return 'offline'
      const profile = this.controls.deviceProfile(pad)
      if (profile.dpad || profile.stick || profile.attacks) return 'custom'
      return pad.mapping === 'standard' ? 'standard' : 'raw'
    }))
    refresh()
    this.timer = window.setInterval(refresh, 200)
    this.focus()
  }

  focus(): void {
    this.host.focus({ preventScroll: true })
  }

  pause(paused: boolean): void {
    this.controls.suspend(paused || !this.active)
    if (!this.arena?.scene || !this.game?.isBooted) return
    if (paused) {
      void this.arena.persist()
      this.arena.scene.pause()
    } else {
      this.arena.blockHeldInputs()
      this.arena.scene.resume()
    }
  }

  async stop(): Promise<void> {
    if (!this.game || !this.arena) return
    const game = this.game
    this.controls.suspend(true)
    this.arena.scene?.pause()
    await this.arena.persist()
    window.clearInterval(this.timer)
    this.game = undefined
    this.arena = undefined
    await new Promise<void>(resolve => {
      game.events.once(Phaser.Core.Events.DESTROY, () => queueMicrotask(resolve))
      game.destroy(true)
    })
  }
}
