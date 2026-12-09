import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { COMBAT, COMBAT_CLASSES, ENEMIES, ENEMY_ORDER, SKILL_LEVELS } from '../src/content/combat.ts'
import { SKILLS } from '../src/content/skills.ts'
import { CLASSES, SPECIES, type ClassId, type SpeciesId } from '../src/content/characters.ts'
import { aim, limitSeparation, cooperativeScale, effectiveCast, incomingDamage, outgoingDamage,
  payForSkill, reviveProgress, traceFraction, type Cast } from '../src/domain/combat.ts'
import { combatRound, freshRound, parseRound } from '../src/game/save.ts'
import { legacySave, parseImport, parseSave } from '../src/persistence/schema.ts'
import { readInteraction, type RawPad } from '../src/input/bindings.ts'

test('las 16 combinaciones tienen habilidades iniciales, básicos gratuitos y especiales que consumen maná', () => {
  const skillIds = new Set()
  for (const role of Object.keys(CLASSES) as ClassId[]) {
    const stats = COMBAT_CLASSES[role]
    for (const species of Object.keys(SPECIES) as SpeciesId[]) {
      for (const skill of [stats.basic, stats.special]) {
        assert.equal(skill.level, SKILL_LEVELS[0])
        assert.ok(outgoingDamage(skill.damage, species, skill.kind, 1, false) > 0)
        skillIds.add(skill.id)
      }
      assert.equal(payForSkill(0, stats.basic.cost, 100, 100), 0)
      assert.equal(payForSkill(stats.special.cost - 1, stats.special.cost, 100, 100), undefined)
      assert.equal(payForSkill(stats.special.cost, stats.special.cost, 99, 100), undefined)
      assert.equal(payForSkill(stats.special.cost, stats.special.cost, 100, 100), 0)
    }
  }
  assert.equal(skillIds.size, 8)
  assert.equal(COMBAT_CLASSES.summoner.basic.name, 'Conjuro espiritual')
  assert.ok(COMBAT_CLASSES.warrior.life > COMBAT_CLASSES.mage.life)
  assert.ok(COMBAT_CLASSES.archer.speed > COMBAT_CLASSES.warrior.speed)
})

test('aplica umbral estricto del tigre, daño crítico y bonificación especial del dragón una sola vez', () => {
  assert.equal(outgoingDamage(100, 'tiger', 'basic', 0.3, false), 100)
  assert.equal(outgoingDamage(100, 'tiger', 'basic', 0.29, false), 115)
  assert.equal(outgoingDamage(100, 'dragon', 'basic', 0.29, false), 100)
  assert.equal(outgoingDamage(100, 'dragon', 'special', 1, false), 115)
  assert.equal(outgoingDamage(100, 'dragon', 'special', 1, true), 190)
  assert.equal(incomingDamage(100, 0, 'panda'), 90)
  assert.equal(incomingDamage(100, 0.2, 'panda'), 72)
})

test('Astucia cuenta una vez por ejecución efectiva y restaura el 10 % al quinto impacto', () => {
  let hits = 0
  for (let index = 0; index < 5; index++) {
    const cast: Cast = { kind: 'basic', effective: false }
    const result = effectiveCast(cast, 'monkey', hits, 120)
    hits = result.hits
    assert.equal(result.mana, COMBAT.manaPerEffectiveCast + (index === 4 ? 12 : 0))
    assert.deepEqual(effectiveCast(cast, 'monkey', hits, 120), { hits, mana: 0 })
  }
  assert.equal(hits, 0)
  assert.equal(effectiveCast({ kind: 'special', effective: false }, 'monkey', 4, 120).hits, 4)
})

test('apunta dentro del sector sin paredes y detecta impactos de proyectil entre fotogramas', () => {
  const origin = { x: 195, y: 180 }
  const wall = { alive: true, position: { x: 195, y: 110 } }
  const behind = { alive: true, position: { x: 195, y: 195 } }
  const alive = { alive: true, position: { x: 90, y: 177 } }
  const dead = { alive: false, position: { x: 177, y: 173 } }
  assert.equal(aim(origin, -Math.PI / 2, 150, [wall, behind, dead, alive]), undefined)
  assert.equal(aim(origin, Math.PI, 120, [wall, behind, dead, alive]), alive)
  assert.equal(traceFraction({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 0 }, 5), 0.45)
  assert.equal(traceFraction({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 6 }, 5), undefined)
})

test('resucitar exige tres segundos continuos y el límite permite acercarse desde fuera', () => {
  assert.equal(reviveProgress(2800, 100, true), 2900)
  assert.equal(reviveProgress(2900, 100, false), 0)
  assert.equal(reviveProgress(2900, 110, true), 3000)
  const positions = [{ x: 599, y: 200 }, { x: 10, y: 200 }]
  assert.deepEqual(limitSeparation(positions, [{ x: 1, y: 0 }, { x: -1, y: 0 }], 1),
    [{ x: 0, y: 0 }, { x: 0, y: 0 }])
  assert.deepEqual(limitSeparation(positions, [{ x: -5, y: 0 }, { x: -1, y: 0 }], 1),
    [{ x: -5, y: 0 }, { x: -1, y: 0 }])
  assert.deepEqual(limitSeparation([{ x: 620, y: 200 }, positions[1]!], [{ x: -5, y: 0 }, { x: 0, y: 0 }], 1),
    [{ x: -5, y: 0 }, { x: 0, y: 0 }])
})

test('escala vida, daño y cantidad a 8, 10 y 12 y convierte una ronda v0.2 sin perder estado', () => {
  assert.equal(new Set(ENEMY_ORDER).size, 8)
  assert.deepEqual([1, 2, 3].map(size => combatRound(size).enemies.length), [8, 10, 12])
  assert.deepEqual([1, 2, 3].map(size => cooperativeScale(size).life), [1, 1.6, 2.2])
  assert.deepEqual([1, 2, 3].map(size => cooperativeScale(size).damage), [1, 1.1, 1.2])
  const old = freshRound(2)
  old.players[1]!.life = 42
  old.enemies[0]!.life = 4
  const upgraded = combatRound(2, undefined, old)
  assert.deepEqual(parseRound(upgraded, 2), upgraded)
  assert.equal(upgraded.players[1]!.life, 42)
  assert.equal(upgraded.enemies[0]!.life, 4)
  assert.ok(upgraded.enemies.every(enemy => enemy.archetype && ENEMIES[enemy.archetype]))
  old.enemies.forEach(enemy => { enemy.life = 0 })
  assert.ok(combatRound(2, undefined, old).enemies.every(enemy => enemy.life === 0))
  const previous = { ...legacySave(), version: 2, legacyRound: freshRound() }
  assert.equal(parseSave(previous)?.version, 13)
  assert.equal(parseImport(JSON.stringify(previous), legacySave()).data.legacyRound?.version, 1)
})

test('mantiene mandos antiguos y acepta interacción estándar o calibrada', () => {
  const pad: RawPad = { axes: [], buttons: Array.from({ length: 10 }, (_, index) => ({
    pressed: index === 3 || index === 8, value: index === 3 || index === 8 ? 1 : 0,
  })) }
  assert.equal(readInteraction(pad, {}, true), true)
  assert.equal(readInteraction(pad, {}, false), false)
  assert.equal(readInteraction(pad, { interaction: { interact: { kind: 'button', index: 8 } } }, false), true)
})

test('el apuntado conserva selección, alcance adicional, empates y bloqueo por pared', () => {
  const origin = { x: 100, y: 100 }
  const map = { width: 1000, height: 1000, cellSize: 30, obstacles: [{ x: 150, y: 100, width: 10, height: 10 }] }
  const first = { position: { x: 140, y: 120 }, alive: true }
  const tied = { position: { x: 140, y: 80 }, alive: true }
  const blocked = { position: { x: 180, y: 100 }, alive: true, extraReach: 60 }
  const distant = { position: { x: 500, y: 100 }, alive: true }
  assert.equal(aim(origin, 0, 100, [distant, first, tied, blocked], Math.PI / 3, map), first)
  assert.equal(aim(origin, 0, 100, [tied, first], Math.PI / 3, map), tied)
  const large = { position: { x: 230, y: 160 }, alive: true, extraReach: 60 }
  assert.equal(aim(origin, 0, 100, [large], Math.PI / 3, { ...map, obstacles: [] }), large)
  assert.equal(aim(origin, 0, 100, [blocked], Math.PI / 3, map), undefined)
})

test('las clases a distancia conservan su identidad y alcance útil a todos los niveles', () => {
  const ranges = Object.fromEntries(Object.values(SKILLS).flat().map(skill => [skill.id, skill.range]))
  assert.deepEqual(['quick-arrow', 'double-arrow', 'piercing-arrow', 'spectral-arrow'].map(id => ranges[id]), [450, 390, 480, 500])
  assert.deepEqual(['magic-bolt', 'ice-ray', 'electric-discharge', 'arcane-orb'].map(id => ranges[id]), [350, 380, 300, 340])
  assert.deepEqual(['spirit-spell', 'ghost-orb', 'wandering-souls'].map(id => ranges[id]), [320, 360, 300])
  assert.deepEqual(['arrow-rain', 'explosive-arrows', 'root-trap', 'arrow-storm'].map(id => ranges[id]), [360, 360, 300, 350])
  assert.deepEqual(['elemental-blast', 'chain-lightning', 'meteor-shower', 'shockwave'].map(id => ranges[id]), [300, 350, 320, 280])
  assert.deepEqual(['sword-arc', 'steel-whirlwind', 'spectral-claw', 'summon-allies'].map(id => ranges[id]), [74, 108, 84, 420])
})
