import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const entry = '/__wildverse_benchmark'
const server = await createServer({
  server: { host: '127.0.0.1', port: 0 },
  optimizeDeps: { include: ['phaser'] },
  plugins: [{
    name: 'wildverse-arena-benchmark',
    resolveId(id) { if (id === entry) return entry },
    load(id) { if (id === entry) return 'export { default } from "phaser"' },
  }],
})
let browser
try {
  await server.listen()
  const url = server.resolvedUrls.local[0]
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
    args: ['--enable-unsafe-swiftshader'],
  })
  console.log(JSON.stringify({ chromium: browser.version(), cases: [12, 60], warmupMs: 3000, sampleMs: 15000 }))
  for (const count of [12, 60]) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    await page.route(url + 'benchmark.html', route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta charset="utf-8"><div id="game"></div>',
    }))
    await page.goto(url + 'benchmark.html')
    const result = await page.evaluate(async ({ count, entry }) => {
      const { default: Phaser } = await import(entry)
      const { ArenaScene } = await import('/src/game/arena-scene.ts')
      const { combatRound } = await import('/src/game/save.ts')
      const { ENEMY_ORDER } = await import('/src/content/combat.ts')
      const { canOccupy } = await import('/src/game/arena.ts')

      const characters = [
        ['archer', 'monkey', 'spectral-arrow', 'arrow-storm'],
        ['mage', 'tiger', 'arcane-orb', 'meteor-shower'],
        ['summoner', 'dragon', 'wandering-souls', 'spirit-army'],
      ].map(([role, species, basic, special], index) => ({
        id: 'stress-' + index, name: role, role, species, color: '#67edbc',
        skills: { basic, special }, attributes: {}, equipment: {},
        progression: { level: 50, points: 98, xp: 0 },
      }))
      // A repeated seeded fight keeps pressure on projectiles, large areas and companions.
      let seed = 169
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 2 ** 32
      }
      const round = combatRound(3)
      while (round.enemies.length < count) {
        const point = { x: 90 + Math.random() * 780, y: 55 + Math.random() * 370 }
        if (canOccupy(point, 12)) round.enemies.push({
          ...point, life: 44, archetype: ENEMY_ORDER[round.enemies.length % ENEMY_ORDER.length],
        })
      }
      let tick = 0
      let activity = 0
      const scene = new ArenaScene({
        characters, round, save: async () => { throw new Error('El benchmark debe estar aislado') },
        laboratory: { critical: false, report: () => { activity++ } },
        commands: () => characters.map((_, index) => ({
          x: Math.cos(tick / 1300 + index * 2), y: Math.sin(tick / 1300 + index * 2),
          basic: tick > 0, special: tick > 0 && tick % 3300 < 1700, interact: false,
        })).map(command => tick ? command : { ...command, x: 0, y: 0 }),
      }, () => {})
      const update = scene.update.bind(scene)
      let updateMs = 0
      scene.update = (time, delta) => {
        tick += delta
        const start = performance.now()
        // The extra health is synthetic and keeps the same actor count throughout each sample.
        for (const actor of [...scene.players, ...scene.enemies]) {
          actor.life = actor.maxLife
          actor.body.enable = true
        }
        update(time, delta)
        updateMs = performance.now() - start
      }
      const game = new Phaser.Game({
        type: Phaser.WEBGL, parent: 'game', width: 960, height: 480,
        banner: false, scene: [scene], physics: { default: 'arcade' },
        input: { keyboard: false, mouse: false, touch: false },
      })
      const samples = []
      const peaks = { display: 0, projectiles: 0, areas: 0, companions: 0, reinforcements: 0, labels: 0 }
      let previous
      let renderStart = 0
      await new Promise(resolve => {
        game.events.on('prerender', () => { renderStart = performance.now() })
        game.events.on('postrender', (_renderer, time) => {
          if (tick < 3000) return
          if (previous !== undefined) samples.push({
            frame: time - previous, update: updateMs, render: performance.now() - renderStart,
          })
          previous = time
          const display = scene.children.list
          peaks.display = Math.max(peaks.display, display.length)
          peaks.labels = Math.max(peaks.labels, display.filter(object => object.type === 'Text').length)
          peaks.projectiles = Math.max(peaks.projectiles, scene.skills.projectiles.length)
          peaks.areas = Math.max(peaks.areas, scene.skills.areas.length)
          peaks.companions = Math.max(peaks.companions, scene.skills.companions.length)
          peaks.reinforcements = Math.max(peaks.reinforcements, scene.enemyAI.reinforcements.length)
          if (tick >= 18000) resolve()
        })
      })
      const round2 = value => Math.round(value * 100) / 100
      const percentile = (key, p) => {
        const values = samples.map(sample => sample[key]).sort((a, b) => a - b)
        return round2(values[Math.ceil(values.length * p) - 1])
      }
      const gl = game.renderer.gl
      const debugRenderer = gl.getExtension('WEBGL_debug_renderer_info')
      const hardware = gl.getParameter(debugRenderer?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
      const summary = {
        actors: count + characters.length, activity, peaks, hardware, frames: samples.length,
        fps: round2(1000 * samples.length / samples.reduce((sum, sample) => sum + sample.frame, 0)),
        frameP50: percentile('frame', 0.5), frameP95: percentile('frame', 0.95),
        frameP99: percentile('frame', 0.99), updateP95: percentile('update', 0.95), renderP95: percentile('render', 0.95),
      }
      // Keep game alive for a DevTools heap sample, then destroy it and sample after GC.
      window.destroyBenchmark = () => new Promise(resolve => {
        game.events.once('destroy', () => queueMicrotask(resolve))
        game.destroy(true)
      })
      return summary
    }, { count, entry })
    const session = await page.context().newCDPSession(page)
    async function heap() {
      await session.send('HeapProfiler.collectGarbage')
      const { usedSize } = await session.send('Runtime.getHeapUsage')
      return Math.round(usedSize / 1024 / 1024 * 100) / 100
    }
    result.heapActiveMiB = await heap()
    await page.evaluate(async () => {
      await window.destroyBenchmark()
      delete window.destroyBenchmark
    })
    result.heapAfterDestroyMiB = await heap()
    console.log(JSON.stringify(result))
    if (result.activity < 10 || result.peaks.projectiles < 1 || result.peaks.areas < 1 || result.peaks.companions < 1) {
      throw new Error('El benchmark no activó todas las familias de efectos esperadas')
    }
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
