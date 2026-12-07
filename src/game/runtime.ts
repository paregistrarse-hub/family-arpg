import Phaser from 'phaser'
import { ENEMIES, ENEMY_ORDER } from '../content/combat.ts'
import { cooperativeScale } from '../domain/combat.ts'
import { HEIGHT, WIDTH } from './arena.ts'
import { ArenaScene, type LaboratoryOptions } from './arena-scene.ts'
import type { Device, GameMode, Participant } from '../domain/party.ts'
import { STRESS_ENEMY_COUNTS, type RoundState } from './save.ts'
import type { Controls } from '../input/controls.ts'
import { FOREST_DUNGEON } from '../content/maps/forest.ts'
import type { Point } from '../content/maps/types.ts'
import { startDungeon, type DungeonSave } from '../domain/dungeon.ts'
import { FOREST } from '../content/forest.ts'
import { startForest, type ForestState } from '../domain/forest.ts'
import { collectDungeonLoot, findCheckpoint, findDungeonCheckpoint, recordDungeon, recordRound } from '../persistence/schema.ts'
import { characterById } from '../domain/inventory.ts'
import { goldOf } from '../domain/village.ts'
import type { Character } from '../domain/roster.ts'
import type { LootDrop } from '../domain/loot.ts'
import type { SaveSession } from '../persistence/repository.ts'
import { createHud } from '../ui/hud.ts'
import { mountProgression } from '../ui/progression.ts'
import { find } from '../ui/dom.ts'
import { setupGraphicsLab } from '../ui/graphics-lab.ts'
import type { GraphicsMode } from '../graphics/resources.ts'

const EMPTY_LOOT: readonly LootDrop[] = []

export class ArenaRuntime {
  private game?: Phaser.Game
  private arena?: ArenaScene
  private timer?: number
  private goldNotice?: number
  private laboratory?: LaboratoryOptions
  private roster: string[] = []
  private monitor = find('#laboratory-monitor')
  private performanceReadout = find('#laboratory-performance')
  private sampleStart?: number
  private sampleFrames = 0
  private sampleInCombat = false
  private comparison = find('#graphics-comparison')
  private stressSamples = new Map<number, Partial<Record<GraphicsMode, string>>>()
  private graphicsLab = setupGraphicsLab(options => {
    if (!this.laboratory) return
    this.laboratory.preview = 'enemy' in options ? undefined : options
    this.laboratory.enemyPreview = 'enemy' in options ? options : undefined
    this.laboratory.graphics = this.graphicsLab.mode()
    this.resetSample()
    this.comparison.hidden = true
    find('#arena-screen').dataset.graphicsPreview = 'true'
    find('#arena-title').textContent = 'Vista previa gráfica'
    find('#graphics-preview-legend').hidden = 'enemy' in options || !options.overlay
    find('#arena-message').hidden = true
    find('#play-again').hidden = true
    this.arena?.restartRound()
    find<HTMLDialogElement>('#arena-menu').close()
  })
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
      this.laboratory.preview = undefined
      this.laboratory.enemyPreview = undefined
      this.laboratory.graphics = this.graphicsLab.mode()
      this.laboratory.stressEnemies = count
      this.hideGraphicsPreview()
      find('#arena-title').textContent = 'Arena de diagnóstico'
      this.showComparison()
      this.laboratory.archetype = ENEMY_ORDER.find(id => id === enemy.value)
      this.resetSample()
      this.messages = []
      find('#combat-log').replaceChildren()
      this.showLoading()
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
        if (!this.laboratory?.preview && !this.laboratory?.enemyPreview) this.showLoading()
        this.arena?.restartRound()
        this.focus()
      })
    }
  }

  get active(): boolean {
    return this.arena !== undefined
  }

  get inventoryCharacters(): readonly string[] { return this.roster }
  setEquipment(character: Character): void { this.arena?.setEquipment(character) }

  start(participants?: readonly Participant[], mode: GameMode = 'arena', fresh = false): void {
    if (this.active) return
    const characters = participants ? participants.map(({ character }) => character) : [undefined, undefined, undefined]
    const ids = participants?.map(({ character }) => character.id) ?? []
    const laboratory = mode === 'laboratory'
    this.roster = laboratory ? [] : ids
    const forestMode = mode === 'forest'
    const dungeonMode = mode === 'dungeon'
    const dungeonCheckpoint = dungeonMode ? findDungeonCheckpoint(this.saves.data, FOREST_DUNGEON.id, ids) : undefined
    const gold = find('#dungeon-gold')
    gold.hidden = !dungeonMode
    const balances = () => ids.map(id => {
      const current = characterById(this.saves.committed.profiles, id)
      return current ? goldOf(current) : 0
    })
    let lastGold = dungeonMode ? balances() : []
    const showGold = (next: number[], previous?: number[]) => {
      gold.textContent = next.map((amount, index) => {
        const gain = amount - (previous?.[index] ?? amount)
        return `J${index + 1} · ${amount} oro${gain > 0 ? ` (+${gain})` : ''}`
      }).join(' / ')
    }
    showGold(lastGold)
    const dungeon = dungeonMode ? {
      map: FOREST_DUNGEON,
      state: (!fresh && dungeonCheckpoint?.dungeon) || startDungeon(FOREST_DUNGEON, ids.length, crypto.randomUUID()),
      recovered: !!dungeonCheckpoint && !fresh,
      save: async (snapshot: DungeonSave, positions: ReadonlyMap<string, Point>) => {
        const saved = await this.saves.confirm(data => recordDungeon(data, FOREST_DUNGEON, ids, snapshot, positions))
        if (saved) {
          const next = balances()
          if (next.some((amount, index) => amount !== lastGold[index])) {
            showGold(next, lastGold)
            window.clearTimeout(this.goldNotice)
            this.goldNotice = window.setTimeout(() => showGold(lastGold), 2400)
          }
          lastGold = next
        }
        return saved
      },
      loot: {
        visible: (run: string) => {
          const checkpoint = findDungeonCheckpoint(this.saves.committed, FOREST_DUNGEON.id, ids)
          return checkpoint?.dungeon.run === run ? checkpoint.loot ?? EMPTY_LOOT : EMPTY_LOOT
        },
        collect: (owner: string, item: string) => this.saves.confirm(data =>
          collectDungeonLoot(data, FOREST_DUNGEON.id, ids, owner, item)),
      },
    } : undefined
    const checkpoint = findCheckpoint(this.saves.data, ids, forestMode)
    const forest = forestMode ? checkpoint?.forest ?? startForest(ids.length, crypto.randomUUID()) : undefined
    const round = laboratory || dungeon ? undefined : participants ? checkpoint?.round : this.saves.data.legacyRound
    find('#laboratory-panel').hidden = !laboratory
    find('#laboratory-options').hidden = !laboratory
    find('#arena-title').textContent = forestMode || dungeonMode ? FOREST.title : laboratory ? 'Arena de diagnóstico' : 'Arena cooperativa'
    find('#arena-description').hidden = forestMode || dungeonMode
    find('#forest-objective').hidden = !forestMode && !dungeonMode
    find('#dungeon-minimap').hidden = !dungeonMode
    find('#dungeon-prompt').hidden = !dungeonMode
    find('#forest-boss').hidden = true
    find('#forest-results').hidden = true
    find('#victory-village').hidden = true
    this.messages = []
    this.stressSamples.clear()
    this.hideGraphicsPreview()
    this.showLoading()
    this.comparison.hidden = true
    this.laboratory = laboratory ? {
      critical: false, report: event => this.report(event), showPreview: sample => this.graphicsLab.show(sample),
      showEffects: ids => this.graphicsLab.effects(ids),
    } : undefined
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
          this.stressSamples.clear()
          this.showComparison()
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
    const save = (next: RoundState, adventure?: ForestState) => this.saves.progress(data => recordRound(data, ids, next, adventure))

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
      characters, round, forest, dungeon, save, laboratory: this.laboratory, commands: () => devices().map(device => this.controls.command(device)),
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
      this.sampleInCombat = this.arena.combatRunning
      return
    }
    const duration = time - this.sampleStart
    this.sampleFrames++
    if (duration < 1000) return
    const ms = duration / this.sampleFrames
    const format = (value: number) => value.toLocaleString('es', { maximumFractionDigits: 1 })
    const timing = `${format(1000 / ms)} FPS medios · ${format(ms)} ms/fotograma`
    this.performanceReadout.textContent = `${timing} · ${this.arena.activeEntities} entidades activas`
    const count = this.laboratory?.stressEnemies
    if (count && this.sampleInCombat && this.arena.combatRunning) {
      const mode = this.laboratory?.graphics ?? 'final'
      const samples = this.stressSamples.get(count) ?? {}
      samples[mode] = `${timing} · ${this.arena.finalCharacters} personajes con recursos definitivos`
      this.stressSamples.set(count, samples)
      this.showComparison()
    }
    this.sampleInCombat = this.arena.combatRunning
    this.sampleStart = time
    this.sampleFrames = 0
  }

  private showLoading(): void {
    find('#phase-title').textContent = 'Cargando arena…'
    find('#phase-text').textContent = 'Preparando personajes y escenario'
    find('#play-again').hidden = true
    find('#arena-message').hidden = false
  }

  private hideGraphicsPreview(): void {
    this.graphicsLab.hide()
    delete find('#arena-screen').dataset.graphicsPreview
    find('#graphics-preview-legend').hidden = true
  }

  private showComparison(): void {
    const count = this.laboratory?.stressEnemies
    const samples = count && !this.laboratory?.preview && !this.laboratory?.enemyPreview ? this.stressSamples.get(count) : undefined
    this.comparison.hidden = !samples
    if (!samples) return
    this.comparison.textContent = `Estrés con ${count} enemigos · Provisionales: ${samples.provisional ?? 'sin muestra'} · Definitivos solicitados: ${samples.final ?? 'sin muestra'}`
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

  async stop(requireSave = false): Promise<boolean> {
    if (!this.game || !this.arena) return false
    const game = this.game
    this.setMonitor(false)
    this.controls.suspend(true)
    this.arena.scene?.pause()
    const saved = await this.arena.persist()
    if (!saved && requireSave) return false
    window.clearInterval(this.timer)
    window.clearTimeout(this.goldNotice)
    this.game = undefined
    this.arena = undefined
    this.roster = []
    await new Promise<void>(resolve => {
      game.events.once(Phaser.Core.Events.DESTROY, () => queueMicrotask(resolve))
      game.destroy(true)
    })
    return true
  }
}
