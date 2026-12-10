// Run from the repository root with Node 24 and Playwright Chromium installed:
//   node scripts/validate-candy-mastery.mjs
// Optionally select a locally installed Chromium via PLAYWRIGHT_CHROMIUM_EXECUTABLE.
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const fixture = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
let browser
try {
  await fixture.listen()
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
    args: ['--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  const url = fixture.resolvedUrls.local[0] + 'candy-mastery-proof.html'
  await page.route(url, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const started = performance.now()
  const evidence = await page.evaluate(async () => {
    const { exerciseDungeon } = await import('/tests/fixtures/dungeon-probe.mjs')
    const { masteryCommand } = await import('/tests/fixtures/candy-mastery-driver.mjs')
    const { WORLDS } = await import('/src/content/worlds.ts')
    const { dungeonMap } = await import('/src/content/maps/index.ts')
    const { challengePassed } = await import('/src/domain/campaign.ts')
    const { deriveStats, pointBudget } = await import('/src/domain/progression.ts')
    const { legacySave, parseImport, recordMastery } = await import('/src/persistence/schema.ts')
    const seed = 169
    const mapId = 'dulces-fase-5-heroic'
    const star = 'dulces-dominio'
    const character = { id: 'archer', role: 'archer', species: 'panda', name: 'Arquería', color: '#67edbc',
      skills: { basic: 'piercing-arrow', special: 'root-trap' }, equipment: {}, attributes: {},
      progression: { level: 32, xp: 0, points: pointBudget(32) } }
    const ids = [character.id]
    const run = await exerciseDungeon([character.role], { mapId, characters: [character], normal: true, challenge: true,
      star, candyMasteryProbe: true, driver: masteryCommand, metrics: true, seed, maxSteps: 90000 })
    const map = dungeonMap(mapId)
    const victories = Object.fromEntries(Object.values(WORLDS).map(world => [world.victories, world.phases.map(phase => phase.id)]))
    const initial = { ...legacySave(), profiles: [{ id: 'profile', name: 'Familia', characters: [character],
      ...victories, candyStars: ['dulces-sin-quemaduras', 'dulces-equipo'] }] }
    const credited = recordMastery(initial, ids, star, map, run.snapshot)
    const restored = credited && parseImport(JSON.stringify(credited), legacySave()).data?.profiles[0]
    return { seed, phase: run.phase, checkpoint: run.snapshot.checkpoint, cleared: run.snapshot.cleared.length,
      bossHp: run.highestBossLife, activeBossMs: Object.values(run.telemetry.bosses)[0]?.activeMs,
      combatMs: run.telemetry.combatMs, elapsedMs: run.snapshot.elapsed, traps: run.snapshot.trapHits,
      hits: run.snapshot.bossHits, patterns: run.snapshot.bossPatterns, downs: run.snapshot.stats[0].downs,
      damageReceived: run.snapshot.stats[0].received, passed: challengePassed(star, map, run.snapshot),
      stars: restored?.candyStars, mastery: restored?.characters[0]?.candyMastery,
      speedBefore: deriveStats(character).speed, speedAfter: restored && deriveStats(restored.characters[0]).speed }
  })
  console.log(JSON.stringify({ ...evidence, wallMs: Math.round(performance.now() - started) }, null, 2))
  assert.deepEqual(errors, [])
  assert.equal(evidence.phase, 'victory')
  assert.equal(evidence.cleared, 9)
  assert.equal(evidence.bossHp, 14720)
  assert.equal(evidence.hits, 0)
  assert.equal(evidence.downs, 0)
  assert.deepEqual(evidence.patterns, ['scepter-sweep', 'sugar-fracture', 'nightmare-bolts'])
  assert.equal(evidence.passed, true)
  assert.deepEqual(evidence.stars, ['dulces-sin-quemaduras', 'dulces-equipo', 'dulces-dominio'])
  assert.equal(evidence.mastery, true)
  assert.equal(evidence.speedAfter, evidence.speedBefore * 1.05)
} finally {
  await browser?.close()
  await fixture.close()
}
