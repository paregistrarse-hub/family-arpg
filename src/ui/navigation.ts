import { sound } from '../audio/game-audio.ts'
import { expeditionChoice } from './expedition-choice.ts'
import type { Controls } from '../input/controls.ts'

type NavigationAction = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'pause'

const KEY_ACTIONS: Record<string, NavigationAction> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'back',
}

export function setupNavigation(
  controls: Controls, playing: () => boolean, goBack: () => void, openPause: () => void,
): void {
  const handleExpedition = expeditionChoice(controls, openPause)
  let last: NavigationAction | undefined
  let repeatAfter = 0
  let afterExpedition = false
  const activeDialog = () => [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1)

  function visibleControls(): HTMLElement[] {
    const scope = activeDialog() ?? document
    return [...scope.querySelectorAll<HTMLElement>('button, select, input, textarea, summary, [data-menu-focus]')]
      .filter(el => !el.matches(':disabled') && !el.closest('[inert]') && el.getClientRects().length > 0)
  }

  function dispatch(action: NavigationAction): void {
    const dialog = activeDialog()
    if (dialog?.dataset.capturing === 'true') return
    if (!dialog && playing()) {
      if (action === 'pause' || action === 'back') openPause()
      return
    }
    const focus = document.activeElement
    if (action === 'back' || action === 'pause') {
      sound('ui-back', { gain: .32 })
      if (dialog) dialog.close()
      else goBack()
      return
    }
    if (action === 'confirm') {
      if (focus instanceof HTMLElement && focus.matches('button, summary, input[type=file], input[type=checkbox], [data-menu-focus]')) focus.click()
      else if (focus instanceof HTMLInputElement && focus.dataset.keyboard) {
        document.querySelector<HTMLButtonElement>(focus.dataset.keyboard)?.click()
      }
      return
    }

    if (dialog?.dispatchEvent(new CustomEvent('inventory-navigation', { cancelable: true, detail: action })) === false) return
    const portalGrid = focus?.closest('[data-portal-grid]')
    if (portalGrid && (action === 'up' || action === 'down')) {
      const portals = [...portalGrid.querySelectorAll<HTMLButtonElement>('[data-portal]')]
      const vertical = portals[portals.indexOf(focus as HTMLButtonElement) + (action === 'down' ? 3 : -3)]
      if (vertical) { vertical.focus(); return }
    }
    const elements = visibleControls()
    if (focus instanceof HTMLInputElement && focus.type === 'range' && (action === 'left' || action === 'right')) {
      focus.stepUp(action === 'right' ? 5 : -5)
      focus.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    if (focus instanceof HTMLSelectElement && (action === 'left' || action === 'right')) {
      const step = action === 'right' ? 1 : -1
      for (let index = focus.selectedIndex + step; index >= 0 && index < focus.options.length; index += step) {
        if (focus.options[index]?.disabled) continue
        focus.selectedIndex = index
        focus.dispatchEvent(new Event('change', { bubbles: true }))
        break
      }
      return
    }
    const index = elements.indexOf(focus as HTMLElement)
    const step = action === 'up' || action === 'left' ? -1 : 1
    elements[index < 0 ? 0 : (index + step + elements.length) % elements.length]?.focus()
  }

  window.addEventListener('keydown', event => {
    const action = KEY_ACTIONS[event.code]
    if (!action || event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target
    const dialog = activeDialog()
    if (action === 'back' && dialog) { sound('ui-back', { gain: .32 }); return } // Escape keeps the browser’s native dialog behavior.
    if (action !== 'back' && (playing() && !dialog ||
        target instanceof HTMLElement && target.matches('input, textarea, select'))) return
    event.preventDefault()
    dispatch(action)
  })

  function tick(time: number): void {
    controls.poll()
    if (handleExpedition()) {
      last = undefined
      afterExpedition = true
      requestAnimationFrame(tick)
      return
    }
    const actions = controls.pads.map(pad => controls.menuInput(pad))
    if (afterExpedition) {
      afterExpedition = actions.some(input => Boolean(input.x || input.y || input.pause || input.confirm || input.back))
      requestAnimationFrame(tick)
      return
    }
    const direction = actions.find(input => input.x || input.y)
    const dialog = activeDialog()
    const action = actions.some(input => input.pause) ? 'pause'
      : (!playing() || dialog) && actions.some(input => input.back) ? 'back'
      : actions.some(input => input.confirm) ? 'confirm'
      : direction?.y ? (direction.y < 0 ? 'up' : 'down')
      : direction?.x ? (direction.x < 0 ? 'left' : 'right') : undefined
    if (action && (action !== last || time >= repeatAfter && ['up', 'down', 'left', 'right'].includes(action))) {
      repeatAfter = time + (action === last ? 145 : 310)
      dispatch(action)
    }
    last = action
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
