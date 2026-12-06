import { isRecord } from '../storage.ts'

export const DIRECTIONS = ['up', 'right', 'down', 'left'] as const
export const ATTACKS = ['basic', 'special'] as const
export const MENU_ACTIONS = ['pause'] as const
export const INTERACTION_ACTIONS = ['interact'] as const
export const ACTIONS = [...DIRECTIONS, ...ATTACKS, ...MENU_ACTIONS, ...INTERACTION_ACTIONS] as const

export type Direction = typeof DIRECTIONS[number]
export type Action = typeof ACTIONS[number]

export interface RawPad {
  buttons: readonly { pressed: boolean; value: number }[]
  axes: readonly number[]
}

export type Binding =
  | { kind: 'button'; index: number }
  | { kind: 'axis'; index: number; sign: 1 | -1; neutral: number }
  | { kind: 'hat'; index: number; values: number[] }

type DirectionBindings = Record<Direction, Binding>
type AttackBindings = Record<typeof ATTACKS[number], Binding>

export interface Profile {
  dpad?: DirectionBindings
  stick?: DirectionBindings
  attacks?: AttackBindings
  interaction?: Record<typeof INTERACTION_ACTIONS[number], Binding>
  menu?: Record<typeof MENU_ACTIONS[number], Binding>
}

export const AXIS_THRESHOLD = 0.5

export function isActive(pad: RawPad, binding: Binding): boolean {
  if (binding.kind === 'button') {
    const button = pad.buttons[binding.index]
    return !!button && (button.pressed || button.value >= AXIS_THRESHOLD)
  }

  const value = pad.axes[binding.index]
  if (value === undefined) return false
  if (binding.kind === 'hat') return binding.values.some(position => Math.abs(value - position) < 0.07)
  return (value - binding.neutral) * binding.sign >= AXIS_THRESHOLD
}

export function observeControl(pad: RawPad, neutral: readonly number[]): Binding | undefined {
  const button = pad.buttons.findIndex(button => button.pressed || button.value >= AXIS_THRESHOLD)
  if (button >= 0) return { kind: 'button', index: button }
  const axes = pad.axes.map((value, index) => ({ index, value, rest: neutral[index] ?? 0 }))
  const moved = axes.filter(({ value, rest }) => Math.abs(value - rest) >= 0.12 && Math.abs(value) <= 1.01)
  // Prefer movement proportional to its range, then use a discrete position for a POV hat.
  const analog = moved.reduce<typeof moved[number] | undefined>((largest, axis) =>
    !largest || Math.abs(axis.value - axis.rest) > Math.abs(largest.value - largest.rest) ? axis : largest,
  undefined)
  if (analog && Math.abs(analog.rest) <= 0.35 && Math.abs(analog.value - analog.rest) >= 0.65) {
    return { kind: 'axis', index: analog.index, neutral: analog.rest, sign: analog.value > analog.rest ? 1 : -1 }
  }
  const hat = moved.find(axis => Math.abs(axis.rest) > 0.35)
  if (hat) return { kind: 'hat', index: hat.index, values: [hat.value] }
}

export function includeHatDiagonals(bindings: DirectionBindings): DirectionBindings {
  const [up, right, down, left] = DIRECTIONS.map(direction => bindings[direction])
  if (up?.kind !== 'hat' || right?.kind !== 'hat' || down?.kind !== 'hat' || left?.kind !== 'hat' ||
      ![right, down, left].every(binding => binding.index === up.index)) return bindings

  const cardinals = [up, right, down, left]
  // Combined POV axes commonly report eight equally spaced values between -1 and 1.
  const positions = cardinals.map(binding => Math.round(((binding.values[0] ?? 2) + 1) * 3.5))
  const [first, second] = positions
  const step = ((second ?? 0) - (first ?? 0) + 8) % 8
  if ((step !== 2 && step !== 6) ||
      !positions.every((value, index) => value === ((first ?? 0) + index * step) % 8 &&
        Math.abs((cardinals[index]?.values[0] ?? 2) - (value / 3.5 - 1)) < 0.07)) return bindings

  const diagonal = step === 2 ? 1 : -1
  return Object.fromEntries(DIRECTIONS.map((direction, index) => {
    const position = positions[index]!
    const values = [position, (position + diagonal + 8) % 8, (position - diagonal + 8) % 8]
      .map(value => value / 3.5 - 1)
    return [direction, { kind: 'hat', index: up.index, values }]
  })) as DirectionBindings
}

function isBinding(value: unknown): value is Binding {
  if (!isRecord(value) || typeof value.index !== 'number' ||
      !Number.isInteger(value.index) || value.index < 0) return false
  if (value.kind === 'button') return true
  if (value.kind === 'axis') {
    return (value.sign === 1 || value.sign === -1) &&
      typeof value.neutral === 'number' && Math.abs(value.neutral) <= 1
  }
  return value.kind === 'hat' && Array.isArray(value.values) && value.values.length >= 1 &&
    value.values.length <= 3 && value.values.every(axis => typeof axis === 'number' && Math.abs(axis) <= 1.01)
}

function hasBindings<Key extends Action>(value: unknown, actions: readonly Key[]): value is Record<Key, Binding> {
  return isRecord(value) && actions.every(action => isBinding(value[action]))
}

export function parseProfile(value: unknown): Profile {
  if (!isRecord(value)) return {}
  return {
    dpad: hasBindings(value.dpad, DIRECTIONS) ? value.dpad : undefined,
    stick: hasBindings(value.stick, DIRECTIONS) ? value.stick : undefined,
    attacks: hasBindings(value.attacks, ATTACKS) ? value.attacks : undefined,
    interaction: hasBindings(value.interaction, INTERACTION_ACTIONS) ? value.interaction : undefined,
    menu: hasBindings(value.menu, MENU_ACTIONS) ? value.menu : undefined,
  }
}

function button(index: number): Binding {
  return { kind: 'button', index }
}

const STANDARD_DPAD: DirectionBindings = { up: button(12), right: button(15), down: button(13), left: button(14) }
const STANDARD_ATTACKS: AttackBindings = { basic: button(0), special: button(1) }

export function readPad(pad: RawPad, profile: Profile, standard: boolean) {
  function pressed(action: Direction, axis: number, sign: 1 | -1): boolean {
    const dpad = profile.dpad ?? (standard ? STANDARD_DPAD : undefined)
    const stick = profile.stick?.[action] ?? (standard ? { kind: 'axis', index: axis, neutral: 0, sign } as const : undefined)
    return (dpad !== undefined && isActive(pad, dpad[action])) || (stick !== undefined && isActive(pad, stick))
  }

  const attacks = profile.attacks ?? (standard ? STANDARD_ATTACKS : undefined)
  return {
    x: Number(pressed('right', 0, 1)) - Number(pressed('left', 0, -1)),
    y: Number(pressed('down', 1, 1)) - Number(pressed('up', 1, -1)),
    basic: !!attacks && isActive(pad, attacks.basic),
    special: (!!attacks && isActive(pad, attacks.special)) ||
      (standard && !profile.attacks && isActive(pad, button(2))),
  }
}


export function readInteraction(pad: RawPad, profile: Profile, standard: boolean): boolean {
  return profile.interaction ? isActive(pad, profile.interaction.interact) : standard && isActive(pad, button(3))
}
