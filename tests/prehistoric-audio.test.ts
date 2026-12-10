import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import {
  PREHISTORIC_PATTERN_MIX, PREHISTORIC_VICTORY_MUSIC, prehistoricAmbienceFor, prehistoricAmbiences, prehistoricAudioFile, prehistoricCue,
  prehistoricCueFor, prehistoricCueMix, prehistoricMusic, prehistoricSounds, prehistoricTracks,
} from '../src/audio/prehistoric-audio.ts'
import routes from '../src/audio/prehistoric-routes.json' with { type: 'json' }
import { WildverseAudio } from '../src/audio/wildverse-audio.ts'

test('L07: las veinte rutas usan música y ambiente propios; cada pista o cue tiene un Ogg publicado', () => {
  for (const [phase, route] of Object.entries(routes.phaseRoutes)) {
    for (const tier of ['', '-veteran', '-heroic', '-legendary']) {
      const map = phase + tier
      assert.equal(prehistoricMusic(map, false), 'prehistoria-' + route.music)
      assert.equal(prehistoricMusic(map, true), 'prehistoria-' + (route.bossMusic ?? route.music))
      assert.equal(prehistoricAmbienceFor(map), 'prehistoria-' + route.ambience)
    }
  }
  assert.equal(prehistoricMusic('prehistoria-reto-dominio', 'dimetrodon-alfa'), 'prehistoria-dimetrodon-alfa')
  assert.equal(prehistoricMusic('prehistoria-fase-5-heroic', 'rey-de-la-prehistoria'), 'prehistoria-rey-prehistoria')
  assert.equal(prehistoricMusic('candy-fase-1', true), undefined)
  assert.equal(prehistoricAmbienceFor('forest'), undefined)
  assert.equal(prehistoricCue('toString'), undefined)
  for (const [kind, catalog] of [['music', prehistoricTracks], ['ambience', prehistoricAmbiences], ['sfx', prehistoricSounds]] as const) {
    for (const id of Object.keys(catalog)) {
      const path = prehistoricAudioFile(`${kind}/${id}.ogg`)
      assert(path && existsSync(new URL('../public/audio/wildverse/' + path, import.meta.url)), id)
    }
  }
  for (const record of [routes.hazards, routes.bossPatterns]) for (const route of Object.values(record)) {
    for (const cue of Object.values(route)) assert(prehistoricCue(cue))
  }
  assert.equal(prehistoricCueFor('hazards', 'gallimimus-herd-scripted', 'warning'), 'herd-warning')
  assert.equal(prehistoricCueFor('bossPatterns', 'rex-meteor', 'active'), 'meteor-impact')
  assert(prehistoricSounds['prehistoria-herd-warning'].priority > prehistoricSounds['prehistoria-herd-steps'].priority)
  assert.deepEqual(prehistoricCueMix('prehistoria-dilo-warning', { gain: .42, priority: 2 }), { gain: .75, priority: 4 })
  assert(PREHISTORIC_PATTERN_MIX.warning.priority > PREHISTORIC_PATTERN_MIX.active.priority)
  assert(PREHISTORIC_PATTERN_MIX.warning.gain > PREHISTORIC_PATTERN_MIX.active.gain)
})

test('L07: demanda bajo la ruta de Pages, bucle de ambiente con limpieza y victoria de una sola reproducción', async t => {
  const started: { name: string; loop: boolean; ended(): void; stopped(): number }[] = []
  const fetched: string[] = []
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  const audioNode = () => ({ connect() {}, disconnect() {} })
  const param = () => ({
    value: 0, cancelScheduledValues() {}, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {},
  })
  class TestAudioContext {
    state = 'running'
    currentTime = 0
    destination = {}
    createGain() { return { ...audioNode(), gain: param() } }
    createDynamicsCompressor() {
      return { ...audioNode(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }
    }
    createBufferSource() {
      let stops = 0
      return { ...audioNode(), buffer: { duration: 1, name: '' }, playbackRate: param(), loop: false, onended: () => {},
        start() { started.push({ name: this.buffer.name, loop: this.loop, ended: () => this.onended(), stopped: () => stops }) },
        stop() { stops++ },
      }
    }
    async decodeAudioData(bytes: ArrayBuffer) { return { duration: 1, name: new TextDecoder().decode(bytes) } }
    async suspend() { this.state = 'suspended' }
    async resume() { this.state = 'running' }
    async close() { this.state = 'closed' }
  }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')
  Object.defineProperty(globalThis, 'AudioContext', { value: TestAudioContext, configurable: true })
  t.after(() => previous ? Object.defineProperty(globalThis, 'AudioContext', previous) : Reflect.deleteProperty(globalThis, 'AudioContext'))
  t.mock.method(globalThis, 'fetch', async (url: URL) => {
    const name = url.pathname.split('/').at(-1)!
    fetched.push(url.pathname)
    if (name === 'amb-pantano.ogg') await gate
    return new Response(name)
  })
  const audio = new WildverseAudio(new URL('https://wildverse.invalid/family-arpg/audio/wildverse/'))
  t.after(() => audio.dispose())
  await audio.playAmbience('prehistoria-amb-valle')
  assert.deepEqual(fetched, [])
  assert(await audio.unlock())
  await audio.playAmbience('prehistoria-amb-valle')
  assert.equal(started.filter(n => n.name === 'amb-valle.ogg').length, 1)
  assert(started.find(n => n.name === 'amb-valle.ogg')?.loop)
  await audio.playMusic('prehistoria-valle-helechos')
  assert(fetched.includes('/family-arpg/audio/wildverse/prehistoria/music/valle-helechos.ogg'))
  assert(fetched.includes('/family-arpg/audio/wildverse/prehistoria/ambience/amb-valle.ogg'))

  const transition = audio.playAmbience('prehistoria-amb-pantano')
  assert.equal(started.find(n => n.name === 'amb-valle.ogg')?.stopped(), 1)
  audio.resetScene()
  release()
  await transition
  assert(!started.some(n => n.name === 'amb-pantano.ogg'))

  await audio.play('prehistoria-herd-warning', { priority: 4 })
  assert.equal(audio.activeVoices, 1)
  audio.resetScene()
  assert.equal(audio.activeVoices, 0)
  await Promise.all(Array.from({ length: 14 }, (_, index) =>
    audio.play('prehistoria-rex-tail', { ...PREHISTORIC_PATTERN_MIX.active, group: 'impact-' + index })))
  assert.equal(audio.activeVoices, 14)
  await audio.play('prehistoria-rex-roar', prehistoricCueMix('prehistoria-rex-roar', PREHISTORIC_PATTERN_MIX.warning))
  assert.equal(audio.activeVoices, 14)
  assert.equal(started.at(-1)?.name, 'rex-roar.ogg', 'el aviso debe entrar con todas las voces ocupadas')
  assert.equal(started.filter(n => n.name === 'rex-tail.ogg' && n.stopped() === 1).length, 1)
  audio.resetScene()
  await audio.playMusic(PREHISTORIC_VICTORY_MUSIC)
  const victory = started.find(n => n.name === 'victoria-prehistoria.ogg')!
  assert.equal(victory.loop, false)
  victory.ended()
  await audio.setHidden(true)
  await audio.setHidden(false)
  await audio.playMusic(PREHISTORIC_VICTORY_MUSIC)
  assert.equal(started.filter(n => n.name === 'victoria-prehistoria.ogg').length, 1)
})
