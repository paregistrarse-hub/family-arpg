import { pauseSounds, resetSounds, sound } from '../audio/game-audio.ts'
import { BACKPACK_CAPACITY } from '../content/items.ts'
import { LOOT_PREFERENCE } from './dungeon-loot.ts'
import { readLocal } from '../storage.ts'
import { campaignIdentity, campaignStar } from '../content/worlds.ts'
import { dungeonMap } from '../content/maps/index.ts'
import { CHALLENGE_TIME, campaignUnlocked, challengeCharacter, challengeDungeon, challengeMapId, challengePassed, nextCampaignMap, type DungeonRoute } from '../domain/campaign.ts'
import Phaser from 'phaser'
import { ManagedPhaserGame } from './managed-phaser.ts'
import { ENEMIES, ENEMY_ORDER } from '../content/combat.ts'
import { cooperativeScale } from '../domain/combat.ts'
import { HEIGHT, WIDTH } from './arena.ts'
import { ArenaScene, type LaboratoryOptions } from './arena-scene.ts'
import type { Device, GameMode, Participant } from '../domain/party.ts'
import { STRESS_ENEMY_COUNTS, type RoundState } from './save.ts'
import type { Controls } from '../input/controls.ts'
import { PadRecovery } from '../input/pad-recovery.ts'
import { FOREST_DUNGEON } from '../content/maps/forest.ts'
import type { Point } from '../content/maps/types.ts'
import { dungeonWon, startDungeon, type DungeonSave } from '../domain/dungeon.ts'
import { FOREST } from '../content/forest.ts'
import { startForest, type ForestState } from '../domain/forest.ts'
import { collectDungeonLootBatch, findCheckpoint, findDungeonCheckpoint, recordDungeon, recordMastery, recordRound } from '../persistence/schema.ts'
import { backpack, characterById } from '../domain/inventory.ts'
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
  private automaticLoot = readLocal(LOOT_PREFERENCE) !== false
  private route?: DungeonRoute
  private padRecovery?: PadRecovery
  private refreshPads?: () => void
  private readonly pauseMenu = find<HTMLDialogElement>('#arena-menu')
  private readonly resumeButton = find<HTMLButtonElement>('#pause-continue')
  private readonly padNotice = find('#pad-recovery')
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

  constructor(private controls: Controls, private saves: SaveSession, private openPause: () => void) {
    this.controls.observePads(() => this.refreshPads?.())
    this.pauseMenu.addEventListener('cancel', event => { if (this.padRecovery?.pending) event.preventDefault() })
    window.addEventListener('gamepaddisconnected', event => {
      if (!this.padRecovery || !event.gamepad) return
      this.padRecovery.lose(event.gamepad.index)
      this.controls.poll()
    })
    const pickup = find<HTMLInputElement>('#auto-loot')
    pickup.checked = this.automaticLoot
    pickup.addEventListener('change', () => {
      this.automaticLoot = pickup.checked
      try { localStorage.setItem(LOOT_PREFERENCE, JSON.stringify(pickup.checked)) } catch { /* session preference */ }
    })
    find('#claim-victory-loot').addEventListener('click', () => this.arena?.claimVictoryLoot())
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
    const confirmation = find<HTMLDialogElement>('#restart-campaign-dialog')
    const restart = () => {
      this.resetSample()
      if (!this.laboratory?.preview && !this.laboratory?.enemyPreview) this.showLoading()
      this.arena?.restartRound()
      this.focus()
    }
    for (const selector of ['#restart', '#play-again']) find(selector).addEventListener('click', () => {
      if (this.route?.star) return
      if (!this.route || (!campaignIdentity(this.route.mapId) && selector === '#play-again')) { restart(); return }
      this.pause(true)
      find('#campaign-restart-status').textContent = ''
      confirmation.showModal()
      confirmation.focus({ preventScroll: true })
    })
    let confirmed = false
    const confirmButton = find<HTMLButtonElement>('#confirm-campaign-restart')
    confirmButton.addEventListener('click', async () => {
      if (confirmButton.disabled) return
      confirmation.dataset.capturing = 'true'
      const buttons = [...confirmation.querySelectorAll('button')]
      for (const button of buttons) button.disabled = true
      try {
        if (!await this.arena?.persist()) {
          find('#campaign-restart-status').textContent = 'No se pudo guardar. Conserva la partida y vuelve a intentarlo.'
          return
        }
        confirmed = true
        confirmation.close()
      } finally {
        for (const button of buttons) button.disabled = false
        delete confirmation.dataset.capturing
        if (confirmation.open) confirmButton.focus()
      }
    })
    confirmation.addEventListener('cancel', event => { if (confirmButton.disabled) event.preventDefault() })
    confirmation.addEventListener('close', () => {
      if (confirmed || !document.querySelector('dialog[open]')) {
        this.pause(false)
        if (confirmed) restart()
        else this.focus()
      }
      confirmed = false
    })
  }

  get active(): boolean {
    return this.arena !== undefined
  }

  // Only carry a completed identification across the village or next phase.
  // An in-progress port swap can temporarily share an index with a missing pad.
  get confirmedDevices(): readonly Device[] | undefined {
    return this.padRecovery?.pending ? undefined : this.padRecovery?.devices
  }

  get nextMapId(): string | undefined {
    const route = this.route
    if (!route || route.star) return
    const map = dungeonMap(route.mapId)!
    const snapshot = findDungeonCheckpoint(this.saves.committed, map.id, this.roster)?.dungeon
    const next = nextCampaignMap(map.id)
    if (snapshot && dungeonWon(map, snapshot) && next && campaignUnlocked(this.saves.committed.profiles, this.roster, next)) return next
  }

  get inventoryCharacters(): readonly string[] { return this.roster }
  setEquipment(character: Character): void { this.arena?.setEquipment(character) }

  start(participants?: readonly Participant[], mode: GameMode = 'arena', route?: DungeonRoute): void {
    if (this.active) return
    const star = route?.star
    if (star && route.mapId !== challengeMapId(star)) return
    const characters = participants ? participants.map(({ character }) => star ? challengeCharacter(character, star) : character) : [undefined, undefined, undefined]
    const ids = participants?.map(({ character }) => character.id) ?? []
    const laboratory = mode === 'laboratory'
    this.roster = laboratory || star ? [] : ids
    const forestMode = mode === 'forest'
    const dungeonMode = mode === 'dungeon'
    this.route = dungeonMode ? route ?? { mapId: FOREST_DUNGEON.id } : undefined
    const selected = this.route ? dungeonMap(this.route.mapId) ?? FOREST_DUNGEON : FOREST_DUNGEON
    const map = star ? challengeDungeon(selected,star) : selected
    const dungeonCheckpoint = dungeonMode && !star ? findDungeonCheckpoint(this.saves.data, map.id, ids) : undefined
    find('#forest-progress').hidden = true
    const challenge = find('#challenge-status')
    challenge.hidden = !star
    const challengeRule = star ? campaignStar(star)!.description : ''
    challenge.textContent = challengeRule
    const gold = find('#dungeon-gold')
    gold.hidden = !dungeonMode || !!star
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
      map,
      inhabited: !star || map.bestiary !== 'forest',
      state: (!route?.fresh && dungeonCheckpoint?.dungeon) || startDungeon(map, ids.length, crypto.randomUUID()),
      recovered: !!dungeonCheckpoint && !route?.fresh,
      save: async (snapshot: DungeonSave, positions: ReadonlyMap<string, Point>) => {
        if (star) {
          if (!dungeonWon(map, snapshot)) return true
          if (!challengePassed(star, map, snapshot)) {
            challenge.textContent = 'Condiciones del desafío incumplidas.'
            return true
          }
          const saved = await this.saves.confirm(data => recordMastery(data, ids, star, map, snapshot))
          challenge.textContent = saved ? 'Estrella acreditada.' : 'No se pudo guardar la estrella.'
          return saved
        }
        let rarity: 'rare-drop' | 'legendary-drop' | undefined
        const saved = await this.saves.confirm(data => {
          const previous = findDungeonCheckpoint(data, map.id, ids)?.loot ?? EMPTY_LOOT
          const next = recordDungeon(data, map, ids, snapshot, positions)
          if (next === data) return
          const drops = findDungeonCheckpoint(next, map.id, ids)?.loot ?? EMPTY_LOOT
          if (drops.length > previous.length) {
            const old = new Set(previous.map(drop => drop.item.id))
            for (const drop of drops) {
              if (old.has(drop.item.id)) continue
              if (drop.item.rarity === 'legendary') { rarity = 'legendary-drop'; break }
              if (drop.item.rarity === 'rare' || drop.item.rarity === 'epic') rarity = 'rare-drop'
            }
          }
          return next
        })
        if (saved) {
          if (rarity) sound(rarity, { priority: 4, cooldownMs: 240, gain: .5 })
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
      loot: star ? undefined : {
        visible: (run: string) => {
          const checkpoint = findDungeonCheckpoint(this.saves.committed, map.id, ids)
          return checkpoint?.dungeon.run === run ? checkpoint.loot ?? EMPTY_LOOT : EMPTY_LOOT
        },
        automatic: () => this.automaticLoot,
        capacity: (owner: string) => {
          const character = characterById(this.saves.committed.profiles, owner)
          return character ? BACKPACK_CAPACITY - backpack(character).length : 0
        },
        collect: (run: string, owner: string, items: string[]) => this.saves.confirm(data =>
          collectDungeonLootBatch(data, map.id, ids, owner, items, run)),
      },
    } : undefined
    const checkpoint = findCheckpoint(this.saves.data, ids, forestMode)
    const forest = forestMode ? checkpoint?.forest ?? startForest(ids.length, crypto.randomUUID()) : undefined
    const round = laboratory || dungeon ? undefined : participants ? checkpoint?.round : this.saves.data.legacyRound
    find('#laboratory-panel').hidden = !laboratory
    find('#laboratory-options').hidden = !laboratory
    find('#arena-title').textContent = dungeonMode ? map.name : forestMode ? FOREST.title : laboratory ? 'Arena de diagnóstico' : 'Arena cooperativa'
    find('#arena-description').hidden = forestMode || dungeonMode
    find('#forest-objective').hidden = !forestMode && !dungeonMode
    find('#dungeon-minimap').hidden = !dungeonMode
    find('#dungeon-prompt').hidden = !dungeonMode
    find('#forest-boss').hidden = true
    find('#forest-results').hidden = true
    find('#victory-village').hidden = true
    find('#claim-victory-loot').hidden = true
    find('#auto-loot-field').hidden = !dungeonMode || !!star
    const nextPhase = find('#victory-next')
    nextPhase.hidden = true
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

    const assigned = participants?.map(({ device }) => device)
    const slots = assigned?.map(device => device.kind === 'pad' ? this.controls.slotForPort(device.index) : undefined)
    this.padRecovery = !laboratory && assigned?.some(device => device.kind === 'pad') ? new PadRecovery(assigned) : undefined
    this.clearPadNotice()
    const devices = (): (Device | undefined)[] => this.padRecovery?.devices ?? assigned ?? [
      { kind: 'keyboard' }, ...([0, 1] as const).map(slot => {
        const pad = this.controls.pad(slot)
        return pad ? { kind: 'pad' as const, index: pad.index, fingerprint: this.controls.fingerprint(pad) } : undefined
      }),
    ]

    const hud = createHud(characters, !!star)
    const scale = cooperativeScale(characters.length)
    this.controls.suspend(false)
    this.arena = new ArenaScene({
      characters, round, forest, dungeon, save, laboratory: this.laboratory, commands: () => devices().map(device => this.controls.command(device)),
    }, view => {
      hud.show(view)
      nextPhase.hidden = view.phase !== 'victory' || !this.nextMapId
      if ((star === 'contrarreloj' || star === 'agua-dominio') && view.dungeon && (view.phase === 'ready' || view.phase === 'playing')) {
        const remaining = Math.max(0, Math.ceil((CHALLENGE_TIME - view.dungeon.elapsed) / 1000))
        const countdown = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`
        const label = `${campaignStar(star)!.name} · ${countdown}`
        if (challenge.textContent !== label) challenge.textContent = label
      }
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
    this.game = new ManagedPhaserGame({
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
    this.refreshPads = () => {
      const state = this.padRecovery
      if (state && (state.pending || this.resumeButton.disabled ||
          state.devices.some(device => device.kind === 'pad' && !this.controls.connectedPad(device)))) {
        const pads = this.controls.pads
        const match = state.poll(pads.map(pad => ({
          kind: 'pad', index: pad.index, fingerprint: this.controls.fingerprint(pad),
          pressed: pad.buttons.some(button => button.pressed || button.value > .5),
        })), (player, candidate) => {
          const pad = pads.find(pad => pad.index === candidate.index)!
          if (pad.mapping === 'standard') return true
          const slot = slots?.[player]
          if (slot === undefined) return false
          const profile = this.controls.profile(slot, pad)
          return !!profile.attacks && (!!profile.stick || !!profile.dpad)
        })
        const slot = match && slots?.[match.player]
        if (match && slot !== undefined) this.controls.assign(slot, match.index)
        this.updatePadNotice(state, characters)
      }
    }
    const refresh = () => hud.showDevices(devices().map(device => {
      if (device?.kind === 'keyboard') return 'keyboard'
      const pad = device && this.controls.connectedPad(device)
      if (!pad) return 'offline'
      const profile = this.controls.deviceProfile(pad)
      if (profile.dpad || profile.stick || profile.attacks) return 'custom'
      return pad.mapping === 'standard' ? 'standard' : 'raw'
    }))
    this.refreshPads()
    refresh()
    this.timer = window.setInterval(refresh, 200)
    this.focus()
  }

  private updatePadNotice(state: PadRecovery, characters: readonly (Character | undefined)[]): void {
    const wasBlocked = this.resumeButton.disabled
    this.resumeButton.disabled = state.pending
    if (state.pending) {
      this.pauseMenu.dataset.capturing = 'true'
      const player = state.waitingPlayer
      const text = state.waitingRelease ? 'Mando reconocido. Suelta el botón para poder continuar.' :
        player === undefined ? 'Conecta el mando asignado para continuar.' :
          `Se ha desconectado el mando de ${characters[player]?.name ?? `J${player + 1}`}. Reconéctalo, suelta los botones y pulsa uno para asignarlo. Si no puedes, selecciona «Cambiar equipo» con el teclado o el ratón.`
      if (this.padNotice.textContent !== text) this.padNotice.textContent = text
      this.padNotice.hidden = false
      const anotherDialog = document.querySelector('dialog[open]:not(#arena-menu)')
      if (!this.pauseMenu.open && !anotherDialog) this.openPause()
      else if (!wasBlocked || (this.game?.isBooted && this.arena?.scene && !this.arena.scene.isPaused())) this.pause(true)
    } else if (wasBlocked) {
      delete this.pauseMenu.dataset.capturing
      this.padNotice.textContent = 'Mando recuperado. Pulsa Continuar cuando estéis listos.'
      if (this.pauseMenu.open && !document.querySelector('dialog[open]:not(#arena-menu)')) this.resumeButton.focus()
    }
  }

  private clearPadNotice(): void {
    this.resumeButton.disabled = false
    this.padNotice.hidden = true
    this.padNotice.textContent = ''
    delete this.pauseMenu.dataset.capturing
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
    delete find('#arena-message').dataset.phase
    find('#phase-title').textContent = 'Cargando escenario…'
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
    if (!paused && this.padRecovery?.pending) return
    if (!paused) this.clearPadNotice()
    pauseSounds(paused)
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

  async stop(mode: 'required' | 'best-effort' | 'discard' = 'best-effort'): Promise<boolean> {
    if (!this.game || !this.arena) return false
    const game = this.game
    this.setMonitor(false)
    this.controls.suspend(true)
    this.arena.scene?.pause()
    if (mode !== 'discard' && !await this.arena.persist() && mode === 'required') return false
    resetSounds()
    pauseSounds(false)
    window.clearInterval(this.timer)
    window.clearTimeout(this.goldNotice)
    this.game = undefined
    this.arena = undefined
    this.padRecovery = undefined
    this.refreshPads = undefined
    this.clearPadNotice()
    this.roster = []
    this.route = undefined
    await new Promise<void>(resolve => {
      game.events.once(Phaser.Core.Events.DESTROY, () => queueMicrotask(resolve))
      game.destroy(true)
    })
    return true
  }
}
