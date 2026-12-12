import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { FOREST_PHASES } from '../src/content/forest-campaign.ts'
import { dungeonMap } from '../src/content/maps/index.ts'
import { WATER_PHASES } from '../src/content/water/catalog.ts'
import { WATER_STARS, waterChallengeMap } from '../src/content/water/rules.ts'
import { campaignUnlocked, challengeCharacter, challengeUnlocked, dungeonRouteUnlocked, nextCampaignMap, playableWorld, portalProgress } from '../src/domain/campaign.ts'
import { startDungeon } from '../src/domain/dungeon.ts'
import { changeInventory, itemName, parseItem, transferItem } from '../src/domain/inventory.ts'
import { rollLoot } from '../src/domain/loot.ts'
import { deriveStats } from '../src/domain/progression.ts'
import { addCharacter, type Character, type PlayerProfile } from '../src/domain/roster.ts'
import { readEnemyManifest } from '../src/graphics/enemy-manifest.ts'
import { legacySave, parseImport, parseSave, recordDungeon, recordMastery } from '../src/persistence/schema.ts'

const forestVictories = FOREST_PHASES.map(phase => phase.id)
const waterVictories = WATER_PHASES.map(phase => phase.id)
const hero: Character = { id: 'hero', name: 'Bruma', species: 'tiger', role: 'warrior', color: '#67edbc',
  progression: { level: 16, points: 30, xp: 0 }, equipment: {}, skills: {}, attributes: {}, gold: 70 }
const bestiary = JSON.parse(readFileSync(new URL('../public/art/enemies/water/manifest.json', import.meta.url), 'utf8'))
const profiles = (): PlayerProfile[] => [
  { id: 'familia', name: 'Familia', characters: [hero], forestVictories: [...forestVictories] },
  { id: 'visita', name: 'Visita', characters: [{ ...hero, id: 'guest' }] },
]

test('la plaza distingue contenido, acceso de todo el equipo, campaña completa y maestría', () => {
  const [family, visitor] = profiles()
  const experienced = { ...family!, waterVictories, waterStars: WATER_STARS.map(star => star.id) }
  const team = [experienced, visitor!]
  assert.equal(portalProgress(team, ['hero', 'guest'], 'forest').available, true)
  const mixed = portalProgress(team, ['hero', 'guest'], 'water')
  assert.equal(mixed.available, false)
  assert.deepEqual(mixed.missing, ['Visita'])
  const solo = portalProgress(team, ['hero'], 'water')
  assert.equal(solo.complete, true)
  assert.equal(solo.mastered, true)
  assert.deepEqual(solo.members, [{ name: 'Familia', wins: 5, stars: 3, tier: 'adventurer' }])
  assert.equal(dungeonRouteUnlocked(team, ['hero', 'guest'], { mapId: waterVictories[0]! }), false)
  assert.equal(dungeonRouteUnlocked(team, ['hero'], { mapId: waterVictories[0]!, star: 'agua-dominio' }), false)
  assert.equal(playableWorld('planet'),'planet')
  assert.equal(dungeonRouteUnlocked(team,['hero'],{mapId:'planeta-fase-1'}),false)
  for (const id of ['constructor']) {
    assert.equal(playableWorld(id), undefined)
    assert.equal(dungeonRouteUnlocked(team, ['hero'], { mapId: id }), false)
  }
})

test('una vuelta de Agua sin cofres alcanza nivel 16 y no vuelve a pagar progresos ya guardados', () => {
  const [profile] = profiles()
  let save = { ...legacySave(), profiles: [{ ...profile!, characters: [{ ...hero,
    progression: { level: 8, xp: 0, points: 14 },
  }] }] }
  const ids = ['hero']
  for (const id of waterVictories) {
    const map = dungeonMap(id)!
    const run = startDungeon(map, 1, id)
    run.cleared = [...map.zones[0]!.required]
    const partial = recordDungeon(save, map, ids, run)
    const reloaded = parseImport(JSON.stringify(partial), legacySave()).data
    assert.deepEqual(recordDungeon(reloaded, map, ids, run), reloaded)
    const finished = { ...run, cleared: map.zones.flatMap(zone => [...zone.required]) }
    save = recordDungeon(reloaded, map, ids, finished)
    assert.deepEqual(recordDungeon(save, map, ids, finished), save)
  }
  assert.deepEqual(save.profiles[0]?.waterVictories, waterVictories)
  assert.deepEqual(save.profiles[0]?.characters[0]?.progression, { level: 16, xp: 41, points: 30 })
})

test('v10 conserva el Bosque y cada perfil debe desbloquear Agua antes de guardar rutas de v11', () => {
  const members = profiles()
  const forest = dungeonMap(forestVictories[0]!)!
  const water = dungeonMap(waterVictories[0]!)!
  const old = { ...legacySave(), version: 10, profiles: members,
    dungeons: [{ characters: ['hero'], dungeon: startDungeon(forest, 1, 'forest-v10') }] }
  const upgraded = parseImport(JSON.stringify(old), legacySave()).data
  assert.equal(upgraded.version, 16)
  assert.deepEqual(upgraded.profiles[0]?.forestVictories, forestVictories)
  assert.equal(upgraded.profiles[0]?.characters[0]?.gold, 70)
  assert.equal(campaignUnlocked(upgraded.profiles, ['hero', 'guest'], water.id), false)
  assert.equal(campaignUnlocked(upgraded.profiles, ['hero'], water.id), true)
  assert.equal(campaignUnlocked(upgraded.profiles, ['hero'], waterVictories[1]!), false)
  const run = startDungeon(water, 1, 'water-v11')
  run.cleared = water.zones.flatMap(zone => [...zone.required])
  const advanced = recordDungeon(upgraded, water, ['hero'], run)
  assert.deepEqual(advanced.profiles[0]?.waterVictories, [water.id])
  assert.equal(advanced.profiles[1]?.waterVictories, undefined)
  assert.equal(nextCampaignMap(water.id), waterVictories[1])
  assert.equal(campaignUnlocked(advanced.profiles, ['hero'], waterVictories[1]!), true)
  assert.deepEqual(advanced.dungeons?.map(entry => entry.dungeon.run), ['water-v11', 'forest-v10'])
  const replay = parseImport(JSON.stringify(advanced), legacySave()).data
  assert.deepEqual(replay, parseSave(advanced))
  assert.equal(parseSave({ ...advanced, version: 10 }), undefined)
  assert.equal(parseSave({ ...advanced, profiles: [{ ...advanced.profiles[0], forestVictories: [] }, advanced.profiles[1]] }), undefined)
  assert.deepEqual(recordDungeon(advanced, water, ['hero'], run), advanced)
})

test('las tres estrellas acuáticas solo se asignan a perfiles participantes y se acumulan con el Bosque', () => {
  const members = profiles()
  members[0] = { ...members[0]!, waterVictories, forestStars: ['sin-dano', 'equipo-unido', 'contrarreloj'] }
  members[1] = { ...members[1]!, forestVictories, waterVictories }
  const save = parseSave({ ...legacySave(), profiles: members })!
  assert.equal(challengeUnlocked(save.profiles, ['hero'], 'agua-equipo'), false)
  const normalized = challengeCharacter({ ...hero, forestMastery: true, waterMastery: true }, 'agua-dominio')
  assert.equal(normalized.progression.level, 16)
  assert.equal(normalized.forestMastery, undefined)
  assert.equal(normalized.waterMastery, undefined)
  let result = save
  for (const { id, minimum } of WATER_STARS) {
    const ids = minimum === 2 ? ['hero', 'guest'] : ['hero']
    const map = dungeonMap(waterChallengeMap(id))!
    const run = startDungeon(map, ids.length, id)
    run.cleared = map.zones.flatMap(zone => [...zone.required])
    run.chests = map.chests.map(chest => chest.id)
    run.elapsed = 110_000
    result = recordMastery(result, ids, id, map, run)!
    assert.ok(result)
    assert.equal(recordMastery(result, ids, id, map, run), result)
  }
  assert.equal(result.dungeons, undefined)
  assert.deepEqual(result.profiles[1]?.waterStars, ['agua-equipo'])
  const member = result.profiles[0]!.characters[0]!
  assert.equal(member.waterMastery, true)
  assert.equal(member.gold, hero.gold)
  assert.equal(deriveStats(member).life, Math.round(deriveStats(hero).life * 1.05))
  assert.ok(Math.abs(deriveStats(member).haste - deriveStats(hero).haste - .05) < 1e-10)
  const created = addCharacter(result.profiles, 'familia', { name: 'Peque', role: 'mage', species: 'panda', color: '#78ccdd' }, 'new')
  assert.equal(parseSave({ ...result, profiles: created })?.profiles[0]?.characters[1]?.waterMastery, true)
})

test('los cuatro legendarios conservan identidad en equipamiento, transferencia y guardados', () => {
  const roles = ['warrior', 'archer', 'mage', 'summoner'] as const
  const expected = ['tide-sword', 'coral-bow', 'abyss-grimoire', 'current-scepter']
  for (const [index, role] of roles.entries()) {
    const owner = { ...hero, role }
    const loot = Array.from({ length: 500 }, (_, i) => rollLoot(`water-${role}-${i}`, owner, 1, 2, 'boss', 'agua-fase-5'))
      .find(item => item?.rarity === 'legendary')!
    assert.equal(loot.variant, expected[index])
    assert.deepEqual(parseItem(loot), loot)
    assert.equal(parseItem({ ...loot, kind: 'helmet' }), undefined)
    const equipped = changeInventory({ ...owner, items: [loot] }, { kind: 'equip', id: loot.id })
    assert.equal(deriveStats(equipped).tideLegendary?.id, expected[index])
    assert.equal(deriveStats(equipped).legendary, undefined)
    assert.ok(itemName(loot).length > 6)
    const from = [{ ...profiles()[0]!, characters: [{ ...owner, items: [loot] }] }, profiles()[1]!]
    const transfer = transferItem(from, ['hero', 'guest'], 'hero', 'guest', loot.id)
    assert.equal(transfer[1]?.characters[0]?.items?.[0]?.variant, expected[index])
  }
  const set = Array.from({ length: 100 }, (_, i) => rollLoot(`reef-${i}`, hero, 1, 2, 'chest', 'agua-fase-5'))
    .filter(piece => piece?.set === 'ancestral-reef')
  assert.ok(set.length > 0)
  assert.ok(set.every(piece => parseItem(piece)?.set === 'ancestral-reef'))
  const pieces = new Map(Array.from({ length: 500 }, (_, i) => rollLoot(`reef-full-${i}`, hero, 1, 2, 'chest', 'agua-fase-5'))
    .filter(piece => piece?.set === 'ancestral-reef').map(piece => [piece!.kind, piece!]))
  assert.equal(pieces.size, 5)
  const geared = { ...hero, items: [...pieces.values()], equipment: Object.fromEntries([...pieces].map(([kind, piece]) => [kind, piece.id])) }
  assert.deepEqual(deriveStats(geared).reef, { count: 5, life: 8, defense: .04, recovery: .75 })
  assert.equal(deriveStats(geared).guardian.count, 0)
})

test('el cargador compartido admite las 192 celdas y separa los dos bestiarios', () => {
  const { enemies } = readEnemyManifest(bestiary, 'water')
  assert.equal(enemies.size, 8)
  for (const [id, sheet] of enemies) {
    assert.equal(Object.keys(sheet.clips).length, 4)
    assert.equal(Object.values(sheet.clips).flatMap(clip => clip!.frames).length, 24)
    const png = readFileSync(new URL(`../public/art/enemies/water/${id}.png`, import.meta.url))
    assert.ok(png.readUInt32BE(16) <= 2048 && png.readUInt32BE(20) <= 2048)
  }
  assert.equal(readEnemyManifest(bestiary).enemies.size, 0)
})
