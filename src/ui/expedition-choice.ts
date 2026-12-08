import type { Controls } from '../input/controls.ts'
import { find } from './dom.ts'

const TERMINAL = new Set(['victory', 'defeat', 'checkpoint'])
const NAVIGATION: Record<string, number> = { Tab: 1 }

export function expeditionChoice(controls: Controls, openPause: () => void) {
  const results = find('#arena-message')
  const restart = find<HTMLDialogElement>('#restart-campaign-dialog')
  const repeat = find<HTMLDialogElement>('#repeat-campaign-dialog')
  const closeOrPause = () => scope instanceof HTMLDialogElement ? scope.close() : openPause()
  let scope: HTMLElement | undefined
  let phase = ''
  let neutral = false
  let padReady = false
  let padHeld = false
  let selection: HTMLButtonElement | undefined
  let intentional = false

  const buttons = () => [...scope?.querySelectorAll<HTMLButtonElement>('[data-expedition-action]') ?? []]
    .filter(button => !button.disabled && button.getClientRects().length > 0)

  function updateScope() {
    const nextPhase = !results.closest('[hidden]') && TERMINAL.has(results.dataset.phase ?? '') ? results.dataset.phase! : ''
    const dialog = nextPhase || restart.open || repeat.open
      ? [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1) : undefined
    const next = dialog ? dialog === restart || dialog === repeat ? dialog : undefined : nextPhase ? results : undefined
    if (next === scope && nextPhase === phase) return
    scope = next
    phase = nextPhase
    neutral = padReady = false
    selection = undefined
    if (!scope) return
    scope.dataset.input = 'release'
    scope.focus({ preventScroll: true })
  }

  function navigate(step: number) {
    const choices = buttons()
    const index = selection ? choices.indexOf(selection) : -1
    selection = index < 0 ? choices.at(step > 0 ? 0 : -1) : choices[(index + step + choices.length) % choices.length]
    selection?.focus({ preventScroll: true })
  }

  function confirm() {
    if (!selection || !buttons().includes(selection) || document.activeElement !== selection) return
    intentional = true
    try { selection.click() } finally { intentional = false }
  }

  window.addEventListener('keydown', event => {
    updateScope()
    if (!scope || event.altKey || event.ctrlKey || event.metaKey) return
    const direction = NAVIGATION[event.code]
    if (!direction && !['Enter', 'NumpadEnter', 'Space', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (!neutral || event.repeat || padHeld || controls.otherExpeditionKeysHeld(event.code) || scope.dataset.capturing === 'true') return
    if (direction) navigate(event.shiftKey && event.code === 'Tab' ? -1 : direction)
    else if (event.code === 'Enter' || event.code === 'NumpadEnter') confirm()
    else if (event.code === 'Escape') closeOrPause()
  }, { capture: true })

  for (const panel of [results, restart, repeat]) {
    panel.addEventListener('pointerdown', event => {
      const button = (event.target as Element).closest<HTMLButtonElement>('[data-expedition-action]')
      if (!button) return
      if (neutral && !padHeld && !controls.expeditionKeysHeld && buttons().includes(button)) selection = button
      else event.preventDefault()
    })
    panel.addEventListener('click', event => {
      const button = (event.target as Element).closest<HTMLButtonElement>('[data-expedition-action]')
      if (!button || (neutral && (intentional || !padHeld && !controls.expeditionKeysHeld && event.detail > 0 && selection === button))) return
      event.preventDefault()
      event.stopImmediatePropagation()
    }, { capture: true })
  }

  return () => {
    updateScope()
    if (!scope) return false
    const inputs = controls.pads.map(pad => controls.expeditionInput(pad))
    const combatPad = inputs.some(input => input.combat)
    const fighting = controls.expeditionKeysHeld || combatPad
    const active = inputs.some(input => input.held)
    padHeld = active || combatPad
    if (!neutral) {
      if (!fighting && !active) {
        neutral = padReady = true
        scope.dataset.input = 'ready'
      }
    } else if (!fighting && !active) padReady = true
    else if (padReady) {
      padReady = false
      if (!fighting && scope.dataset.capturing !== 'true') {
        const requested = inputs.filter(input => input.step || input.confirm || input.back)
        if (requested.length === 1) {
          const { step, confirm: accept, back } = requested[0]!
          if (step && !accept && !back) navigate(step)
          if (accept && !step && !back) confirm()
          if (back && !step && !accept) closeOrPause()
        }
      }
    }
    return true
  }
}
