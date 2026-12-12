import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { FOREST_DUNGEON as map } from '../src/content/maps/forest.ts'
import { VILLAGE_ALPHA as V } from '../src/content/village-alpha.ts'
import { dungeonParty, retryDungeon, startDungeon } from '../src/domain/dungeon.ts'
import { changeInventory, type Item } from '../src/domain/inventory.ts'
import { deriveStats } from '../src/domain/progression.ts'
import type { Character } from '../src/domain/roster.ts'
import { goldOf, merchantStock, openStock, villageOrder } from '../src/domain/village.ts'
import { buyPrice, sellPrice } from '../src/domain/village-pricing.ts'
import { legacySave, parseSave, recordDungeon, recordEquipment } from '../src/persistence/schema.ts'

const hero = (id: string, gold = 0): Character => ({ id, name: id, species: 'panda', role: 'warrior',
  color: '#67edbc', progression: { level: 1, xp: 0, points: 0 }, equipment: {}, skills: {}, attributes: {}, gold })
const piece = (id: string): Item => ({ id, kind: 'helmet', rarity: 'common', level: 1, affixes: {} })
const save = (...characters: Character[]) => ({ ...legacySave(), profiles: [{ id: 'familia', name: 'Familia', characters }] })
const owner = (data: ReturnType<typeof save>) => data.profiles[0]!.characters[0]!

test('migra v7 sin oro retroactivo ni pérdida de equipo y rechaza saldos e instancias de stock duplicadas', () => {
  const started = startDungeon(map, 1, 'vuelta-v7')
  const active = { ...started, defeats: { 'entrada-1': 1 } }
  const old = { ...save({ ...hero('Forja'), items: [piece('viejo')], equipment: { helmet: 'viejo' } }),
    version: 7, dungeons: [{ characters: ['Forja'], dungeon: active }] }
  const migrated = parseSave(JSON.parse(JSON.stringify(old)))!
  assert.equal(migrated.version, 16)
  assert.equal(goldOf(owner(migrated)), 0)
  assert.equal(owner(migrated).equipment.helmet, 'viejo')
  assert.equal(goldOf(owner(recordDungeon(migrated, map, ['Forja'], active))), 0)
  assert.equal(parseSave(save(hero('Forja', V.maxGold + 1))), undefined)
  const open = openStock(hero('Forja'))
  const offer = merchantStock(open)[0]!.item
  assert.equal(parseSave(save(open, { ...hero('Viento'), items: [offer] })), undefined)
  const pending = { ...save(open), dungeons: [{ characters: [open.id], dungeon: started,
    loot: [{ owner: open.id, item: offer, position: started.players[0] }] }] }
  assert.equal(parseSave(pending), undefined)
})

test('bajas, cofre y victoria abonan una vez por vuelta a cada participante y respetan el tope', () => {
  const ids = ['Forja', 'Viento']
  const start = startDungeon(map, 2, 'vuelta')
  const data = recordDungeon(save(openStock(hero('Forja')), hero('Viento', V.maxGold - 1)), map, ids, start)
  const saved = recordDungeon(data, map, ids, { ...start, defeats: { 'entrada-1': 1 }, chests: [map.chests[0]!.id] })
  assert.equal(goldOf(owner(saved)), 12)
  assert.equal(saved.profiles[0]!.characters[1]!.gold, V.maxGold)
  const retry = retryDungeon(map, saved.dungeons![0]!.dungeon)
  assert.equal(goldOf(owner(recordDungeon(saved, map, ids, retry))), 12)
  const bosses = map.encounters.filter(pack => pack.boss)
  const snapshot = { ...retry, defeats: { ...retry.defeats, ...Object.fromEntries(bosses.map(pack => [pack.id, 1])) },
    cleared: map.zones.flatMap(zone => zone.required), checkpoint: map.zones.length - 1,
    players: dungeonParty(map.zones.at(-1)!.checkpoint, 2) }
  const victory = recordDungeon(saved, map, ids, snapshot)
  assert.equal(goldOf(owner(victory)), 12 + 20 + 40 + 25)
  assert.equal(owner(victory).stock?.rotation, 1)
  assert.equal(owner(recordDungeon(victory, map, ids, snapshot)).stock?.rotation, 1)
  assert.equal(goldOf(owner(recordDungeon(victory, map, ids, startDungeon(map, 2, 'nueva')))), 97)
})

test('mercader estable con arma, secundario y cuatro piezas compartidas, sin reponer compras', () => {
  const character = openStock(hero('Forja', 1000))
  const offers = merchantStock(character)
  assert.equal(offers.length, 6)
  assert.deepEqual(offers.slice(0, 2).map(entry => entry.item.kind), ['sword', 'shield'])
  assert.equal(new Set(offers.map(({ item }) => item.id)).size, 6)
  const item = offers[0]!.item
  const buy = { kind: 'buy' as const, id: item.id }
  const purchased = villageOrder(character, buy)
  assert.equal(goldOf(purchased), 1000 - buyPrice(item))
  assert.deepEqual(purchased.items, [item])
  const restored = owner(parseSave(JSON.parse(JSON.stringify(save(purchased))))!)
  assert.deepEqual(merchantStock(restored), offers.slice(1))
  assert.throws(() => villageOrder(restored, buy), /disponible/)
  assert.throws(() => villageOrder({ ...character, gold: 0 }, buy), /insuficiente/)
  assert.throws(() => villageOrder({ ...character, items: Array.from({ length: 30 }, (_, i) => piece(`a-${i}`)) }, buy), /llena/)
  const sold = villageOrder(restored, { kind: 'sell', id: item.id })
  assert.equal(goldOf(sold), goldOf(purchased) + sellPrice(item))
  assert.deepEqual(merchantStock(sold), offers.slice(1))
  assert.throws(() => villageOrder({ ...restored, gold: V.maxGold }, { kind: 'sell', id: item.id }), /Límite/)
})

test('venta protegida y herrero hasta +5 conservan identidad, precio de venta y vida absoluta', () => {
  const item = { ...piece('a'), rarity: 'rare' as const, affixes: { defense: 1, energy: 1 } }
  const character = { ...hero('Forja', 1000), items: [item] }
  const sell = { kind: 'sell' as const, id: item.id }
  assert.throws(() => villageOrder(character, sell), /Confirma/)
  assert.throws(() => villageOrder({ ...character, items: [{ ...item, favorite: true }] }, { ...sell, confirmed: true }), /favorito/)
  const equipped = changeInventory(character, { kind: 'equip', id: item.id })
  assert.throws(() => villageOrder(equipped, { ...sell, confirmed: true }), /disponible/)
  let target = equipped
  for (let count = 0; count < 5; count++) target = villageOrder(target, { kind: 'upgrade', id: item.id })
  const improved = target.items![0]!
  assert.equal(improved.upgrade, 5)
  assert.deepEqual({ ...improved, upgrade: undefined }, { ...item, upgrade: undefined })
  assert.equal(sellPrice(improved), sellPrice(item))
  assert.throws(() => villageOrder(target, { kind: 'upgrade', id: item.id }), /máxima/)
  const before = recordDungeon(save(equipped), map, [equipped.id], startDungeon(map, 1, 'forja'))
  const saved = parseSave(JSON.parse(JSON.stringify(recordEquipment(before, equipped, target))))!
  const ratio = saved.dungeons![0]!.dungeon.players[0]!.life / 100
  assert.ok(Math.abs(ratio * deriveStats(target).life - deriveStats(equipped).life) < 1e-8)
  assert.equal(owner(saved).items?.[0]?.upgrade, 5)
})
