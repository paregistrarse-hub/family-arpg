import { KEYBOARD, type Device } from '../domain/party.ts'
import type { Calibrations } from '../persistence/schema.ts'
import { isActive, readInteraction, readPad, type Profile } from './bindings.ts'

const KEY_CODES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyJ', 'KeyK', 'KeyE'])
const EXPEDITION_KEYS = new Set([...KEY_CODES, 'Enter', 'NumpadEnter', 'Space', 'Tab', 'Escape'])
const EMPTY = { x: 0, y: 0, basic: false, special: false, interact: false }
export type Command = typeof EMPTY
export type PadSlot = 0 | 1
export const PAD_SLOTS = [0, 1] as const

export class Controls {
  private keys = new Set<string>()
  private physicalKeys = new Set<string>()
  private slots: [number | undefined, number | undefined] = [undefined, undefined]
  private connected = new Map<number, Gamepad>()
  private padObservers = new Set<() => void>()
  private profiles: [Map<string, Profile>, Map<string, Profile>] = [new Map(), new Map()]
  private suspended = true
  gamepadsAvailable = typeof navigator.getGamepads === 'function'

  constructor(calibrations: Calibrations, private save: (calibrations: Calibrations) => Promise<boolean>) {
    this.restore(calibrations)

    window.addEventListener('keydown', event => {
      if (EXPEDITION_KEYS.has(event.code)) this.physicalKeys.add(event.code)
    }, { capture: true })
    window.addEventListener('keyup', event => this.physicalKeys.delete(event.code), { capture: true })
    window.addEventListener('keydown', event => {
      if (this.suspended || !KEY_CODES.has(event.code) || event.altKey || event.ctrlKey || event.metaKey ||
          (event.target instanceof HTMLElement && event.target.closest('button, input, select, textarea, a'))) return
      event.preventDefault()
      this.keys.add(event.code)
    })
    window.addEventListener('keyup', event => this.keys.delete(event.code))
    window.addEventListener('blur', () => { this.keys.clear(); this.physicalKeys.clear() })
  }

  restore(calibrations: Calibrations): void {
    this.profiles = [new Map(calibrations[0]), new Map(calibrations[1])]
  }

  suspend(suspended: boolean): void {
    this.suspended = suspended
    this.keys.clear()
  }

  poll(): void {
    let devices: readonly (Gamepad | null)[] = []
    try {
      devices = navigator.getGamepads?.() ?? []
      this.gamepadsAvailable = typeof navigator.getGamepads === 'function'
    } catch {
      this.gamepadsAvailable = false
    }
    this.connected.clear()
    for (const pad of devices) {
      if (pad?.connected) this.connected.set(pad.index, pad)
    }
    for (const slot of PAD_SLOTS) {
      const index = this.slots[slot]
      if (index !== undefined && !this.connected.has(index)) this.slots[slot] = undefined
    }
    for (const slot of PAD_SLOTS) {
      if (this.slots[slot] === undefined) {
        this.slots[slot] = [...this.connected.keys()].find(index => !this.slots.includes(index))
      }
    }
    for (const observer of this.padObservers) observer()
  }

  observePads(observer: () => void): void {
    this.padObservers.add(observer)
  }

  get pads(): Gamepad[] {
    return [...this.connected.values()]
  }

  pad(slot: PadSlot): Gamepad | undefined {
    const index = this.slots[slot]
    return index === undefined ? undefined : this.connected.get(index)
  }

  slotForPort(index: number): PadSlot | undefined {
    return PAD_SLOTS.find(slot => this.slots[slot] === index)
  }

  assign(slot: PadSlot, index: number): void {
    if (!this.connected.has(index) || this.slots[slot] === index) return
    const other = slot === 0 ? 1 : 0
    if (this.slots[other] === index) this.slots[other] = this.slots[slot]
    this.slots[slot] = index
  }

  fingerprint(pad: Gamepad): string {
    return JSON.stringify([pad.id, pad.mapping, pad.buttons.length, pad.axes.length])
  }

  profile(slot: PadSlot, pad: Gamepad): Profile {
    return this.profiles[slot].get(this.fingerprint(pad)) ?? {}
  }

  setProfile(slot: PadSlot, pad: Gamepad, profile: Profile): Promise<boolean> {
    this.profiles[slot].set(this.fingerprint(pad), profile)
    return this.save([[...this.profiles[0]], [...this.profiles[1]]])
  }

  get devices(): Device[] {
    return [KEYBOARD, ...this.pads.map(pad => ({
      kind: 'pad' as const, index: pad.index, fingerprint: this.fingerprint(pad),
    }))]
  }

  connectedPad(device: Device): Gamepad | undefined {
    if (device.kind !== 'pad') return
    const pad = this.connected.get(device.index)
    return pad && this.fingerprint(pad) === device.fingerprint ? pad : undefined
  }

  deviceProfile(pad: Gamepad): Profile {
    const key = this.fingerprint(pad)
    const slot = PAD_SLOTS.find(slot => this.slots[slot] === pad.index)
    if (slot !== undefined) return this.profiles[slot].get(key) ?? {}
    return this.profiles[0].get(key) ?? this.profiles[1].get(key) ?? {}
  }

  command(device: Device | undefined): Command {
    if (this.suspended || !device) return EMPTY
    if (device.kind === 'pad') {
      const pad = this.connectedPad(device)
      if (!pad) return EMPTY
      const profile = this.deviceProfile(pad)
      const standard = pad.mapping === 'standard'
      return { ...readPad(pad, profile, standard), interact: readInteraction(pad, profile, standard) }
    }
    const pressed = (first: string, second: string) => this.keys.has(first) || this.keys.has(second)
    return {
      x: Number(pressed('KeyD', 'ArrowRight')) - Number(pressed('KeyA', 'ArrowLeft')),
      y: Number(pressed('KeyS', 'ArrowDown')) - Number(pressed('KeyW', 'ArrowUp')),
      basic: this.keys.has('KeyJ'),
      special: this.keys.has('KeyK'),
      interact: this.keys.has('KeyE'),
    }
  }

  get expeditionKeysHeld(): boolean { return this.physicalKeys.size > 0 }

  otherExpeditionKeysHeld(current: string): boolean {
    return this.physicalKeys.size > Number(this.physicalKeys.has(current))
  }

  expeditionInput(pad: Gamepad) {
    const profile = this.deviceProfile(pad)
    const standard = pad.mapping === 'standard'
    const { x, y, basic, special } = readPad(pad, profile, standard)
    const button = (index: number) => isActive(pad, { kind: 'button', index })
    const dpad = profile.dpad
    const direction = (side: 'up' | 'left' | 'down' | 'right', index: number) =>
      dpad ? isActive(pad, dpad[side]) : standard && button(index)
    const forward = direction('down', 13) || direction('right', 15) || standard && button(5)
    const backward = direction('up', 12) || direction('left', 14) || standard && button(4)
    const step = Number(forward) - Number(backward)
    const confirm = profile.menu ? isActive(pad, profile.menu.pause) : button(9)
    const back = standard && button(8)
    const analog = profile.stick ? Object.values(profile.stick).some(binding => isActive(pad, binding)) :
      standard && pad.axes.slice(0, 2).some(axis => Math.abs(axis) >= 0.5)
    const combat = Boolean(basic || special || readInteraction(pad, profile, standard) || analog || (x || y) && !step)
    return { step, confirm, back, combat, held: Boolean(forward || backward || confirm || back) }
  }

  menuInput(pad: Gamepad) {
    const profile = this.deviceProfile(pad)
    const standard = pad.mapping === 'standard'
    const { x, y, basic, special } = readPad(pad, profile, standard)
    const back = profile.attacks ? special : standard && isActive(pad, { kind: 'button', index: 1 })
    const pause = profile.menu ? isActive(pad, profile.menu.pause) : standard && isActive(pad, { kind: 'button', index: 9 })
    return { x, y, confirm: basic, back, pause }
  }
}
