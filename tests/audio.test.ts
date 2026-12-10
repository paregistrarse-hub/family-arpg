import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { candyCue } from '../src/audio/candy-audio.ts'
import { WildverseAudio } from '../src/audio/wildverse-audio.ts'

test('al volver a la pestaña se reanuda la pista solicitada aunque siga activa la anterior', async t => {
  const started: string[] = []
  let release!: () => void
  let startedLoading!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  const requested = new Promise<void>(resolve => { startedLoading = resolve })
  const param = () => ({
    value: 0, cancelScheduledValues() {}, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {},
  })
  const node = () => ({ connect() {}, disconnect() {} })
  class TestAudioContext {
    state = 'running'
    currentTime = 0
    destination = {}
    createGain() { return { ...node(), gain: param() } }
    createDynamicsCompressor() {
      return { ...node(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }
    }
    createBufferSource() {
      return { ...node(), buffer: { track: '', duration: 1 }, start() { started.push(this.buffer.track) }, stop() {} }
    }
    async decodeAudioData(bytes: ArrayBuffer) { return { duration: 1, track: new TextDecoder().decode(bytes) } }
    async suspend() { this.state = 'suspended' }
    async resume() { this.state = 'running' }
    async close() { this.state = 'closed' }
  }
  const audioContext = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')
  Object.defineProperty(globalThis, 'AudioContext', { value: TestAudioContext, configurable: true })
  t.after(() => {
    if (audioContext) Object.defineProperty(globalThis, 'AudioContext', audioContext)
    else Reflect.deleteProperty(globalThis, 'AudioContext')
  })
  t.mock.method(globalThis, 'fetch', async (url: URL) => {
    const track = url.pathname.split('/').at(-1)!
    if (track === 'boss.ogg') { startedLoading(); await gate }
    return new Response(track)
  })
  const audio = new WildverseAudio(new URL('https://wildverse.invalid/audio/'))
  t.after(() => audio.dispose())
  assert.equal(await audio.unlock(), true)
  await audio.playMusic('forest')
  const transition = audio.playMusic('boss')
  await requested
  await audio.setHidden(true)
  release()
  await transition
  assert.deepEqual(started, ['forest.ogg'])
  await audio.setHidden(false)
  assert.deepEqual(started, ['forest.ogg', 'boss.ogg'])
  await audio.setHidden(true)
  await audio.setHidden(false)
  assert.deepEqual(started, ['forest.ogg', 'boss.ogg'], 'no reinicia una pista correcta')
})

test('los avisos jugables de Dulces dominan la mezcla sin cambiar los efectos anteriores', () => {
  for (const id of ['rey-aviso', 'unicornio-aviso', 'jarabe-aviso', 'chocolate-peligro']) {
    const cue=candyCue('candy-'+id)!
    assert(cue.priority>=4)
    assert(cue.gain>candyCue('candy-rey-cetro')!.gain)
    assert(cue.gain>candyCue('candy-bruja-conjuro')!.gain)
  }
  assert.equal(candyCue('boss-warning'),undefined)
  assert.equal(candyCue('toString'),undefined)
})
