import { MAX_LIFE, MAX_MANA } from '../game/arena.ts'
import type { ArenaView, SaveStatus } from '../game/arena-scene.ts'
import { find } from './dom.ts'

const LABELS: Record<SaveStatus, string> = {
  pending: 'Preparando partida',
  recovered: 'Partida recuperada',
  saved: 'Guardado local activo',
  unavailable: 'Guardado local no disponible',
}

function setText(element: HTMLElement, value: string): void {
  if (element.textContent !== value) element.textContent = value
}

export function createHud() {
  const party = find('#party')
  const template = find<HTMLTemplateElement>('#player-card')
  const cards = ['Teclado', 'Mando 1', 'Mando 2'].map((device, index) => {
    const card = find<HTMLElement>('article', template.content).cloneNode(true) as HTMLElement
    const name = `Jugador ${index + 1}`
    card.dataset.player = String(index + 1)
    find('h3', card).textContent = name
    find('.player-token', card).textContent = String(index + 1)
    find('.device', card).textContent = device
    find('.player-controls', card).textContent = index === 0 ? 'WASD / ↑↓←→ · J básico · K especial' : 'Cruceta o stick · ✕ básico · □ especial'
    const meters = [...card.querySelectorAll('meter')].map((meter, meterIndex) => {
      const row = meter.parentElement!
      const label = find<HTMLLabelElement>('label', row)
      meter.id = `player-${index + 1}-${meterIndex === 0 ? 'life' : 'mana'}`
      label.htmlFor = meter.id
      meter.setAttribute('aria-label', `${label.textContent} de ${name}`)
      meter.max = meterIndex === 0 ? MAX_LIFE : MAX_MANA
      return { meter, output: find('output', row) }
    })
    party.append(card)
    return { meters, device: find('.device', card), controls: find('.player-controls', card) }
  })

  const enemies = find('#enemies')
  const message = find('#arena-message')
  const phaseTitle = find('#phase-title')
  const phaseText = find('#phase-text')
  const playAgain = find<HTMLButtonElement>('#play-again')
  const save = find('#save-status')
  const saveLabel = find('#save-label')

  return {
    show(view: ArenaView) {
      setText(enemies, String(view.enemies))
      setText(saveLabel, LABELS[view.save])
      save.dataset.status = view.save

      for (const [index, card] of cards.entries()) {
        const values = [Math.ceil(view.life[index] ?? 0), Math.floor(view.mana[index] ?? 0)]
        for (const [meterIndex, { meter, output }] of card.meters.entries()) {
          const value = values[meterIndex]!
          if (meter.value !== value) meter.value = value
          setText(output, String(value))
        }
      }

      message.hidden = view.phase === 'playing'
      message.dataset.phase = view.phase
      playAgain.hidden = view.phase === 'ready' || view.phase === 'playing'
      if (view.phase === 'ready') {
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
    showDevices(devices: readonly (false | 'standard' | 'custom' | 'raw')[]) {
      for (const [index, mode] of devices.entries()) {
        const card = cards[index + 1]!
        setText(card.device, mode ? `Mando ${index + 1} conectado` : `Mando ${index + 1} sin conectar`)
        if (mode === 'custom') setText(card.controls, 'Controles personalizados')
        else if (mode === 'raw') setText(card.controls, 'Configura los controles en Diagnóstico')
        else setText(card.controls, 'Cruceta o stick · ✕ básico · □ especial')
      }
    },
  }
}
