import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { PREHISTORIC_LEGENDARIES, PREHISTORIC_SET, primevalBonuses, type PrehistoricLegendary } from '../src/content/prehistoric/rewards.ts'
import { PREHISTORIC_PHASES, prehistoricMapId } from '../src/content/prehistoric/catalog.ts'
import { FOREST_DIFFICULTY_IDS } from '../src/content/forest-campaign.ts'
import { generateItem, lootRarityWeight, rollLoot } from '../src/domain/loot.ts'
import { parseSavedItem, itemName } from '../src/domain/inventory.ts'
import { deriveStats, pointBudget } from '../src/domain/progression.ts'
import { PrehistoricLegendaryCombat, type PrehistoricCast } from '../src/domain/prehistoric-legendary.ts'
import type { Character } from '../src/domain/roster.ts'
import type { Slot } from '../src/content/items.ts'

const hero: Character = { id: 'hero', name: 'Roca', role: 'archer', species: 'monkey', color: '#67edbc',
  progression: { level: 40, xp: 0, points: pointBudget(40) }, attributes: {}, skills: {}, equipment: {} }

test('Prehistoria: las 20 rutas aíslan botín, rareza, clase y nivel; el reto no da botín', () => {
  for (const [phase, { id, lootMin, lootMax }] of PREHISTORIC_PHASES.entries()) {
    for (const [tier, difficulty] of FOREST_DIFFICULTY_IDS.entries()) {
      const map = prehistoricMapId(id, difficulty)
      assert.equal(lootRarityWeight(map, 'legendary', 5), 5 * [1, 1.5, 2.25, 3][tier]!)
      assert.equal(lootRarityWeight(map, 'common', 50), 50)
      for (const weapon of PREHISTORIC_LEGENDARIES) {
        const member = { ...hero, role: weapon.role }
        const items = Array.from({ length: 480 }, (_, index) => {
          const key = `route-${phase}-${tier}-${index}`
          const source = index % 2 ? 'boss' : 'chest'
          const item = rollLoot(key, member, 1, index % 3, source, map)!
          assert.deepEqual(item, rollLoot(key, member, 1, index % 3, source, map))
          assert.equal(item.level, Math.min(lootMax, lootMin + index % 3))
          assert.ok(!item.set || item.set === PREHISTORIC_SET.id && ['rare', 'epic'].includes(item.rarity))
          assert.ok(item.rarity !== 'legendary' || item.variant === weapon.id && item.kind === weapon.kind)
          return item
        })
        const chosen = items.find(item => item.variant === weapon.id)!
        assert.ok(chosen)
        assert.equal(itemName(chosen), weapon.name)
        assert.equal(deriveStats({ ...member, items: [chosen], equipment: { weapon: chosen.id } }).prehistoricLegendary?.id, weapon.id)
        assert.equal(parseSavedItem(chosen, true), undefined)
        assert.equal(parseSavedItem({ ...chosen, variant: PREHISTORIC_LEGENDARIES.find(v => v.id !== weapon.id)!.id }, true, true), undefined)
        assert.deepEqual(parseSavedItem(chosen, true, true), chosen)
        assert.ok(items.some(item => item.set === PREHISTORIC_SET.id))
      }
      const newcomer = { ...hero, progression: { level: 32, xp: 0, points: pointBudget(32) } }
      assert.equal(rollLoot('cap', newcomer, 1, 2, 'boss', map)!.level, 32)
    }
  }
  assert.equal(rollLoot('reto', hero, 1, 2, 'boss', 'prehistoria-reto-dominio'), undefined)
  for (const map of ['bosque-fase-1', 'agua-fase-1', 'desierto-fase-1', 'dulces-fase-1']) {
    assert.ok(Array.from({ length: 300 }, (_, n) => rollLoot('ordinary-' + n, hero, 1, 0, 'boss', map)!)
      .every(item => item.set !== PREHISTORIC_SET.id && !PREHISTORIC_LEGENDARIES.some(weapon => weapon.id === item.variant)))
  }
})

test('Bastión primordial: umbrales de 2/3/5 piezas equipadas, distintas y legales', () => {
  const items = PREHISTORIC_SET.pieces.map(kind => ({ ...generateItem('fossil-' + kind, kind, 'rare', 40, () => .41), set: PREHISTORIC_SET.id }))
  for (let count = 0; count <= 5; count++) {
    const equipment = Object.fromEntries(items.slice(0, count).map(item => [item.kind, item.id])) as Partial<Record<Slot, string>>
    const withSet = deriveStats({ ...hero, items, equipment })
    const plain = deriveStats({ ...hero, items: items.map(item => ({ ...item, set: undefined })), equipment })
    assert.deepEqual(withSet.primeval, { count, life: count >= 2 ? 12 : 0, defense: count >= 3 ? .03 : 0, environmentDamage: count >= 5 ? .85 : 1 })
    assert.equal(withSet.life - plain.life, count >= 2 ? 12 : 0)
    assert.ok(Math.abs(withSet.defense - plain.defense - (count >= 3 ? .03 : 0)) < 1e-8)
    assert.ok(Math.abs(deriveStats({ ...hero, items, equipment, prehistoriaMastery: true }).defense - withSet.defense * 1.05) < 1e-8)
  }
  assert.equal(primevalBonuses(['belt', 'belt']).count, 1)
  assert.equal(parseSavedItem(items[0], true), undefined)
  assert.equal(parseSavedItem({ ...items[0], kind: 'ring' }, true, true), undefined)
  assert.ok(items.every(item => parseSavedItem(item, true, true)))
})

const event = (kind: 'basic' | 'special' | 'companion', time: number, x = 312) =>
  ({ kind, time, damage: 100, lifeRatio: .35, visible: true, alive: true, at: { x, y: 0 } })
const cast = (id: PrehistoricLegendary['id'], item = id): PrehistoricCast => ({
  prehistoricItem: item, prehistoricVariant: PREHISTORIC_LEGENDARIES.find(v => v.id === id), prehistoricOrigin: { x: 0, y: 0 }, prehistoricRange: 480,
})

test('Mandíbula: umbral de vida inclusivo, una prima por lanzamiento, daño positivo y por dueño', () => {
  const logic = new PrehistoricLegendaryCombat<object, object>()
  const day = 'obsidian-jaw', owner = {}, enemy = {}, teammate = {}
  const first = cast(day)
  assert.equal(logic.impact(owner, day, first, enemy, { ...event('basic', 1), visible: false }), 0)
  assert.equal(logic.impact(owner, day, first, enemy, { ...event('basic', 1), damage: 0 }), 0)
  assert.equal(logic.impact(owner, day, first, enemy, { ...event('basic', 1), alive: false }), 0)
  assert.equal(logic.impact(owner, day, first, enemy, event('basic', 1)), .45)
  assert.equal(logic.impact(owner, day, first, {}, event('basic', 2000)), 0)
  assert.equal(logic.impact(owner, day, cast(day), enemy, event('basic', 1800)), 0)
  assert.equal(logic.impact(teammate, day, cast(day), enemy, event('basic', 1800)), .45)
  assert.equal(logic.impact(owner, day, cast(day), enemy, { ...event('basic', 1801), lifeRatio: .350001 }), 0)
  assert.equal(logic.impact(owner, day, cast(day), enemy, event('basic', 1801)), .45)
})

test('Arco: 311 de 480 no activa y 312 sí; no aprovecha una perforación posterior', () => {
  const logic = new PrehistoricLegendaryCombat<object, object>()
  const id = 'titan-sinew-bow', owner = {}, enemy = {}, shot = cast(id)
  assert.equal(logic.impact(owner, id, shot, enemy, event('basic', 0, 311)), 0)
  assert.equal(logic.impact(owner, id, shot, {}, event('basic', 1, 420)), 0)
  assert.equal(logic.impact(owner, id, cast(id), enemy, event('basic', 2, 312)), .30)
  assert.equal(logic.impact(owner, id, cast(id), enemy, event('basic', 2001, 312)), 0)
  assert.equal(logic.impact(owner, id, cast(id), enemy, event('basic', 2002, 312)), .30)
})

test('Crónica: una sola marca por dueño/objetivo, ventana y recarga independientes; cambio de arma borra estado', () => {
  const logic = new PrehistoricLegendaryCombat<object, object>()
  const id = 'cataclysm-chronicle', owner = {}, a = {}, b = {}
  logic.impact(owner, id, cast(id), a, event('basic', 0))
  const miss = cast(id)
  assert.equal(logic.impact(owner, id, miss, b, event('special', 200)), 0)
  assert.equal(logic.impact(owner, id, miss, a, event('special', 300)), 0)
  assert.equal(logic.impact(owner, id, cast(id), a, event('special', 2800)), .30)
  logic.impact(owner, id, cast(id), b, event('basic', 3000))
  assert.equal(logic.impact(owner, id, cast(id), b, event('special', 4999)), 0)
  assert.equal(logic.impact(owner, id, cast(id), b, event('special', 5000)), .30)
  logic.impact(owner, id, cast(id), a, event('basic', 7000))
  logic.sync(owner, undefined)
  assert.equal(logic.impact(owner, id, cast(id), a, event('special', 7200)), 0)
  logic.impact(owner, id, cast(id), a, event('basic', 7500))
  assert.equal(logic.impact(owner, id, cast(id), a, event('special', 10301)), 0)
})

test('Cetro: solo la invocación aceptada activa su primer golpe; expirar no activa recarga', () => {
  const logic = new PrehistoricLegendaryCombat<object, object>()
  const id = 'ancestral-brood-scepter', owner = {}, other = {}, enemy = {}, attempt = cast(id), current = cast(id)
  logic.summon(owner, id, attempt, 0, false)
  assert.equal(logic.impact(owner, id, attempt, enemy, event('companion', 2)), 0)
  logic.summon(owner, id, current, 200, true)
  const replacement = cast(id)
  logic.summon(owner, id, replacement, 1200, true)
  assert.equal(logic.impact(owner, id, replacement, enemy, event('companion', 1300)), 0)
  assert.equal(logic.impact(other, id, current, enemy, event('companion', 1400)), 0)
  assert.equal(logic.impact(owner, id, current, enemy, event('companion', 5200)), .50)
  assert.equal(logic.impact(owner, id, current, {}, event('companion', 5200)), 0)
  logic.summon(owner, id, replacement, 8199, true)
  assert.equal(logic.impact(owner, id, replacement, enemy, event('companion', 8200)), 0)
  logic.summon(owner, id, replacement, 8200, true)
  assert.equal(logic.impact(owner, id, replacement, enemy, event('companion', 13201)), 0)
  const next = cast(id)
  logic.summon(owner, id, next, 13201, true)
  assert.equal(logic.impact(owner, id, next, enemy, event('companion', 13202)), .50)
})
