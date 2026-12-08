import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { DESERT, DESERT_PHASES } from '../src/content/desert/catalog.ts'
import { DESERT_STARS, DESERT_VARIANTS } from '../src/content/desert/rules.ts'
import { dungeonMap } from '../src/content/maps/index.ts'
import { WATER_PHASES } from '../src/content/water/catalog.ts'
import { FOREST_PHASES } from '../src/content/forest-campaign.ts'
import { campaignCompletionNotice, campaignUnlocked, challengePassed, portalProgress } from '../src/domain/campaign.ts'
import { dungeonXp, parseDungeon, startDungeon } from '../src/domain/dungeon.ts'
import { dungeonWildlife } from '../src/domain/wildlife.ts'
import { deriveStats, grantXp } from '../src/domain/progression.ts'
import { generateItem, rollLoot, lootRarityWeight, enemyRewardSource, adventureRewards } from '../src/domain/loot.ts'
import { itemName, parseItem } from '../src/domain/inventory.ts'
import type { Character, PlayerProfile } from '../src/domain/roster.ts'
import { legacySave, parseSave, recordDungeon } from '../src/persistence/schema.ts'

const hero: Character = { id: 'hero-desert', name: 'Coral', role: 'archer', species: 'monkey', color: '#67edbc',
  progression: { level: 16, xp: 0, points: 30 }, skills: {}, equipment: {}, attributes: {} }
const family: PlayerProfile = { id: 'family-desert', name: 'Familia', characters: [hero],
  forestVictories: FOREST_PHASES.map(p => p.id), waterVictories: WATER_PHASES.map(p => p.id) }

test('20 rutas del Desierto, desbloqueo por equipo, nivel 24 y migración de v12', () => {
  assert.equal(new Set(DESERT_VARIANTS.map(map => map.id)).size, 20)
  const guest = { ...family, id: 'guest', waterVictories: [], characters: [{ ...hero, id: 'guest' }] }
  assert.equal(portalProgress([family, guest], [hero.id, 'guest'], 'desert').available, false)
  const imported = parseSave({ ...legacySave(), version: 12, profiles: [family] })!
  assert.equal(imported.version, 13)
  assert.ok(campaignUnlocked(imported.profiles, [hero.id], DESERT_PHASES[0].id))
  let progress = imported
  let xp = 0
  for (const phase of DESERT_PHASES) {
    const map = dungeonMap(phase.id)!
    const saved = startDungeon(map, 1, 'desert-test')
    assert.ok(parseDungeon(saved, 1))
    const wildlife = dungeonWildlife(map, saved.run)
    assert.ok(wildlife.length >= 4 && wildlife.length <= 8, `${phase.id} tiene ${wildlife.length}`)
    assert.deepEqual(wildlife, dungeonWildlife(map, saved.run))
    saved.cleared = map.zones.flatMap(zone => zone.required)
    xp += dungeonXp(map, saved)
    progress = recordDungeon(progress, map, [hero.id], saved)
  }
  assert.equal(xp, 31550)
  assert.equal(grantXp(hero.progression, xp).level, 24)
  assert.equal(parseSave(progress)?.profiles[0]?.desertVictories?.length, 5)
  assert.equal(campaignUnlocked(progress.profiles, [hero.id], 'desierto-fase-1-veteran'), true)
  assert.equal(campaignUnlocked(progress.profiles, [hero.id], 'desierto-fase-1-heroic'), false)
})

test('las tres maestrías comprueban trampas, caídas, cofres y especiales', () => {
  for (const star of DESERT_STARS) {
    const map = dungeonMap(star.mapId)!
    const save = startDungeon(map, star.minimum, 'desert-test')
    save.cleared = map.zones.flatMap(zone => zone.required)
    save.chests = map.chests.map(chest => chest.id)
    assert.equal(challengePassed(star.id, map, save), true)
    if (star.id === 'desierto-dominio') save.bossSpecials = 1
    else if (star.id === 'desierto-intocable') save.trapHits = 1
    else save.stats[0]!.downs = 1
    assert.equal(challengePassed(star.id, map, save), false)
  }
})

test('el botín del Desierto valida los cuatro legendarios y los bonos de Dinastía eterna', () => {
  for (const weapon of DESERT.items.legendaries) {
    const member = { ...hero, role: weapon.class }
    const legendary = Array.from({ length: 800 }, (_, n) =>
      rollLoot('desert-roll-' + n, member, 1, 2, 'boss', 'desierto-fase-5-legendary'))
      .find(item => item?.variant === weapon.id)!
    assert.ok(legendary)
    assert.equal(itemName(parseItem(legendary)!), weapon.name)
  }
  const baseline = deriveStats(hero)
  const pieces = (['helmet','armor','gloves','boots','belt'] as const).map(kind => ({
    ...generateItem('dynasty-' + kind, kind, 'rare', 16, () => .41), set: 'eternal-dynasty' as const,
  }))
  const stats = deriveStats({ ...hero, desertMastery: true, items: pieces,
    equipment: Object.fromEntries(pieces.map(item => [item.kind, item.id])) })
  assert.ok(pieces.every(parseItem))
  assert.equal(stats.dynasty, 5)
  assert.ok(stats.defense >= baseline.defense + .03)
  assert.ok(stats.damage.special >= baseline.damage.special * 1.1)
  assert.equal(stats.manaRegen, 1.05 * 1.08)
})

test('botín y oro usan la misma política en los tres mundos', () => {
  for (const [tier, weight] of [['',1], ['-veteran',1.5], ['-heroic',2.25], ['-legendary',3]] as const) {
    for (const prefix of ['bosque', 'agua', 'desierto']) {
      const id = prefix + '-fase-1' + tier
      assert.equal(lootRarityWeight(id, 'common', 50), 50)
      assert.equal(lootRarityWeight(id, 'uncommon', 28), 28)
      assert.equal(lootRarityWeight(id, 'rare', 15), 15 * weight)
      assert.equal(lootRarityWeight(id, 'epic', 6), 6 * weight)
      assert.equal(lootRarityWeight(id, 'legendary', 5), 5 * weight)
    }
  }
  assert.equal(enemyRewardSource(), 'normal')
  for (const boss of ['spider','crab-captain','shark','temple-guardian','ant-queen'] as const) assert.equal(enemyRewardSource(boss), 'miniboss')
  for (const boss of ['guardian','kraken','eternal-pharaoh'] as const) assert.equal(enemyRewardSource(boss), 'boss')
  for (const phase of DESERT_PHASES) {
    const map = dungeonMap(phase.id)!
    const boss = map.encounters.find(pack => pack.boss)
    if (!boss) continue
    const save = startDungeon(map, 1, 'boss-gold')
    const next = { ...save, defeats: { [boss.id]: 1 } }
    assert.equal(adventureRewards(map, [hero], next, save, []).gold, boss.boss!.appearance === 'eternal-pharaoh' ? 40 : 20)
    assert.equal(adventureRewards(map, [hero], next, next, []).gold, 0)
  }
})

test('los anuncios de finalización reflejan los portales publicados', () => {
  assert.match(campaignCompletionNotice('forest'), /Mareas|mareas/)
  assert.match(campaignCompletionNotice('water'), /Desierto perdido.*abierto/)
  assert.doesNotMatch(campaignCompletionNotice('water'), /Próximamente/)
  assert.match(campaignCompletionNotice('desert'), /Desierto perdido completado.*dulces.*Próximamente/)
})
