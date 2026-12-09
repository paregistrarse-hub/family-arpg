import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { ATTRIBUTES } from '../src/content/progression.ts'
import { DROP_RARITIES, ITEMS } from '../src/content/items.ts'
import { FOREST_DUNGEON as map } from '../src/content/maps/forest.ts'
import { dungeonParty, retryDungeon, startDungeon } from '../src/domain/dungeon.ts'
import { addToBackpack, affixPower, backpack, changeInventory, equipmentModifiers, itemModifiers, parseItem, transferItem, type Item } from '../src/domain/inventory.ts'
import { adventureRewards, generateItem, LOOT, rollLoot } from '../src/domain/loot.ts'
import { deriveStats, equipmentLossPenalty } from '../src/domain/progression.ts'
import type { Character } from '../src/domain/roster.ts'
import { combatRound } from '../src/game/save.ts'
import { legacySave, parseSave, collectDungeonLoot, recordDungeon, recordEquipment } from '../src/persistence/schema.ts'
import { partitionSave } from '../src/persistence/partition.ts'

const piece = (id = 'a', kind: Item['kind'] = 'helmet'): Item => ({ id, kind, rarity: 'common', level: 1, affixes: {} })
const hero = (id = 'lucero'): Character => ({ id, name: 'Lucero', species: 'panda', role: 'warrior', color: '#67edbc',
  skills: {}, equipment: {}, attributes: {}, progression: { level: 1, xp: 0, points: 0 } })
const profile = (characters: Character[]) => ({ id: 'grupo', name: 'Grupo', characters })

test('la mochila llena admite sustitución y conserva las dos piezas, pero bloquea desequipar y recoger', () => {
  const wearing = piece('equipped')
  const character = { ...hero(), equipment: { helmet: wearing.id },
    items: [wearing, ...Array.from({ length: 30 }, (_, index) => piece('bag-' + index))] }
  assert.equal(backpack(character).length, 30)
  assert.throws(() => changeInventory(character, { kind: 'unequip', slot: 'helmet' }), /llena/)
  assert.throws(() => addToBackpack(character, piece('new')), /sigue en el suelo/)
  const swapped = changeInventory(character, { kind: 'equip', id: 'bag-0' })
  assert.equal(swapped.equipment.helmet, 'bag-0')
  assert.equal(backpack(swapped).length, 30)
  assert.ok(backpack(swapped).some(item => item.id === wearing.id))
  const favored = changeInventory(swapped, { kind: 'favorite', id: wearing.id })
  assert.ok(favored.items!.find(item => item.id === wearing.id)?.favorite)
  assert.deepEqual(character.equipment, { helmet: 'equipped' })
})

test('ranura, clase, nivel y afijos se validan y deriveStats aplica caps al equipo', () => {
  const character = { ...hero(), items: [piece('bow', 'bow'), { ...piece('two'), level: 2 }, piece()] }
  assert.throws(() => changeInventory(character, { kind: 'equip', id: 'bow' }), /otra clase/)
  assert.throws(() => changeInventory(character, { kind: 'equip', id: 'two' }), /nivel 2/)
  const wearing = changeInventory(character, { kind: 'equip', id: 'a' })
  assert.equal(deriveStats(wearing).life, deriveStats(character).life + 4)
  assert.equal(deriveStats(wearing, { vitality: 10000 }).life, 360)
  assert.deepEqual(equipmentModifiers(wearing), { vitality: 2 })
  assert.equal(parseItem({ ...piece(), rarity: 'rare', affixes: { vitality: 2, luck: 2 } }), undefined)
  assert.equal(parseItem({ ...piece(), rarity: 'legendary' }), undefined)
  const unruly = { ...legacySave(), profiles: [profile([{ ...wearing, equipment: { boots: 'a' } }])] }
  assert.equal(parseSave(unruly), undefined)
})

test('el cambio de equipo conserva vida y maná absolutos y los límites también al recargar', () => {
  const before = { ...hero(), items: [piece()] }
  const after = changeInventory(before, { kind: 'equip', id: 'a' })
  const characters = [before.id]
  const data = { ...legacySave(), profiles: [profile([before])], arenas: [{ characters, round: combatRound(1) }],
    dungeons: [{ characters, dungeon: startDungeon(map, 1, 'salida') }] }
  const equipped = recordEquipment(data, before, after)
  const scaled = equipped.dungeons![0]!.dungeon.players[0]!.life * deriveStats(after).life / 100
  assert.ok(Math.abs(scaled - deriveStats(before).life) < 1e-8)
  const restored = recordEquipment(parseSave(equipped)!, after, before)
  assert.equal(restored.dungeons![0]!.dungeon.players[0]!.life, 100)
  assert.equal(restored.arenas[0]!.round.players[0]!.mana, 100)
})

test('botín personal de enemigo, cofre y victoria se acredita una vez y sigue disponible tras reintento', () => {
  const party = [hero('lucero'), hero('tormenta'), hero('ascua')]
  const characters = party.map(member => member.id)
  const base = { ...legacySave(), profiles: [profile(party)] }
  const state = startDungeon(map, 3, 'expedicion')
  const started = recordDungeon(base, map, characters, state)
  const first = recordDungeon(started, map, characters, { ...state, defeats: { 'entrada-1': 1 } })
  const drops = first.dungeons![0]!.loot!
  assert.equal(drops.length, 3)
  assert.equal(new Set(drops.map(drop => drop.item.id)).size, 3)
  assert.ok(drops.every(drop => drop.item.level === 1))
  const [drop] = drops
  assert.equal(collectDungeonLoot(first, map.id, characters, 'tormenta', drop!.item.id), undefined)
  const claimed = collectDungeonLoot(first, map.id, characters, drop!.owner, drop!.item.id)!
  assert.equal(collectDungeonLoot(claimed, map.id, characters, drop!.owner, drop!.item.id), undefined)
  const retry = retryDungeon(map, first.dungeons![0]!.dungeon)
  const retried = recordDungeon(claimed, map, characters, retry)
  assert.equal(retried.dungeons![0]!.loot!.length, 2)
  const complete = { ...retry, cleared: map.zones.flatMap(zone => zone.required), chests: [map.chests[0]!.id],
    players: dungeonParty(map.zones.at(-1)!.checkpoint, 3), checkpoint: 4 }
  const victory = recordDungeon(retried, map, characters, complete)
  assert.equal(victory.dungeons![0]!.loot!.length, 8)
  const exported = parseSave(JSON.parse(JSON.stringify(victory)))!
  assert.deepEqual(recordDungeon(exported, map, characters, complete).dungeons![0]!.loot, exported.dungeons![0]!.loot)
  const replay = recordDungeon(exported, map, characters, startDungeon(map, 3, 'otra-vuelta'))
  assert.ok(replay.dungeons![0]!.loot!.every(entry => entry.position.x === map.zones[0]!.checkpoint.x))
})

test('los objetos generados son reproducibles y usan clases y rarezas habilitadas', () => {
  const character = hero()
  for (let index = 0; index < 500; index++) {
    const id = 'drop-' + index
    const item = rollLoot(id, character, 1, 0)!
    assert.deepEqual(rollLoot(id, character, 1, 0), item)
    assert.ok(!('role' in ITEMS[item.kind]) || ITEMS[item.kind].role === character.role)
    assert.ok(parseItem(item))
    assert.ok(Object.keys(item.affixes).every(attribute => ATTRIBUTES.includes(attribute as typeof ATTRIBUTES[number])))
  }
})

test('los registros sellados se reutilizan y siguen verificando duplicados cruzados', () => {
  const first = { ...hero(), items: [piece()] }
  const state = startDungeon(map, 1, 'original')
  const data = { ...legacySave(), profiles: [profile([first])], arenas: [{ characters: [first.id], round: combatRound(1) }],
    dungeons: [{ characters: [first.id], dungeon: state }] }
  const current = parseSave(data, true)!
  assert.ok(Object.isFrozen(current.dungeons![0]!.dungeon.players))
  const next = parseSave({ ...current, profiles: [{ ...current.profiles[0]!, name: 'Actualizado' }] }, true)!
  const old = partitionSave(current, 'original', new Map())
  assert.equal(partitionSave(next, 'next', old.cache).rows.size, 1)
  const duplicate = { ...next, dungeons: [{ ...next.dungeons![0]!, loot: [{ owner: first.id, item: piece(), position: state.players[0] }] }] }
  assert.equal(parseSave(duplicate, true), undefined)
  const legacy = parseSave({ ...data, version: 6, profiles: [profile([{ ...hero(), equipment: { weapon: 'previa' } }])] })
  assert.equal(legacy?.profiles[0]?.characters[0]?.legacyEquipment?.weapon, 'previa')
})

test('legendarios del Bosque por clase y niveles iniciales, con mayor peso en jefe', () => {
  for (const [role, weapon] of [['warrior', 'sword'], ['archer', 'bow'], ['mage', 'spellbook'], ['summoner', 'scepter']] as const) {
    const character = { ...hero(), role }
    let normal = 0
    let boss = 0
    let sets = 0
    for (let index = 0; index < 600; index++) {
      const id = 'expedition-' + index
      const ordinary = rollLoot(id, character, 1, 0)!
      const elite = rollLoot(id, character, 1, 4, 'boss')!
      if (ordinary.rarity === 'legendary') normal++
      if (elite.rarity === 'legendary') {
        boss++
        assert.equal(elite.kind, weapon)
        assert.equal(elite.level, 1)
        assert.equal(Object.keys(elite.affixes).length, 3)
        assert.ok(parseItem(elite))
      }
      if (rollLoot(id, character, 1, 0, 'chest')?.set) sets++
    }
    assert.ok(normal > 0 && boss > normal)
    assert.ok(sets > 0 && sets < 600)
  }
  assert.equal(parseItem({ ...piece(), rarity: 'legendary', affixes: { strength: 1, luck: 1, energy: 1 } }), undefined)
  assert.equal(parseItem({ ...piece('a', 'orb'), set: 'guardian' }), undefined)
})

test('dos, tres y cinco piezas acumulan sus bonos y el guardado conserva la vida absoluta', () => {
  const items = (['helmet', 'armor', 'gloves', 'boots', 'belt'] as const).map(kind => ({ ...piece(kind, kind), set: 'guardian' as const }))
  let character: Character = { ...hero(), items }
  const snapshots = []
  for (const item of items) {
    character = changeInventory(character, { kind: 'equip', id: item.id })
    snapshots.push(deriveStats(character).guardian)
  }
  assert.deepEqual(snapshots.map(({ life, defense, recovery }) => [life, defense, recovery]),
    [[0, 0, 0], [8, 0, 0], [8, 0.04, 0], [8, 0.04, 0], [8, 0.04, 0.75]])
  const unequipped = changeInventory(character, { kind: 'unequip', slot: 'helmet' })
  const data = { ...legacySave(), profiles: [profile([unequipped])], arenas: [{ characters: [character.id], round: combatRound(1) }] }
  const next = parseSave(JSON.parse(JSON.stringify(recordEquipment(data, unequipped, character))))!
  assert.equal(next.profiles[0]?.characters[0]?.items?.[0]?.set, 'guardian')
  const ratio = next.arenas[0]!.round.players[0]!.life / 100
  assert.ok(Math.abs(ratio * deriveStats(character).life - deriveStats(unequipped).life) < 1e-8)
})

test('transferencia pura entre perfiles preserva piezas, favoritos, capacidad y restricciones', () => {
  const item: Item = { ...piece('arco', 'bow'), rarity: 'legendary', affixes: { defense: 1, energy: 1, luck: 2 } }
  const from = { ...hero('arquera'), role: 'archer' as const, items: [item] }
  const to = hero('guerrero')
  const party = [from.id, to.id]
  const profiles = [profile([from]), { ...profile([to]), id: 'segundo' }]
  const next = transferItem(profiles, party, from.id, to.id, item.id)
  assert.deepEqual(next[0]?.characters[0]?.items, [])
  assert.equal(next[1]?.characters[0]?.items?.[0], item)
  assert.throws(() => changeInventory(next[1]!.characters[0]!, { kind: 'equip', id: item.id }), /otra clase/)
  assert.throws(() => transferItem(next, party, from.id, to.id, item.id), /no está disponible/)
  assert.throws(() => transferItem(profiles, [from.id], from.id, to.id, item.id), /participante/)
  assert.throws(() => transferItem([profile([changeInventory(from, { kind: 'equip', id: item.id }), to])], party, from.id, to.id, item.id), /no está disponible/)
  assert.throws(() => transferItem([profile([changeInventory(from, { kind: 'favorite', id: item.id }), to])], party, from.id, to.id, item.id), /favorito/)
  assert.throws(() => transferItem([profile([from, { ...to, items: Array.from({ length: 30 }, (_, i) => piece('full-' + i)) }])],
    party, from.id, to.id, item.id), /llena/)
})

test('la mejora orientativa penaliza perder conjuntos y legendarios de cualquier mundo', () => {
  const ordinary = deriveStats(hero())
  for (const kind of ['guardian','reef','dynasty'] as const) {
    const equipped = kind === 'dynasty' ? { ...ordinary, dynasty: 1 } : { ...ordinary, [kind]: { ...ordinary[kind], count: 1 } }
    assert.equal(equipmentLossPenalty(equipped, ordinary), 10)
    assert.equal(equipmentLossPenalty(ordinary, equipped), 0)
  }
  const member = hero()
  for (const mapId of ['bosque-fase-1','agua-fase-1','desierto-fase-1']) {
    const item = Array.from({ length: 1500 }, (_, i) => rollLoot('comparison-' + i, member, 1, 0, 'boss', mapId)).find(item => item?.rarity === 'legendary')!
    assert.ok(item)
    const equipped = deriveStats({ ...member, items: [item], equipment: { weapon: item.id } })
    assert.equal(equipmentLossPenalty(equipped, ordinary), 10)
    assert.equal(equipmentLossPenalty(equipped, equipped), 0)
  }
})

test('los legendarios de cualquier nivel superan el presupuesto de atributos de las rarezas inferiores sin alterar sus afijos guardados', () => {
  const total = (item: Item) => Object.values(itemModifiers(item)).reduce((sum, value) => sum + value, 0)
  for (const kind of ['sword', 'bow', 'spellbook', 'scepter'] as const) {
    for (let level = 1; level <= 50; level++) {
      const old = generateItem('legend-old', kind, 'epic', level, () => 0)
      const legendary: Item = { ...old, rarity: 'legendary' }
      const stored = JSON.stringify(legendary)
      for (const upgrade of [undefined, 1, 5]) {
        const effective = { ...legendary, upgrade }
        const bonus = itemModifiers(effective)
        for (const attribute of Object.keys(legendary.affixes) as (keyof Item['affixes'])[]) {
          assert.equal(bonus[attribute], affixPower(level))
        }
        for (const rarity of DROP_RARITIES.filter(r => r !== 'legendary')) {
          const best = { ...generateItem('lower-best', kind, rarity, level, () => .99999), upgrade }
          assert.ok(total(effective) >= total(best) + affixPower(level))
        }
        assert.ok(parseItem(effective))
      }
      assert.equal(JSON.stringify(legendary), stored)
      const fresh = generateItem('legend-new', kind, 'legendary', level, () => 0)
      assert.ok(Object.values(fresh.affixes).every(value => value === affixPower(level)))
      assert.deepEqual(itemModifiers(fresh), itemModifiers(legendary))
    }
  }
})

test('abrir un cofre antes del combate no consume el botín garantizado de la primera baja', () => {
  const member = hero()
  const pack = map.encounters[0]!
  const run = Array.from({ length: 100 }, (_, i) => 'chest-first-' + i).find(id =>
    !rollLoot(`loot-${id}-enemy-${pack.id}-0-${member.id}`, member, LOOT.killChance, 0))!
  assert.ok(run)
  const prior = { ...startDungeon(map, 1, run), chests: [map.chests[0]!.id] }
  const next = { ...prior, defeats: { [pack.id]: 1 } }
  const reward = adventureRewards(map, [member], next, prior, [])
  assert.equal(reward.loot.length, 1)
  assert.equal(adventureRewards(map, [member], next, next, reward.loot).loot.length, 1)
})
