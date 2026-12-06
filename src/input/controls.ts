import { isRecord, readLocal, writeLocal } from '../storage.ts'
import { parseProfile, readPad, type Profile } from './bindings.ts'

const KEY = 'family-arpg.controls.v1'
const KEY_CODES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyJ', 'KeyK'])
const EMPTY = { x: 0, y: 0, basic: false, special: false }
export type Command = typeof EMPTY
export type PadSlot = 0 | 1
export const PAD_SLOTS = [0, 1] as const

export class Controls {
  private keys = new Set<string>()
  private slots: [number | undefined, number | undefined] = [undefined, undefined]
  private connected = new Map<number, Gamepad>()
  private profiles: [Map<string, Profile>, Map<string, Profile>] = [new Map(), new Map()]
  private suspended = false
  gamepadsAvailable = typeof navigator.getGamepads === 'function'

  constructor() {
    const saved = readLocal(KEY)
    if (isRecord(saved) && saved.version === 1 && Array.isArray(saved.profiles)) {
      for (const slot of PAD_SLOTS) {
        const entries: unknown = saved.profiles[slot]
        if (!Array.isArray(entries)) continue
        for (const entry of entries) {
          if (Array.isArray(entry) && typeof entry[0] === 'string') {
            this.profiles[slot].set(entry[0], parseProfile(entry[1]))
          }
        }
      }
    }

    window.addEventListener('keydown', event => {
      if (this.suspended || !KEY_CODES.has(event.code) || event.altKey || event.ctrlKey || event.metaKey ||
          (event.target instanceof HTMLElement && event.target.closest('button, input, select, textarea, a'))) return
      event.preventDefault()
      this.keys.add(event.code)
    })
    window.addEventListener('keyup', event => this.keys.delete(event.code))
    window.addEventListener('blur', () => this.keys.clear())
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
  }

  get pads(): Gamepad[] {
    return [...this.connected.values()]
  }

  pad(slot: PadSlot): Gamepad | undefined {
    const index = this.slots[slot]
    return index === undefined ? undefined : this.connected.get(index)
  }

  assign(slot: PadSlot, index: number): void {
    if (!this.connected.has(index) || this.slots[slot] === index) return
    const other = slot === 0 ? 1 : 0
    if (this.slots[other] === index) this.slots[other] = this.slots[slot]
    this.slots[slot] = index
  }

  private fingerprint(pad: Gamepad): string {
    return JSON.stringify([pad.id, pad.mapping, pad.buttons.length, pad.axes.length])
  }

  profile(slot: PadSlot, pad: Gamepad): Profile {
    return this.profiles[slot].get(this.fingerprint(pad)) ?? {}
  }

  setProfile(slot: PadSlot, pad: Gamepad, profile: Profile): boolean {
    this.profiles[slot].set(this.fingerprint(pad), profile)
    return writeLocal(KEY, { version: 1, profiles: this.profiles.map(profiles => [...profiles]) })
  }

  commands(): [Command, Command, Command] {
    if (this.suspended) return [EMPTY, EMPTY, EMPTY]

    const pressed = (first: string, second: string) => this.keys.has(first) || this.keys.has(second)
    const keyboard = {
      x: Number(pressed('KeyD', 'ArrowRight')) - Number(pressed('KeyA', 'ArrowLeft')),
      y: Number(pressed('KeyS', 'ArrowDown')) - Number(pressed('KeyW', 'ArrowUp')),
      basic: this.keys.has('KeyJ'),
      special: this.keys.has('KeyK'),
    }
    const command = (slot: PadSlot) => {
      const pad = this.pad(slot)
      return pad ? readPad(pad, this.profile(slot, pad), pad.mapping === 'standard') : EMPTY
    }
    return [keyboard, command(0), command(1)]
  }
}
