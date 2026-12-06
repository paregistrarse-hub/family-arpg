import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { includeHatDiagonals, observeControl, parseProfile, readPad, type Binding, type RawPad } from '../src/input/bindings.ts'

const raw = (axes: number[], ...pressed: number[]): RawPad => ({
  axes,
  buttons: Array.from({ length: 17 }, (_, index) => ({ pressed: pressed.includes(index), value: Number(pressed.includes(index)) })),
})

test('lee diagonales, ambos ataques y la zona muerta del mapeo estándar', () => {
  assert.deepEqual(readPad(raw([0.1, -0.2]), {}, true), { x: 0, y: 0, basic: false, special: false })
  assert.deepEqual(readPad(raw([0, 0], 12, 15, 0), {}, true), { x: 1, y: -1, basic: true, special: false })
  assert.deepEqual(readPad(raw([-0.8, 0.9], 2), {}, true), { x: -1, y: 1, basic: false, special: true })
  assert.deepEqual(readPad(raw([0, 0], 1), {}, true), { x: 0, y: 0, basic: false, special: true })
  assert.deepEqual(readPad(raw([-0.8, 0.9], 0), {}, false), { x: 0, y: 0, basic: false, special: false })
})

test('detecta botones, ejes invertidos y una cruceta combinada no estándar', () => {
  const hat = (position: number): Binding => ({ kind: 'hat', index: 2, values: [position / 3.5 - 1] })
  assert.deepEqual(observeControl(raw([0, 0, 3.29], 5), [0, 0, 3.29]), { kind: 'button', index: 5 })
  assert.deepEqual(observeControl(raw([0, -0.85, 3.29]), [0, 0, 3.29]), { kind: 'axis', index: 1, neutral: 0, sign: -1 })
  assert.deepEqual(observeControl(raw([0, 0, -1]), [0, 0, 3.29]), hat(0))
  const profiles = [
    { dpad: includeHatDiagonals({ up: hat(0), right: hat(2), down: hat(4), left: hat(6) }), diagonal: 1 },
    { dpad: includeHatDiagonals({ up: hat(2), right: hat(0), down: hat(6), left: hat(4) }), diagonal: 1 },
    { dpad: includeHatDiagonals({ up: hat(6), right: hat(0), down: hat(2), left: hat(4) }), diagonal: 7 },
  ]
  for (const { dpad, diagonal } of profiles) {
    const profile = parseProfile(JSON.parse(JSON.stringify({ dpad })))
    assert.deepEqual(readPad(raw([0, 0, 3.29]), profile, false), { x: 0, y: 0, basic: false, special: false })
    assert.deepEqual(readPad(raw([0, 0, diagonal / 3.5 - 1]), profile, false), { x: 1, y: -1, basic: false, special: false })
  }
})

test('ignora asignaciones de guardado incompletas o inválidas', () => {
  const profile = parseProfile({
    dpad: { up: { kind: 'button', index: 7 } },
    attacks: { basic: { kind: 'button', index: -1 }, special: { kind: 'button', index: 3 } },
  })
  assert.equal(profile.dpad, undefined)
  assert.equal(profile.attacks, undefined)
})
