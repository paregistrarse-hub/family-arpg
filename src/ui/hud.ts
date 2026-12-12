import { campaignIdentity } from '../content/worlds.ts'
import { MAX_LIFE, MAX_MANA } from '../game/arena.ts'
import type { ArenaView, SaveStatus } from '../game/arena-scene.ts'
import { PROGRESSION } from '../content/progression.ts'
import { xpToNext } from '../domain/progression.ts'
import { CLASSES, SPECIES } from '../content/characters.ts'
import type { Character } from '../domain/roster.ts'
import { find } from './dom.ts'
import { bearing, createDungeonHud } from './dungeon-hud.ts'
import { createForestHud, forestMessage } from './forest-hud.ts'
import { combatStatus } from './qa04-status.ts'

const LABELS: Record<SaveStatus, string> = {
  laboratory: 'Práctica sin guardado',
  pending: 'Preparando partida',
  recovered: 'Partida recuperada',
  saved: 'Guardado local activo',
  unavailable: 'Guardado local no disponible',
}

function setText(element: HTMLElement, value: string): void {
  if (element.textContent !== value) element.textContent = value
}

export function createHud(characters: readonly (Character | undefined)[], challenge = false) {
  const party = find('#party')
  const template = find<HTMLTemplateElement>('#player-card')
  party.replaceChildren()
  party.dataset.qa04Count = String(characters.length)
  party.style.setProperty('--qa04-count', String(Math.max(1, characters.length)))
  const cards = characters.map((character, index) => {
    const card = find<HTMLElement>('article', template.content).cloneNode(true) as HTMLElement
    const name = character?.name ?? `Jugador ${index + 1}`
    card.dataset.player = String(index + 1)
    find('h3', card).textContent = name
    find('.player-token', card).textContent = String(index + 1)
    const details = find('.character-details', card)
    if (character) {
      card.style.setProperty('--player', character.color)
      details.hidden = false
      details.textContent = `${SPECIES[character.species].name} · ${CLASSES[character.role].name}`
    }
    const xp = find<HTMLMeterElement>('.xp-meter', card)
    const xpRow = find('.xp-resource', card)
    xpRow.hidden = !character
    xp.setAttribute('aria-label', `Experiencia de ${name}`)
    const skillStatus = find('.skill-status', card)
    skillStatus.hidden = !character
    const quickStatus = document.createElement('p')
    quickStatus.className = 'qa04-combat-status'
    quickStatus.hidden = true
    skillStatus.after(quickStatus)
    const meters = [...card.querySelectorAll<HTMLMeterElement>('.resource:not(.xp-resource) meter')].map((meter, meterIndex) => {
      const row = meter.parentElement!
      const label = find<HTMLLabelElement>('label', row)
      meter.id = `player-${index + 1}-${meterIndex === 0 ? 'life' : 'mana'}`
      label.htmlFor = meter.id
      meter.setAttribute('aria-label', `${label.textContent} de ${name}`)
      meter.max = meterIndex === 0 ? MAX_LIFE : MAX_MANA
      return { meter, output: find('output', row) }
    })
    party.append(card)
    return { element: card, quickStatus, meters, xp, xpLabel: find('output', xpRow), skillStatus, device: find('.device', card), controls: find('.player-controls', card) }
  })

  const enemies = find('#enemies')
  const message = find('#arena-message')
  const phaseTitle = find('#phase-title')
  const phaseText = find('#phase-text')
  const village = find('#victory-village')
  const claimLoot = find('#claim-victory-loot')
  const playAgain = find<HTMLButtonElement>('#play-again')
  const save = find('#save-status')
  const saveLabel = find('#save-label')
  const restart = find('#restart')
  const dungeonHud = createDungeonHud()
  const forestHud = createForestHud(characters.map((character, index) => character?.name ?? `Jugador ${index + 1}`))

  return {
    show(view: ArenaView) {
      setText(enemies, String(view.enemies))
      setText(saveLabel, LABELS[view.save])
      save.dataset.status = view.save

      for (const [index, card] of cards.entries()) {
        const skills = view.skillNames[index]
        const progression = view.progression[index]
        if (progression) {
          const needed = xpToNext(progression.level)
          const xpMax = needed || 1
          if (card.xp.max !== xpMax) card.xp.max = xpMax
          const amount = needed ? progression.xp : 1
          if (card.xp.value !== amount) card.xp.value = amount
          setText(card.xpLabel, `Nv. ${progression.level} · ${progression.level === PROGRESSION.maxLevel ? 'Máximo' : `${progression.xp}/${needed}`}`)
        }
        if (skills) {
          const revive = view.reviving[index] ?? 0
          const ready = view.special[index]
          const quick = combatStatus(view.life[index] ?? 0, view.mana[index] ?? 0, skills.cost, !!ready, revive)
          if (card.element.dataset.qa04State !== quick.state) card.element.dataset.qa04State = quick.state
          // Keep the existing accessible resurrection indicator as the single
          // visible announcement; the compact label is for other states.
          card.quickStatus.hidden = revive > 0
          const rescue = view.dungeon?.rescues?.[index]
          if (rescue && view.dungeon && quick.state === 'down') {
            const { helper, inRange } = rescue
            const device = cards[helper]!.element.dataset.qa04Device
            const button = device === 'keyboard' ? 'E' : device === 'standard' ? '△' : 'interacción'
            const points = view.dungeon.players
            const hint = inRange ? `mantén ${button} sin moverte` :
              `acércate al ${bearing(points[helper]!, points[index]!)}`
            setText(card.quickStatus, `Caído · J${helper + 1}, ${hint}`)
          } else setText(card.quickStatus, quick.label)
          const availability = ready ? 'Disponible' : !view.life[index] ? 'Caído' :
            (view.mana[index] ?? 0) < skills.cost ? 'Falta maná' : 'En recarga'
          const label = revive > 0 ? `Resurrección · ${Math.floor(revive * 100)} %` :
            `${skills.basic} · ${skills.special} (${skills.cost} PM) · ${availability}`
          setText(card.skillStatus, label)
          card.skillStatus.classList.toggle('ready', !!ready)
        }
        card.skillStatus.classList.toggle('essential-status', (view.life[index] ?? 0) <= 0 || (view.reviving[index] ?? 0) > 0)
        if (!skills) { card.quickStatus.hidden = true; delete card.element.dataset.qa04State }
        const values = [Math.ceil(view.life[index] ?? 0), Math.floor(view.mana[index] ?? 0)]
        for (const [meterIndex, { meter, output }] of card.meters.entries()) {
          const value = values[meterIndex]!
          const max = meterIndex === 0 ? (view.maxLife[index] ?? MAX_LIFE) : (view.maxMana[index] ?? MAX_MANA)
          if (meter.max !== max) meter.max = max
          if (meter.value !== value) meter.value = value
          setText(output, String(value))
        }
      }

      message.hidden = view.phase === 'playing'
      message.dataset.phase = view.phase
      const finished = view.phase === 'victory' || view.phase === 'defeat' || view.phase === 'checkpoint'
      playAgain.hidden = !finished || challenge
      claimLoot.hidden = view.phase !== 'victory' || !view.dungeon?.pendingLoot
      village.hidden = !view.dungeon || !finished
      setText(playAgain, view.phase === 'checkpoint' ? 'Siguiente encuentro' :
        view.phase === 'defeat' && characters.some(Boolean) ? 'Volver al punto de control' :
        view.forest || view.dungeon ? 'Repetir aventura' : 'Volver a jugar')
      restart.hidden = challenge || !!(view.forest || view.dungeon) && finished
      setText(restart, view.dungeon ? 'Volver al punto de control' : view.forest ? 'Reiniciar encuentro' : 'Reiniciar partida')
      if (view.forest || view.dungeon) forestHud(view)
      if (view.dungeon) {
        dungeonHud(view.dungeon, view.phase === 'victory')
        if (view.phase === 'ready') {
          setText(phaseTitle, 'Listos para explorar')
          setText(phaseText, 'Moveos por el sendero. Usad E o △ cerca de un cofre para abrirlo.')
        } else if (view.phase === 'victory') {
          const campaign = campaignIdentity(view.dungeon.map.id)
          setText(phaseTitle, campaign ? '¡Fase completada!' : '¡Bosque encantado liberado!')
          setText(phaseText, challenge ? 'Resultado del desafío de maestría' : campaign ? view.dungeon.map.name : 'El Guardián ha caído.')
        } else if (view.phase === 'defeat') {
          setText(phaseTitle, 'El equipo ha caído')
          setText(phaseText, challenge ? 'Volved a la aldea para iniciar un nuevo desafío.' : 'Volved al último punto de control con la experiencia y los secretos descubiertos.')
        }
      } else if (view.forest) {
        if (view.phase !== 'playing') {
          const message = forestMessage(view.phase, view.forest.encounter)
          setText(phaseTitle, message.heading)
          setText(phaseText, message.detail)
        }
      } else if (view.phase === 'ready') {
        setText(phaseTitle, 'Listos para jugar')
        setText(phaseText, 'Moved un personaje o atacad para empezar')
      } else if (view.phase === 'victory') {
        setText(phaseTitle, '¡Arena despejada!')
        setText(phaseText, 'El equipo ha derrotado a todos los enemigos.')
      } else if (view.phase === 'defeat') {
        setText(phaseTitle, 'Fin de la partida')
        setText(phaseText, 'El equipo ha caído. Podéis volver a intentarlo.')
      }
    },
    showDevices(devices: readonly ('keyboard' | 'offline' | 'standard' | 'custom' | 'raw')[]) {
      for (const [index, mode] of devices.entries()) {
        const card = cards[index]!
        if (card.element.dataset.qa04Device !== mode) card.element.dataset.qa04Device = mode
        setText(card.device, mode === 'keyboard' ? 'Teclado' : mode === 'offline' ? 'Mando desconectado' : 'Mando conectado')
        const description = {
          keyboard: 'WASD / ↑↓←→ · J básico · K especial · E interacción',
          offline: 'Vuelve a conectar el mando o cambia el dispositivo desde el menú.',
          standard: 'Cruceta o joystick · ✕ básico · ○ especial · △ interacción',
          custom: 'Controles personalizados',
          raw: 'Configura los controles en Diagnóstico de mandos',
        }
        setText(card.controls, description[mode])
      }
    },
  }
}
