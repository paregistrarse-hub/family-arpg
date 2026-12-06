import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { COMBAT_CLASSES, SKILL_LEVELS } from '../src/content/combat.ts'
import { ATTRIBUTES, PROGRESSION } from '../src/content/progression.ts'
import { SKILLS } from '../src/content/skills.ts'
import type { ClassId } from '../src/content/characters.ts'
import { activeSkill, allocate, deriveStats, grantXp, pointBudget, resetAttributes, selectSkill, shareXp, xpToNext } from '../src/domain/progression.ts'
import { addCharacter, addProfile } from '../src/domain/roster.ts'
import { combatRound, parseRound } from '../src/game/save.ts'
import { legacySave, parseImport, parseSave, recordRound, roundExperience } from '../src/persistence/schema.ts'

const party = addCharacter(addCharacter(addCharacter(addProfile([], 'Equipo', 'equipo'), 'equipo',
  { name: 'Senda', species: 'panda', role: 'warrior', color: '#67edbc' }, 'a'), 'equipo',
  { name: 'Brisa', species: 'tiger', role: 'archer', color: '#88aaff' }, 'b'), 'equipo',
  { name: 'Cobre', species: 'dragon', role: 'mage', color: '#ffaa55' }, 'c')
const warrior = party[0]!.characters[0]!

test('la curva monótona respeta los hitos, acumula varios niveles y descarta XP al nivel 50', () => {
  for (const [level, xp] of PROGRESSION.xpCurve) assert.equal(xpToNext(level), xp)
  for (let level = 1; level < 49; level++) assert.ok(xpToNext(level + 1) > xpToNext(level))
  assert.equal(xpToNext(2), 175)
  assert.deepEqual(grantXp(warrior.progression, 432), { level: 3, xp: 157, points: 4 })
  assert.deepEqual(grantXp(warrior.progression, 1_000_000), { level: 50, xp: 0, points: 98 })
  assert.equal(grantXp({ level: 50, xp: 0, points: 60 }, 100).points, 60)
})

test('cada nivel cruza su umbral exacto y la redistribución devuelve el presupuesto completo', () => {
  let progress = warrior.progression
  for (let level = PROGRESSION.firstLevel; level < PROGRESSION.maxLevel; level++) {
    const needed = xpToNext(level)
    const almost = grantXp(progress, needed - 1)
    assert.deepEqual(almost, { level, xp: needed - 1, points: pointBudget(level) })
    progress = grantXp(almost, 1)
    assert.deepEqual(progress, { level: level + 1, xp: 0, points: pointBudget(level + 1) })
    for (const role of Object.keys(COMBAT_CLASSES) as ClassId[]) {
      const character = { ...warrior, role, progression: progress }
      const assigned = allocate(character, 'luck', 1)
      assert.equal(assigned.progression.points, progress.points - 1)
      assert.deepEqual(resetAttributes(assigned), character)
      assert.ok(Number.isFinite(deriveStats(assigned).critical))
    }
  }
  assert.deepEqual(grantXp(progress, 100_000), progress)
})

test('todos los participantes reciben la cantidad íntegra, incluso con IDs repetidos en la petición', () => {
  const roster = shareXp(party, ['a', 'b', 'a', 'desconocido'], 109)
  assert.deepEqual(roster[0]!.characters.map(c => c.progression), [
    { level: 2, xp: 9, points: 2 }, { level: 2, xp: 9, points: 2 }, warrior.progression,
  ])
  assert.equal(party[0]!.characters[0]!.progression.level, 1)
})

test('asignar y redistribuir respeta el presupuesto y conserva el crecimiento por clase', () => {
  const grown = { ...warrior, progression: { level: 5, xp: 0, points: 8 } }
  const assigned = allocate(allocate(grown, 'vitality', 1), 'strength', 1)
  assert.equal(assigned.progression.points, 6)
  assert.ok(deriveStats(assigned).life > deriveStats(grown).life)
  assert.ok(deriveStats(assigned).damage.basic > deriveStats(grown).damage.basic)
  assert.deepEqual(deriveStats(resetAttributes(assigned)), deriveStats(grown))
  assert.equal(allocate(warrior, 'energy', 1), warrior)
  const capped = { ...grown, attributes: { vitality: PROGRESSION.maxAllocation } }
  assert.equal(allocate(capped, 'vitality', 1), capped)
  assert.notDeepEqual(deriveStats(grown).attributes, deriveStats({ ...grown, role: 'mage' }).attributes)
  const modifiers = Object.fromEntries(ATTRIBUTES.map(attribute => [attribute, 10_000]))
  const derived = deriveStats(grown, modifiers)
  assert.equal(derived.critical, PROGRESSION.caps.critical)
  assert.equal(derived.defense, PROGRESSION.caps.defense)
  assert.equal(derived.haste, PROGRESSION.caps.haste)
  assert.equal(derived.mana, PROGRESSION.caps.mana)
  assert.equal(derived.damage.special, PROGRESSION.caps.damage)
})

test('los 32 IDs son únicos y cada clase equipa un único básico y especial de nivel válido', () => {
  const ids = new Set()
  for (const role of Object.keys(SKILLS) as ClassId[]) {
    for (const kind of ['basic', 'special'] as const) {
      const row = SKILLS[role].filter(skill => skill.kind === kind)
      assert.deepEqual(row.map(skill => skill.level), SKILL_LEVELS)
      for (const skill of row) {
        ids.add(skill.id)
        assert.ok(skill.description && skill.damage > 0 && skill.cooldown > 0)
        assert.equal(skill.cost > 0, kind === 'special')
        if (skill.repeats) assert.ok(skill.repeats.count > 1 && skill.repeats.interval > 0)
        if (skill.shape === 'summon' && skill.level > 1) assert.ok(skill.summon?.duration)
      }
    }
  }
  assert.equal(ids.size, 32)
  assert.equal(activeSkill(warrior, 'basic').id, COMBAT_CLASSES.warrior.basic.id)
  assert.equal(selectSkill(warrior, 'basic', 'double-strike'), warrior)
  const grown = { ...warrior, progression: { level: 5, xp: 0, points: pointBudget(5) } }
  const changed = selectSkill(grown, 'special', 'shockwave')
  assert.equal(activeSkill(changed, 'special').name, 'Onda expansiva')
  assert.equal(selectSkill(changed, 'basic', 'shockwave'), changed)
  assert.equal(selectSkill(changed, 'basic', 'double-arrow'), changed)
  assert.equal(activeSkill(selectSkill(changed, 'special', 'steel-whirlwind'), 'special').level, 1)
})

test('un mismo encuentro registra cada enemigo y el objetivo una sola vez, incluso tras reintentos', () => {
  const fresh = combatRound(2)
  fresh.rewards = { run: 'encuentro-a', foes: [], objective: false }
  const start = recordRound({ ...legacySave(), profiles: party }, ['a', 'b'], fresh)
  const partial = { ...fresh, enemies: fresh.enemies.map((enemy, index) => ({ ...enemy, life: index === 0 ? 0 : enemy.life })),
    rewards: { ...fresh.rewards, foes: [0] } }
  const earned = recordRound(start, ['a', 'b'], partial)
  assert.equal(earned.profiles[0]!.characters[1]!.progression.xp, PROGRESSION.enemyXp.basic)
  const retry = { ...fresh, rewards: partial.rewards }
  assert.equal(roundExperience(partial, retry), 0)
  assert.equal(roundExperience(retry, partial), 0)
  assert.ok(parseRound(retry, 2))
  const victory = { ...partial, enemies: fresh.enemies.map(enemy => ({ ...enemy, life: 0 })),
    rewards: { ...partial.rewards, foes: fresh.enemies.map((_, index) => index), objective: true } }
  assert.ok(roundExperience(partial, victory) >= PROGRESSION.arenaObjectiveXp)
  assert.equal(roundExperience(victory, victory), 0)
  const cleared = { ...victory, rewards: undefined }
  assert.equal(roundExperience(cleared, victory), 0)
  const replay = { ...partial, rewards: { ...partial.rewards, run: 'encuentro-b' } }
  assert.equal(roundExperience(victory, replay), PROGRESSION.enemyXp.basic)
})

test('migra nivel, XP, habilidades y atributos válidos y rechaza progreso o recompensas inconsistentes', () => {
  const previous = JSON.parse(JSON.stringify({ ...legacySave(), profiles: party, version: 3 }))
  const legacyCharacter = previous.profiles[0].characters[0]
  legacyCharacter.progression = { level: 5, xp: 123 }
  legacyCharacter.attributes = { vitality: 3 }
  legacyCharacter.skills = { basic: 'double-strike' }
  const data = parseImport(JSON.stringify(previous), legacySave()).data
  assert.deepEqual(data.profiles[0]?.characters[0]?.progression, { level: 5, xp: 123, points: 5 })
  assert.equal(data.profiles[0]?.characters[0]?.attributes.vitality, 3)
  assert.equal(data.profiles[0]?.characters[0]?.skills.basic, 'double-strike')
  const corrupt = structuredClone(data)
  corrupt.profiles[0]!.characters[0]!.progression.points = 100
  assert.equal(parseSave(corrupt), undefined)
  const locked = structuredClone(data)
  locked.profiles[0]!.characters[0]!.skills.special = 'steel-fury'
  assert.equal(parseSave(locked), undefined)
  const round = combatRound(1)
  assert.equal(parseRound({ ...round, rewards: { run: 'a', foes: [0, 0], objective: false } }, 1), undefined)
  round.enemies[0]!.life = 0
  assert.equal(parseRound({ ...round, rewards: { run: 'a', foes: [], objective: false } }, 1), undefined)
})
