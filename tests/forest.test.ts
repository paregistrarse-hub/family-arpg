import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { FOREST, FOREST_ENCOUNTERS, GUARDIAN } from '../src/content/forest.ts'
import { forestRound, forestScale, forestXp, parseForest, startForest } from '../src/domain/forest.ts'
import { guardianAttack, guardianHits, guardianPhase } from '../src/domain/guardian.ts'
import { grantXp } from '../src/domain/progression.ts'
import { addCharacter, addProfile } from '../src/domain/roster.ts'
import { parseRound, combatRound } from '../src/game/save.ts'
import { findCheckpoint, legacySave, parseImport, parseSave, recordRound } from '../src/persistence/schema.ts'

const party = ['bruma', 'luz', 'rio']
const makeSave = () => ({
  ...legacySave(),
  profiles: party.reduce((profiles, id) => addCharacter(profiles, 'family', {
    name: id, role: 'mage', species: 'panda', color: '#67edbc',
  }, id), addProfile([], 'Equipo', 'family')),
})

test('los cinco encuentros y sus oleadas son válidos y escalan en solitario, dúo y trío', () => {
  const count = FOREST_ENCOUNTERS.length
  assert.equal(count, 5)
  for (const [encounter, data] of FOREST_ENCOUNTERS.entries()) {
    for (const [wave, definition] of data.waves.entries()) {
      const expected = definition.enemies.length + Number(!!definition.boss)
      for (const size of [1, 2, 3]) {
        const forest = { ...startForest(size, 'season-1'), encounter, wave }
        const round = forestRound(forest)
        assert.deepEqual(parseRound(round, size), round)
        assert.deepEqual(parseForest(forest, round), forest)
        assert.equal(round.enemies.length, expected + Math.min(size - 1, definition.enemies.length))
        assert.equal(new Set(round.enemies.map(enemy => `${enemy.x},${enemy.y}`)).size, round.enemies.length)
      }
    }
    const [solo, duo, trio] = [1, 2, 3].map(size => forestScale(encounter, size))
    assert.ok(solo!.life < duo!.life && duo!.life < trio!.life)
    assert.ok(solo!.damage < duo!.damage && duo!.damage < trio!.damage)
    assert.ok(solo!.bossLife < duo!.bossLife && duo!.bossLife < trio!.bossLife)
  }
  assert.equal(FOREST_ENCOUNTERS[3]!.waves.at(-1)?.boss, 'spider')
  assert.equal(FOREST_ENCOUNTERS[4]!.waves.at(-1)?.boss, 'guardian')
})

test('conserva arena v4 y progresión, concede XP íntegra una vez por encuentro y permite repetir', () => {
  const initial = makeSave()
  const arena = combatRound(3)
  const legacy = { ...recordRound(initial, party, arena), version: 4 }
  const migrated = parseSave(legacy)!
  assert.deepEqual(findCheckpoint(migrated, party, false)?.round, arena)
  let data = migrated
  let xp = 0
  for (const [encounter, config] of FOREST_ENCOUNTERS.entries()) {
    const forest = { ...startForest(3, 'run-one'), encounter, wave: 0 }
    data = recordRound(data, party, forestRound(forest), forest)
    const before = data.profiles
    data = recordRound(data, party, forestRound(forest), forest)
    assert.deepEqual(data.profiles, before)
    const complete = { ...forest, wave: config.waves.length - 1, cleared: true }
    const cleared = forestRound(complete)
    for (const enemy of cleared.enemies) enemy.life = 0
    data = recordRound(data, party, cleared, complete)
    xp += config.xp + (encounter === 4 ? FOREST.victoryXp : 0)
    assert.equal(forestXp(complete), xp)
    for (const character of data.profiles[0]!.characters) {
      assert.deepEqual(character.progression, grantXp({ level: 1, points: 0, xp: 0 }, xp))
      if (encounter === 3) assert.equal(character.progression.level, 5)
      if (encounter === 4) assert.equal(character.progression.level, 6)
    }
    assert.deepEqual(recordRound(data, party, cleared, complete), data)
    assert.ok(parseSave(data))
  }
  assert.deepEqual(parseImport(JSON.stringify(data), initial).data, parseSave(data))
  const replay = startForest(3, 'run-two')
  const next = recordRound(data, party, forestRound(replay), replay)
  assert.deepEqual(next.profiles, data.profiles)
  assert.deepEqual(findCheckpoint(next, party, false)?.round, arena)
  assert.equal(findCheckpoint(next, party, true)?.forest?.run, 'run-two')
  assert.equal(next.arenas.length, 2)
  const complete = { ...replay, wave: FOREST_ENCOUNTERS[0]!.waves.length - 1, cleared: true }
  const cleared = forestRound(complete)
  for (const enemy of cleared.enemies) enemy.life = 0
  assert.ok(recordRound(next, party, cleared, complete).profiles[0]!.characters[0]!.progression.xp >
    next.profiles[0]!.characters[0]!.progression.xp)
})

test('rechaza recompensas y estados de Bosque incompatibles con la oleada o los participantes', () => {
  const forest = startForest(3, 'run')
  const round = forestRound(forest)
  assert.equal(parseForest({ ...forest, wave: 100 }, round), undefined)
  assert.equal(parseForest({ ...forest, cleared: true }, round), undefined)
  assert.equal(parseForest({ ...forest, players: [] }, round), undefined)
  assert.equal(parseForest({ ...forest, elapsed: -1 }, round), undefined)
  assert.equal(parseForest({ ...forest, players: [{}, {}, {}] }, round), undefined)
  assert.equal(parseForest(forest, { ...round, rewards: { run: 'other', foes: [], objective: false } }), undefined)
  assert.equal(parseForest(forest, { ...round, enemies: round.enemies.slice(1) }), undefined)
})

test('el Guardián anticipa zonas esquivables y aplica la escalada al alcanzar media vida', () => {
  const origin = { x: 470, y: 240 }
  const players = [{ x: 530, y: 240 }, { x: 540, y: 335 }, { x: 470, y: 350 }]
  assert.equal(guardianPhase(51, 100), 1)
  assert.equal(guardianPhase(50, 100), 2)
  assert.ok(GUARDIAN.windup[1] < GUARDIAN.windup[0] && GUARDIAN.recovery[1] < GUARDIAN.recovery[0])
  const pulse = guardianAttack(0, 1, origin, players)
  const beam = guardianAttack(1, 1, origin, players)
  const roots = guardianAttack(2, 1, origin, players)
  assert.deepEqual([pulse.kind, beam.kind, roots.kind], ['pulse', 'beam', 'roots'])
  assert.ok(guardianHits(pulse, players[0]!) && !guardianHits(pulse, players[1]!))
  assert.ok(guardianHits(beam, players[0]!) && !guardianHits(beam, players[1]!))
  assert.ok(guardianHits(roots, players[0]!) && !guardianHits(roots, players[1]!))
  const phaseTwo = guardianAttack(2, 2, origin, players)
  assert.equal(phaseTwo.marks.length, 4)
  assert.ok(guardianHits(phaseTwo, players[1]!))
  players[0]!.x += 200
  assert.equal(roots.marks[0]!.x, 530)
  const blocked = guardianAttack(1, 2, { x: 480, y: 180 }, [{ x: 480, y: 55 }])
  assert.equal(guardianHits(blocked, { x: 480, y: 55 }), false)
})
