import { ATTACKS, DIRECTIONS, MENU_ACTIONS, INTERACTION_ACTIONS, includeHatDiagonals, isActive, observeControl, type Action, type Binding, type Profile } from '../input/bindings.ts'
import { PAD_SLOTS, type Controls, type PadSlot } from '../input/controls.ts'
import { find } from './dom.ts'

type Group = keyof Profile
const ACTION_LABELS: Record<Action, string> = {
  up: 'arriba', right: 'derecha', down: 'abajo', left: 'izquierda', basic: 'ataque básico', special: 'ataque especial', pause: 'pausa', interact: 'interacción',
}

const GROUP_LABELS: Record<Group, string> = { dpad: 'cruceta', stick: 'joystick', attacks: 'ataques', menu: 'pausa', interaction: 'interacción' }

interface Calibration {
  index: number
  identity: string
  slot: PadSlot
  group: Group
  actions: readonly Action[]
  neutral: number[]
  bindings: Partial<Record<Action, Binding>>
  step: number
  wait: Binding | undefined
  waitingNeutral: boolean
}

function controlName(binding: Binding): string {
  if (binding.kind === 'button') return `B${binding.index}`
  if (binding.kind === 'axis') return `E${binding.index}${binding.sign > 0 ? '+' : '−'}`
  return `E${binding.index} (${binding.values[0]?.toFixed(2)})`
}

function deviceIdentity(pad: Gamepad): string {
  return `${pad.id}|${pad.mapping}|${pad.buttons.length}|${pad.axes.length}`
}

export function setupDiagnostics(controls: Controls, pause: (paused: boolean) => void): void {
  const dialog = find<HTMLDialogElement>('#diagnostics')
  const template = find<HTMLTemplateElement>('#diagnostic-card')
  const opener = find<HTMLButtonElement>('#open-diagnostics')
  const deviceStatus = find('#device-status')
  const container = find('#diagnostic-pads')
  let calibration: Calibration | undefined
  let settling: { index: number; binding: Binding } | undefined
  let deviceList = ''
  let timer: number | undefined

  const cards = PAD_SLOTS.map(slot => {
    const card = find<HTMLElement>('section', template.content).cloneNode(true) as HTMLElement
    const label = find('.pad-select', card)
    label.textContent = `Canal de calibración ${slot + 1}`
    const select = document.createElement('select')
    label.append(select)
    select.addEventListener('change', () => {
      cancelCalibration()
      controls.assign(slot, Number(select.value))
      for (const card of cards) card.status.textContent = ''
      draw()
    })

    const buttons = [...card.querySelectorAll<HTMLButtonElement>('button[data-calibrate], button[data-reset]')]
    const cancel = find<HTMLButtonElement>('button[data-cancel]', card)
    const status = find('.calibration-status', card)
    const signals = find('.signals', card)
    let signalCount = ''
    cancel.addEventListener('click', () => { cancelCalibration(); draw() })

    for (const button of buttons) {
      button.addEventListener('click', async () => {
        const pad = controls.pad(slot)
        if (!pad) return
        const group = button.dataset.calibrate as Group | undefined
        if (!group) {
          const saved = await controls.setProfile(slot, pad, {})
          status.textContent = saved ? 'Mapeo restablecido.' : 'Mapeo restablecido para esta sesión.'
          draw()
          return
        }
        calibration = {
          index: pad.index, identity: deviceIdentity(pad), slot, group,
          actions: group === 'attacks' ? ATTACKS : group === 'menu' ? MENU_ACTIONS : group === 'interaction' ? INTERACTION_ACTIONS : DIRECTIONS,
          neutral: [...pad.axes], bindings: {}, step: 0, wait: undefined, waitingNeutral: true,
        }
        prompt(calibration)
        draw()
        cancel.focus()
      })
    }

    container.append(card)
    return {
      select, status, buttons, cancel, info: find('.device-info', card),
      drawSignals(pad: Gamepad | undefined) {
        const count = pad ? `${pad.buttons.length}/${pad.axes.length}` : ''
        if (count !== signalCount) {
          const indicators = pad ? [
            ...pad.buttons.map((_, index) => `B${index}`),
            ...pad.axes.map((_, index) => `E${index}`),
          ] : []
          signals.replaceChildren(...indicators.map(name => {
            const item = document.createElement('span')
            item.className = 'signal'
            item.textContent = name
            return item
          }))
          signalCount = count
        }
        if (!pad) return
        const readings = [
          ...pad.buttons.map(button => ({ value: button.value, active: button.pressed || button.value >= 0.5 })),
          ...pad.axes.map(axis => ({ value: axis, active: Math.abs(axis) >= 0.5 && Math.abs(axis) <= 1 })),
        ]
        for (const [index, { value, active }] of readings.entries()) {
          const item = signals.children[index] as HTMLElement
          const label = index < pad.buttons.length ? `B${index}` : `E${index - pad.buttons.length}`
          item.textContent = `${label}  ${value.toFixed(2)}`
          item.classList.toggle('active', active)
        }
      },
    }
  })

  function cancelCalibration(): void {
    if (!calibration) return
    cards[calibration.slot]!.status.textContent = 'Configuración cancelada.'
    calibration = undefined
  }

  function prompt(current: Calibration): void {
    const action = current.actions[current.step]!
    const instruction = current.group === 'attacks' || current.group === 'menu' || current.group === 'interaction'
      ? `Pulsa el control para ${ACTION_LABELS[action]}.`
      : `Mueve ${current.group === 'stick' ? 'el joystick' : 'la cruceta'} hacia ${ACTION_LABELS[action]}.`
    cards[current.slot]!.status.textContent = `${current.step + 1}/${current.actions.length} · ${instruction}`
  }

  function capture(current: Calibration, pad: Gamepad): void {
    const status = cards[current.slot]!.status
    if (current.waitingNeutral) {
      if (observeControl(pad, current.neutral)) status.textContent = 'Suelta los controles para empezar.'
      else {
        current.waitingNeutral = false
        prompt(current)
      }
      return
    }
    if (current.wait) {
      if (!isActive(pad, current.wait)) {
        current.wait = undefined
        prompt(current)
      }
      return
    }
    const binding = observeControl(pad, current.neutral)
    if (!binding) return
    if (Object.values(current.bindings).some(existing => controlName(existing) === controlName(binding))) {
      current.wait = binding
      status.textContent = 'Ese control ya está asignado en este grupo. Suéltalo y prueba otro.'
      return
    }
    current.bindings[current.actions[current.step]!] = binding
    current.step++
    if (current.step < current.actions.length) {
      current.wait = binding
      status.textContent = `Detectado ${controlName(binding)}. Suelta el control para continuar.`
      return
    }

    const profile = { ...controls.profile(current.slot, pad) }
    if (current.group === 'attacks') profile.attacks = current.bindings as NonNullable<Profile['attacks']>
    else if (current.group === 'menu') profile.menu = { pause: binding }
    else if (current.group === 'interaction') profile.interaction = { interact: binding }
    else profile[current.group] = includeHatDiagonals(current.bindings as NonNullable<Profile['dpad']>)

    const description = current.actions.map(action => `${ACTION_LABELS[action]} ${controlName(current.bindings[action]!)}`).join(' · ')
    calibration = undefined
    settling = { index: pad.index, binding }
    void controls.setProfile(current.slot, pad, profile).then(saved => {
      status.textContent = `${GROUP_LABELS[current.group]} · ${description}. ${saved ? 'Guardado.' : 'Activo para esta sesión.'}`
    })
  }

  function draw(): void {
    controls.poll()
    const pads = controls.pads
    if (settling) {
      const current = pads.find(pad => pad.index === settling?.index)
      if (!current || !isActive(current, settling.binding)) settling = undefined
    }
    const signature = JSON.stringify(pads.map(pad => [pad.index, deviceIdentity(pad)]))
    const status = !controls.gamepadsAvailable ? 'Este navegador o contexto no permite acceder a los mandos.'
      : pads.length === 0 ? 'Ningún mando detectado.'
      : `${pads.length} ${pads.length === 1 ? 'mando detectado' : 'mandos detectados'}. Selecciona el dispositivo que quieras calibrar.`
    if (deviceStatus.textContent !== status) deviceStatus.textContent = status

    if (calibration) {
      const pad = controls.pad(calibration.slot)
      if (pad?.index === calibration.index && deviceIdentity(pad) === calibration.identity) capture(calibration, pad)
      else cancelCalibration()
    }

    for (const slot of PAD_SLOTS) {
      const card = cards[slot]!
      const pad = controls.pad(slot)
      if (signature !== deviceList) {
        const options = pads.map(device => new Option(`#${device.index} · ${device.id || 'Mando'}`, String(device.index)))
        const placeholder = new Option('Sin conectar', '')
        placeholder.disabled = true
        card.select.replaceChildren(placeholder, ...options)
      }
      const value = pad ? String(pad.index) : ''
      if (card.select.value !== value) card.select.value = value
      card.select.disabled = pads.length === 0 || calibration !== undefined
      const info = pad ? `${pad.mapping === 'standard' ? 'Mapeo estándar' : 'Mapeo no estándar'} · ${pad.buttons.length} botones · ${pad.axes.length} ejes`
        : 'A la espera de un dispositivo.'
      if (card.info.textContent !== info) card.info.textContent = info
      card.drawSignals(pad)
      for (const button of card.buttons) button.disabled = !pad || calibration !== undefined
      card.cancel.hidden = calibration?.slot !== slot
    }

    dialog.dataset.capturing = String(calibration !== undefined || settling !== undefined)
    deviceList = signature
  }

  opener.addEventListener('click', () => {
    pause(true)
    dialog.showModal()
    draw()
    timer = window.setInterval(draw, 65)
  })
  dialog.addEventListener('cancel', event => {
    if (!calibration) return
    event.preventDefault()
    cancelCalibration()
    draw()
    find('button[type=submit]', dialog).focus()
  })
  dialog.addEventListener('close', () => {
    window.clearInterval(timer)
    cancelCalibration()
    settling = undefined
    pause(false)
    opener.focus({ preventScroll: true })
  })
}
