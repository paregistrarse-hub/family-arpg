import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { CharacterAnimation, directionOf, frameStep, provisionalDuration } from '../src/graphics/animation.ts'
import { clipsFor, readAtlas, readGraphicsManifest, WEAPONS } from '../src/graphics/manifest.ts'

const duration = (pose: keyof typeof provisionalDuration) => provisionalDuration[pose]

test('orienta el movimiento a cuatro direcciones y conserva la orientación de un lanzamiento aceptado', () => {
  const animation = new CharacterAnimation('south')
  assert.deepEqual([0, Math.PI / 2, Math.PI, -Math.PI / 2, -Math.PI].map(directionOf),
    ['east', 'south', 'west', 'north', 'west'])
  animation.advance(40, 'west', true, 1, duration)
  assert.equal(animation.pose, 'move')
  assert.equal(animation.direction, 'west')
  assert.ok(animation.signal({ kind: 'basic', heading: -Math.PI / 2, cooldown: 130 }))
  animation.advance(65, 'east', true, 1, duration)
  assert.deepEqual([animation.pose, animation.direction, animation.elapsed], ['basic', 'north', 130])
  animation.advance(65, 'east', true, 1, duration)
  assert.equal(frameStep(animation.elapsed, duration('basic'), 8, false), 7)
  animation.advance(1, 'east', true, 1, duration)
  assert.equal(animation.pose, 'move')
  animation.advance(8, 'east', false, 1, duration)
  assert.equal(animation.pose, 'idle')
})

test('prioriza especial, daño y caída; sostiene el último fotograma hasta resucitar', () => {
  const animation = new CharacterAnimation('south')
  assert.ok(animation.signal({ kind: 'special', heading: 0, cooldown: 420 }))
  assert.equal(animation.signal({ kind: 'basic', heading: 0, cooldown: 120 }), false)
  assert.ok(animation.signal({ kind: 'hurt' }))
  assert.ok(animation.signal({ kind: 'fall' }))
  animation.advance(200, 'north', false, 0.5, duration)
  assert.equal(animation.pose, 'fall')
  assert.equal(animation.elapsed, 100)
  animation.advance(300, 'north', false, 2, duration)
  assert.equal(animation.pose, 'downed')
  animation.advance(1200, 'south', true, 2, duration)
  assert.equal(animation.direction, 'east')
  assert.equal(frameStep(animation.elapsed, duration('fall'), 6, false), 5)
  assert.equal(animation.signal({ kind: 'celebrate' }), false)
  assert.ok(animation.signal({ kind: 'revive' }))
  assert.equal(animation.signal({ kind: 'hurt' }), false)
  animation.advance(500, 'east', false, 1, duration)
  animation.advance(1, 'east', false, 1, duration)
  assert.ok(animation.signal({ kind: 'celebrate' }))
  assert.equal(animation.pose, 'celebrate')
  assert.equal(frameStep(new CharacterAnimation('south', false).elapsed, duration('fall'), 6, false), 5)
})

test('el manifiesto mantiene independientes cuerpo y arma y resuelve alternativas por orientación', () => {
  const clip = { texture: 'cats', fps: 8, frames: [{ id: 0, pivot: [64, 96], anchors: { weapon: [89, 73] }, events: ['impact', 'impact'] }] }
  const manifest = readGraphicsManifest({
    version: 1,
    bodies: { tiger: { idle: { all: clip, north: { ...clip, fps: 0 } } }, cat: { idle: { all: clip } } },
    weapons: { spellbook: { basic: { all: clip } } },
    textures: {
      cats: { kind: 'sheet', image: 'species/tiger/idle.png', width: 128, height: 128 },
      invalid: { kind: 'sheet', image: '../escape.png', width: 128, height: 128 },
      external: { kind: 'atlas', image: '//example.net/art.png', data: 'art.json' },
    },
  })
  assert.ok(manifest)
  assert.deepEqual(Object.keys(manifest.textures), ['cats'])
  assert.deepEqual(Object.keys(manifest.bodies), ['tiger'])
  const [north, all] = clipsFor(manifest.bodies.tiger, 'idle', 'north')
  assert.equal(north, undefined)
  assert.deepEqual(all?.frames[0]?.events, ['impact'])
  assert.deepEqual(all?.frames[0]?.anchors.weapon, [89, 73])
  assert.equal(manifest.weapons[WEAPONS.mage]?.basic?.all?.texture, 'cats')
  assert.deepEqual(Object.values(WEAPONS), ['sword', 'bow', 'spellbook', 'scepter'])
  assert.equal(readGraphicsManifest({ version: 2 }), undefined)
})

test('descarta atlas incompatibles y protege la carga de fotogramas individuales', () => {
  const frame = { x: 0, y: 1, w: 128, h: 128 }
  const atlas = readAtlas({ frames: {
    usable: { frame }, trimmed: { frame, trimmed: true }, rotated: { frame, rotated: true },
    invalid: { frame: { x: -1, y: 0, w: 128, h: 128 } }, hasOwnProperty: { frame },
  } })
  assert.deepEqual(atlas, { frames: [{ filename: 'usable', frame }] })
  assert.deepEqual(readAtlas({ frames: [{ filename: 'idle-0', frame }, null] }), { frames: [{ filename: 'idle-0', frame }] })
  assert.equal(readAtlas({ frames: [null, { filename: 'invalid' }] }), undefined)
})
