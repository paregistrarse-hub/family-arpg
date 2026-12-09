import type { Device } from '../domain/party.ts'

type PadDevice = Extract<Device, { kind: 'pad' }>
export type RecoveryPad = PadDevice & { pressed: boolean }

// Browsers identify a port index and a model, not an individual USB controller.
// Never attach an unclaimed port to a player until somebody identifies it with
// a fresh button press. A held button while connecting is not confirmation.
export class PadRecovery {
  readonly devices: Device[]
  private missing = new Set<number>()
  private armed = new Map<number, string>()
  private releasing?: number

  constructor(devices: readonly Device[]) { this.devices = [...devices] }

  lose(index: number): void {
    this.armed.delete(index)
    this.devices.forEach((device, player) => {
      if (device.kind !== 'pad' || device.index !== index) return
      if (!this.missing.has(player)) this.armed.clear()
      this.missing.add(player)
    })
  }

  get waitingPlayer(): number | undefined { return this.missing.values().next().value }
  get waitingRelease(): boolean { return this.releasing !== undefined }
  get pending(): boolean { return this.missing.size > 0 || this.waitingRelease }

  poll(pads: readonly RecoveryPad[], replacement: (player: number, pad: RecoveryPad) => boolean = () => false):
    { player: number; index: number } | undefined {
    for (const [player, device] of this.devices.entries()) {
      if (device.kind === 'pad' && !pads.some(pad => pad.index === device.index && pad.fingerprint === device.fingerprint)) {
        if (!this.missing.has(player)) this.armed.clear()
        this.missing.add(player)
      }
    }
    if (this.releasing !== undefined) {
      if (!pads.some(pad => pad.index === this.releasing && pad.pressed)) {
        this.releasing = undefined
        this.armed.clear()
      }
      return
    }

    const player = this.waitingPlayer
    const device = player === undefined ? undefined : this.devices[player]
    if (player === undefined || device?.kind !== 'pad') return
    const used = new Set(this.devices.flatMap((bound, i) => bound.kind === 'pad' && !this.missing.has(i) ? [bound.index] : []))
    const candidates = pads.filter(pad => !used.has(pad.index) &&
      (pad.fingerprint === device.fingerprint || replacement(player, pad)))
    const fresh = candidates.filter(pad => pad.pressed && this.armed.get(pad.index) === pad.fingerprint)
    this.armed = new Map(candidates.filter(pad => !pad.pressed).map(pad => [pad.index, pad.fingerprint]))
    if (fresh.length !== 1 || candidates.filter(pad => pad.pressed).length !== 1) return
    const pad = fresh[0]!
    this.devices[player] = { kind: 'pad', index: pad.index, fingerprint: pad.fingerprint }
    this.missing.delete(player)
    this.releasing = pad.index
    this.armed.clear()
    return { player, index: pad.index }
  }
}
