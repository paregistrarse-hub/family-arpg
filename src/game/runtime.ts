import Phaser from 'phaser'
import { ENEMIES, ENEMY_ORDER } from '../content/combat.ts'
import { cooperativeScale } from '../domain/combat.ts'
import { HEIGHT, WIDTH } from './arena.ts'
import { ArenaScene, type LaboratoryOptions } from './arena-scene.ts'
import { partyKey, type Device, type Participant } from '../domain/party.ts'
import { STRESS_ENEMY_COUNTS, type RoundState } from './save.ts'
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
  private laboratory?: LaboratoryOptions
  private monitor = find('#laboratory-monitor')
  private performanceReadout = find('#laboratory-performance')
  private sampleStart?: number
  private sampleFrames = 0
  private messages: string[] = []
  private host = find('#game')

  constructor(private controls: Controls, private saves: SaveSession) {
    const enemy = find<HTMLSelectElement>('#laboratory-enemy')
    enemy.replaceChildren(new Option('Encuentro completo', ''),
      ...ENEMY_ORDER.map(id => new Option(ENEMIES[id].name, id)),
      ...STRESS_ENEMY_COUNTS.map(count => new Option(`Estrés · ${count} enemigos`, `stress-${count}`)))
    this.monitor.addEventListener('click', () => this.setMonitor(this.monitor.getAttribute('aria-pressed') === 'false'))
    const critical = find('#laboratory-critical')
    critical.addEventListener('click', () => {
      if (!this.laboratory) return
      this.laboratory.critical = !this.laboratory.critical
      critical.setAttribute('aria-pressed', String(this.laboratory.critical))
      critical.textContent = `Forzar críticos: ${this.laboratory.critical ? 'sí' : 'no'}`
    })
    find('#laboratory-apply').addEventListener('click', () => {
      if (!this.laboratory) return
      const count = STRESS_ENEMY_COUNTS.find(count => enemy.value === `stress-${count}`)
      this.laboratory.stressEnemies = count
      this.laboratory.archetype = ENEMY_ORDER.find(id => id === enemy.value)
      this.resetSample()
      this.messages = []
      find('#combat-log').replaceChildren()
      this.arena?.restartRound()
      find<HTMLDialogElement>('#arena-menu').close()
    })
    window.addEventListener('pagehide', () => { void this.arena?.persist() })
    document.addEventListener('visibilitychange', () => {
      this.resetSample()
      if (document.hidden) void this.arena?.persist()
    })
    this.host.addEventListener('pointerdown', () => this.focus())
    for (const selector of ['#restart', '#play-again']) {
      find(selector).addEventListener('click', () => {
        this.resetSample()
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
    }
    const save = (next: RoundState) => this.saves.update(recordRound(this.saves.data, ids, next))

    const devices = (): (Device | undefined)[] => participants ? participants.map(({ device }) => device) : [
      { kind: 'keyboard' }, ...([0, 1] as const).map(slot => {
        const pad = this.controls.pad(slot)
        return pad ? { kind: 'pad' as const, index: pad.index, fingerprint: this.controls.fingerprint(pad) } : undefined
      }),
    ]

    const hud = createHud(characters)
    const scale = cooperativeScale(characters.length)
    this.controls.suspend(false)
    this.arena = new ArenaScene({
      characters, round, save, laboratory: this.laboratory, commands: () => devices().map(device => this.controls.command(device)),
    }, view => {
      hud.show(view)
      if (this.laboratory) {
        const { stressEnemies, archetype } = this.laboratory
        const quantity = stressEnemies ? `${stressEnemies} enemigos iniciales` :
          archetype ? '1 enemigo inicial' : `Cantidad ${Math.round(scale.quantity * 100)} %`
        const summary = `${characters.length} participantes · Vida enemiga ${Math.round(scale.life * 100)} % · Daño ${Math.round(scale.damage * 100)} % · ${quantity}`
        const scenario = find('#laboratory-scale')
        if (scenario.textContent !== summary) scenario.textContent = summary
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

  private resetSample(): void {
    this.sampleStart = undefined
    this.sampleFrames = 0
  }

  private setMonitor(enabled: boolean): void {
    if (!this.laboratory || !this.game) return
    const event = Phaser.Core.Events.POST_RENDER
    this.game.events.off(event, this.sampleFrame)
    this.resetSample()
    this.performanceReadout.hidden = !enabled
    this.performanceReadout.textContent = enabled ? 'Midiendo rendimiento…' : ''
    this.monitor.setAttribute('aria-pressed', String(enabled))
    if (enabled) this.game.events.on(event, this.sampleFrame)
  }

  private sampleFrame = (_renderer: unknown, time: number): void => {
    if (!this.arena?.scene.isActive() || document.hidden) return
    if (this.sampleStart === undefined) {
      this.sampleStart = time
      return
    }
    const duration = time - this.sampleStart
    this.sampleFrames++
    if (duration < 1000) return
    const ms = duration / this.sampleFrames
    const format = (value: number) => value.toLocaleString('es', { maximumFractionDigits: 1 })
    this.performanceReadout.textContent =
      `${format(1000 / ms)} FPS medios · ${format(ms)} ms/fotograma · ${this.arena.activeEntities} entidades activas`
    this.sampleStart = time
    this.sampleFrames = 0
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
    this.resetSample()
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
    this.setMonitor(false)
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
