import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { qa05LoadOverride, qa05MusicGain, qa05SfxPath, qa05SoftVoice, qa05VoiceScale } from '../src/audio/qa05-mix.ts'

test('QA05 routes only explicit shot/cast resources', () => {
  assert.equal(qa05SfxPath('sfx/arrow-1.ogg'), 'qa05/sfx/arrow-1.ogg')
  assert.equal(qa05SfxPath('sfx/prehistoria-dilo-spit.ogg'), 'qa05/sfx/prehistoria-dilo-spit.ogg')
  for (const id of ['boss-warning','prehistoria-dilo-warning','prehistoria-meteor-warning','candy-rey-aviso','water-jelly-warning','hurt','down','revive','legendary-drop','ui-focus','toString','../arrow-1']) assert.equal(qa05SfxPath(`sfx/${id}.ogg`), undefined)
  assert.equal(qa05SfxPath('music/forest.ogg'), undefined)
})
test('QA05: missing and corrupt optional overrides fall back to original', async () => {
  const calls: string[] = []
  assert.equal(await qa05LoadOverride('sfx/boss-warning.ogg', async p => { calls.push(p); return 42 }), undefined)
  assert.deepEqual(calls, [])
  assert.equal(await qa05LoadOverride('sfx/magic-1.ogg', async p => { calls.push(p); return 42 }), 42)
  assert.deepEqual(calls, ['qa05/sfx/magic-1.ogg'])
  assert.equal(await qa05LoadOverride('sfx/magic-1.ogg', async () => { throw Error('decode') }), undefined)
  assert.equal(await qa05LoadOverride('sfx/magic-1.ogg', async () => undefined), undefined)
})
test('QA05: repeated voices are progressively quieter, never suppressed', () => {
  assert.equal(qa05VoiceScale(0), 1)
  assert.equal(qa05VoiceScale(1), 1/Math.sqrt(2))
  assert.equal(qa05VoiceScale(2), 1/Math.sqrt(3))
  assert.equal(qa05VoiceScale(3), .5)
  assert.equal(qa05VoiceScale(14), .5)
})
test('QA05: danger and high-priority feedback do not participate in attenuation', () => {
  assert.equal(qa05SoftVoice('magic-1', 1), true)
  assert.equal(qa05SoftVoice('magic-1', 4), false)
  assert.equal(qa05SoftVoice('boss-warning', 4), false)
  assert.equal(qa05SoftVoice('prehistoria-meteor-impact', 4), false)
  assert.equal(qa05SoftVoice('hit-1', 1), false)
})
test('QA05: music profile has safe bounded gains and preserves unknown IDs', () => {
  assert.equal(qa05MusicGain('forest', 1), .5248)
  assert.equal(qa05MusicGain('prehistoria-rey-prehistoria', .64), .86)
  assert.equal(qa05MusicGain('future-track', .64), .64)
  assert.equal(qa05MusicGain('toString', .7), .7)
})
