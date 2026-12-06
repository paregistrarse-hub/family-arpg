import Phaser from 'phaser'
import { ENEMIES, ENEMY_ORDER, type EnemyId } from '../content/combat.ts'
import { cooperativeScale } from '../domain/combat.ts'
import { HEIGHT, WIDTH } from './arena.ts'
import { ArenaScene } from './arena-scene.ts'
import { partyKey, type Device, type Participant } from '../domain/party.ts'
import type { RoundState } from './save.ts'
import type { Controls } from '../input/controls.ts'
import { recordRound } from '../persistence/schema.ts'
import type { SaveSession } from '../persistence/repository.ts'
import { createHud } from '../ui/hud.ts'
import { mountProgression } from '../ui/progression.ts'
import { find } from '../ui/dom.ts'

export class ArenaRuntime {
  private game?: Phaser.Game
  private arena?: ArenaScene
  private timer?: number
  private laboratory?: { archetype?: EnemyId; critical: boolean; report: (event: string) => void }
  private messages: string[] = []
  private host = find('#game')

  constructor(private controls: Controls, private saves: SaveSession) {
    const enemy = find<HTMLSelectElement>('#laboratory-enemy')
    enemy.replaceChildren(new Option('Encuentro completo', ''), ...ENEMY_ORDER.map(id => new Option(ENEMIES[id].name, id)))
    const critical = find('#laboratory-critical')
    critical.addEventListener('click', () => {
      if (!this.laboratory) return
      this.laboratory.critical = !this.laboratory.critical
      critical.setAttribute('aria-pressed', String(this.laboratory.critical))
      critical.textContent = `Forzar críticos: ${this.laboratory.critical ? 'sí' : 'no'}`
    })
    find('#laboratory-apply').addEventListener('click', () => {
      if (!this.laboratory) return
      this.laboratory.archetype = enemy.value ? enemy.value as EnemyId : undefined
      this.messages = []
      find('#combat-log').replaceChildren()
      this.arena?.restartRound()
      find<HTMLDialogElement>('#arena-menu').close()
    })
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

  start(participants?: readonly Participant[], laboratory = false): void {
    if (this.active) return
    const characters = participants ? participants.map(({ character }) => character) : [undefined, undefined, undefined]
    const ids = participants?.map(({ character }) => character.id) ?? []
    const checkpoint = this.saves.data.arenas.find(entry => partyKey(entry.characters) === partyKey(ids))
    const round = laboratory ? undefined : participants ? checkpoint?.round : this.saves.data.legacyRound
    find('#laboratory-panel').hidden = !laboratory
    find('#laboratory-options').hidden = !laboratory
    find('#arena-title').textContent = laboratory ? 'Arena de diagnóstico' : 'Arena cooperativa'
    this.messages = []
    this.laboratory = laboratory ? { critical: false, report: event => this.report(event) } : undefined
    if (laboratory) {
      const editor = find('#laboratory-characters')
      const characterSelect = find<HTMLSelectElement>('#laboratory-character')
      characterSelect.replaceChildren(...characters.flatMap((character, index) =>
        character ? [new Option(character.name, String(index))] : []))
      const mount = () => {
        const index = Number(characterSelect.value)
        const character = characters[index]
        if (character) mountProgression(editor, character, next => {
          characters[index] = next
          this.arena?.configurePractice(characters)
        }, true)
      }
      characterSelect.onchange = mount
      mount()
      find<HTMLSelectElement>('#laboratory-enemy').value = ''
      const critical = find('#laboratory-critical')
      critical.setAttribute('aria-pressed', 'false')
      critical.textContent = 'Forzar críticos: no'
      find('#combat-log').replaceChildren()
      const scale = cooperativeScale(characters.length)
      find('#laboratory-scale').textContent = `${characters.length} participantes · Vida enemiga ${Math.round(scale.life * 100)} % · Daño ${Math.round(scale.damage * 100)} % · Cantidad ${Math.round(scale.quantity * 100)} %`
    }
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
      characters, round, save, laboratory: this.laboratory, commands: () => devices().map(device => this.controls.command(device)),
    }, view => {
      hud.show(view)
      if (laboratory) {
        const description = `Maná por jugador: ${view.mana.map(mana => Math.floor(mana)).join(' / ')} · Aliados invocados: ${view.summons}`
        const state = find('#laboratory-state')
        if (state.textContent !== description) state.textContent = description
      }
    })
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

  private report(event: string): void {
    this.messages.unshift(event)
    this.messages.splice(8)
    find('#combat-log').replaceChildren(...this.messages.map(message => {
      const row = document.createElement('li')
      row.textContent = message
      return row
    }))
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
