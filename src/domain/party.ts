import type { Character, DevicePreference } from './roster.ts'

export type Device = { kind: 'keyboard' } | { kind: 'pad'; index: number; fingerprint: string }

export type GameMode = 'arena' | 'forest' | 'dungeon' | 'laboratory'

export interface Participant {
  character: Character
  device: Device
}

export const KEYBOARD: Device = { kind: 'keyboard' }
export const deviceKey = (device: Device) => device.kind === 'keyboard' ? 'keyboard' : `pad-${device.index}`
export const partyKey = (ids: readonly string[]) => ids.join('/')

export function validParty(participants: readonly Participant[]): boolean {
  return participants.length >= 1 && participants.length <= 3 &&
    new Set(participants.map(({ character }) => character.id)).size === participants.length &&
    new Set(participants.map(({ device }) => deviceKey(device))).size === participants.length
}

export function matchesDevice(preference: DevicePreference | undefined, device: Device): boolean {
  return preference?.kind === 'keyboard' && device.kind === 'keyboard' ||
    preference?.kind === 'pad' && device.kind === 'pad' && preference.fingerprint === device.fingerprint
}
