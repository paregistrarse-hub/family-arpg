import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const root = process.env.WILDVERSE_BALANCE_ROOT ?? process.cwd()
const server = await createServer({ root, server: { host: '127.0.0.1', port: 0 } })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined })
  const page = await browser.newPage()
  const url = server.resolvedUrls.local[0] + 'balance-probe.html'
  await page.route(url, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url)
  const trio = ['warrior', 'archer', 'summoner']
  const duo = ['archer', 'mage']
  const cases = [
    ...[1, 2, 3, 4, 5].flatMap((phase, index) => [
      [`bosque-fase-${phase}`, [1, 2, 4, 5, 7][index], trio],
      [`agua-fase-${phase}`, [9, 10, 12, 14, 15][index], trio],
    ]),
    ...['warrior', 'archer', 'mage', 'summoner'].map(role => ['agua-fase-1', 9, [role]]),
    ['bosque-fase-3', 4, duo], ['agua-fase-3', 12, duo],
    ...['veteran', 'heroic', 'legendary'].flatMap((tier, index) => [
      [`bosque-fase-1-${tier}`, [9, 12, 16][index], trio],
      [`agua-fase-1-${tier}`, [15, 18, 22][index], trio],
    ]),
  ]
  console.log(JSON.stringify({ chromium: browser.version(), renderer: 'Canvas 2D', deltaMs: 1000 / 60 }))
  for (const [mapId, level, roles] of cases) {
    const result = await page.evaluate(async ({ mapId, level, roles }) => {
      const { exerciseDungeon } = await import('/tests/fixtures/dungeon-probe.mjs')
      const { dungeonMap } = await import('/src/content/maps/index.ts')
      const { adventureRewards, generateItem, randomFor } = await import('/src/domain/loot.ts')
      const { deriveStats, grantXp, pointBudget } = await import('/src/domain/progression.ts')
      const weapons = { warrior: 'sword', archer: 'bow', mage: 'spellbook', summoner: 'scepter' }
      const characters = roles.map((role, index) => {
        const points = pointBudget(level)
        const defense = Math.floor(points * .15), vitality = Math.floor(points * .3), power = Math.floor(points * .25)
        const equipment = {}
        const items = [weapons[role], 'armor', 'boots'].map((kind, slot) => {
          const key = `kit-${role}-${kind}`
          equipment[kind] = key
          return generateItem(key, kind, slot === 0 ? 'uncommon' : 'common', level, randomFor(key))
        })
        return { id: role, name: role, role, species: ['tiger', 'monkey', 'panda'][index], color: '#67edbc',
          equipment, items, skills: {}, progression: { level, xp: 0, points: 0 },
          attributes: { defense, vitality, power, strength: points - defense - vitality - power } }
      })
      const before = performance.now()
      const fight = await exerciseDungeon(roles, { mapId, normal: true, characters, metrics: true })
      const wallMs = performance.now() - before
      const { snapshot, telemetry } = fight
      const damage = snapshot.stats.reduce((total, entry) => total + entry.damage, 0)
      const reward = adventureRewards(dungeonMap(mapId), characters, snapshot, undefined, [])
      return { mapId, level, roles, outcome: fight.phase, cleared: fight.cleared.length,
        activeMs: snapshot.elapsed, travelMs: snapshot.elapsed - telemetry.combatMs, damage, ...telemetry,
        effectiveDps: damage * 1000 / Math.max(telemetry.combatMs, 1),
        party: snapshot.stats.map((entry, index) => ({ ...entry, receivedPerLife: entry.received / deriveStats(characters[index]).life })),
        xp: fight.xp, levelAfter: grantXp(characters[0].progression, fight.xp).level, loot: reward.loot.length,
        wallMs,
      }
    }, { mapId, level, roles })
    console.log(JSON.stringify(result))
  }
} finally {
  await browser?.close()
  await server.close()
}
