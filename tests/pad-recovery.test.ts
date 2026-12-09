import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { KEYBOARD } from '../src/domain/party.ts'
import { PadRecovery, type RecoveryPad } from '../src/input/pad-recovery.ts'

const pad = (index: number, pressed = false, fingerprint = 'identical-usb'): RecoveryPad =>
  ({ kind: 'pad', index, fingerprint, pressed })

test('recupera un mando en otro índice con una pulsación fresca y sin usurpar el de otro jugador', () => {
  const recover = new PadRecovery([pad(0), KEYBOARD, pad(1)])
  recover.poll([pad(1), pad(2, true)])
  assert.equal(recover.waitingPlayer, 0)
  assert.equal(recover.poll([pad(1, true), pad(2, true)]), undefined)
  assert.equal(recover.pending, true)
  assert.equal(recover.poll([pad(1), pad(2)]), undefined)
  assert.deepEqual(recover.poll([pad(1), pad(2, true)]), { player: 0, index: 2 })
  assert.equal(recover.waitingRelease, true)
  recover.poll([pad(1), pad(2, true)])
  assert.equal(recover.pending, true)
  recover.poll([pad(1), pad(2)])
  assert.equal(recover.pending, false)
  assert.deepEqual(recover.devices.map(device => device.kind === 'pad' ? device.index : device.kind), [2, 'keyboard', 1])
})

test('dos mandos iguales no se reasignan al pulsar a la vez ni por el orden de reconexión', () => {
  const recover = new PadRecovery([pad(0), pad(1)])
  recover.poll([])
  recover.poll([pad(2), pad(3)])
  assert.equal(recover.poll([pad(2, true), pad(3, true)]), undefined)
  recover.poll([pad(2), pad(3)])
  assert.deepEqual(recover.poll([pad(2), pad(3, true)]), { player: 0, index: 3 })
  recover.poll([pad(2), pad(3)])
  assert.equal(recover.waitingPlayer, 1)
  recover.poll([pad(2), pad(3)])
  assert.deepEqual(recover.poll([pad(2, true), pad(3)]), { player: 1, index: 2 })
  recover.poll([pad(2), pad(3)])
  assert.equal(recover.pending, false)
})

test('también pide identificación en el índice original y acepta solo sustitutos compatibles', () => {
  const recover = new PadRecovery([pad(0)])
  recover.lose(0)
  recover.poll([pad(0)])
  assert.equal(recover.pending, true)
  recover.poll([pad(0, true)])
  recover.poll([pad(0)])
  assert.equal(recover.pending, false)
  recover.poll([pad(0, false, 'different-device')])
  recover.poll([pad(0, true, 'different-device')])
  assert.equal(recover.pending, true)
  const supported = () => true
  recover.poll([pad(4, false, 'replacement')], supported)
  assert.deepEqual(recover.poll([pad(4, true, 'replacement')], supported), { player: 0, index: 4 })
  recover.poll([pad(4, false, 'replacement')], supported)
  assert.equal(recover.pending, false)
})

test('un modelo nuevo no hereda la pulsación armada del dispositivo del mismo puerto', () => {
  const recover = new PadRecovery([pad(0)])
  const supported = () => true
  recover.poll([pad(2)], supported)
  assert.equal(recover.poll([pad(2, true, 'new-model')], supported), undefined)
  assert.equal(recover.pending, true)
  recover.poll([pad(2, false, 'new-model')], supported)
  assert.deepEqual(recover.poll([pad(2, true, 'new-model')], supported), { player: 0, index: 2 })
})
