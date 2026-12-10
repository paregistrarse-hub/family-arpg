import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PREHISTORIC_NEST_IDS, PREHISTORIC_TRIAD, prehistoricChallengePassed, prehistoricNestWave } from '../src/domain/prehistoric-masteries.ts'

const player = { downs: 0 }
test('Estampida intacta exige tres eventos, ningún impacto y ninguna caída', () => {
  const clean = { stats: [player], herdEventsCompleted: 3, herdHits: 0 }
  assert.equal(prehistoricChallengePassed('prehistoria-habilidad', clean), true)
  assert.equal(prehistoricChallengePassed('prehistoria-habilidad', { ...clean, herdEventsCompleted: 2 }), false)
  assert.equal(prehistoricChallengePassed('prehistoria-habilidad', { ...clean, herdHits: 1 }), false)
  assert.equal(prehistoricChallengePassed('prehistoria-habilidad', { ...clean, herdHits: undefined }), false)
  assert.equal(prehistoricChallengePassed('prehistoria-habilidad', { ...clean, stats: [{ downs: 1 }] }), false)
})

test('Defender los tres nidos exige 2–3 participantes y todos los nidos distintos intactos', () => {
  const clean = { stats: [player, player], completedNestIds: PREHISTORIC_NEST_IDS, nestsDestroyed: 0 }
  assert.equal(prehistoricChallengePassed('prehistoria-cooperacion', clean), true)
  for (const invalid of [
    { ...clean, stats: [player] },
    { ...clean, stats: [player, player, player, player] },
    { ...clean, completedNestIds: ['nest-1', 'nest-1', 'nest-3'] },
    { ...clean, completedNestIds: ['nest-1', 'nest-2'] },
    { ...clean, nestsDestroyed: 1 },
  ]) assert.equal(prehistoricChallengePassed('prehistoria-cooperacion', invalid), false)
  assert.deepEqual(PREHISTORIC_NEST_IDS.flatMap(id => [prehistoricNestWave(id, 1), prehistoricNestWave(id, 2)]),
    ['nest-1-wave-1', 'nest-1-wave-2', 'nest-2-wave-1', 'nest-2-wave-2', 'nest-3-wave-1', 'nest-3-wave-2'])
})

test('Tríada ancestral exige el orden real de las tres bajas y ninguna caída', () => {
  const clean = { stats: [player], trialEncounterIds: PREHISTORIC_TRIAD }
  assert.equal(prehistoricChallengePassed('prehistoria-dominio', clean), true)
  assert.equal(prehistoricChallengePassed('prehistoria-dominio', { ...clean, trialEncounterIds: [...PREHISTORIC_TRIAD].reverse() }), false)
  assert.equal(prehistoricChallengePassed('prehistoria-dominio', { ...clean, trialEncounterIds: [...PREHISTORIC_TRIAD, 'extra'] }), false)
  assert.equal(prehistoricChallengePassed('prehistoria-dominio', { ...clean, stats: [{ downs: 1 }] }), false)
})
