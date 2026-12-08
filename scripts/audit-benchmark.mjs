import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const entry = '/__wildverse_audit'
const root = process.env.WILDVERSE_AUDIT_ROOT ?? process.cwd()
const suites = new Set((process.env.WILDVERSE_AUDIT_SUITES ?? 'world,storage,navigation').split(','))
const renderer = process.env.WILDVERSE_AUDIT_RENDERER ?? 'canvas'
const mapId = process.env.WILDVERSE_AUDIT_MAP
const audioMode = process.env.WILDVERSE_AUDIT_AUDIO
const cycles = Number(process.env.WILDVERSE_AUDIT_CYCLES ?? 2)
if (!['canvas', 'webgl'].includes(renderer)) throw new Error('WILDVERSE_AUDIT_RENDERER debe ser canvas o webgl')
if (!Number.isSafeInteger(cycles) || cycles < 0) throw new Error('WILDVERSE_AUDIT_CYCLES debe ser un entero no negativo')
const server = await createServer({
  root, server: { host: '127.0.0.1', port: 0 }, optimizeDeps: { include: ['phaser'] },
  plugins: [{
    name: 'wildverse-audit',
    resolveId(id) { if (id === entry) return id },
    load(id) { if (id === entry) return 'export { default } from "phaser"' },
  }],
})

function percentiles(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const at = p => Number(sorted[Math.ceil(sorted.length * p) - 1].toFixed(2))
  return { p50: at(0.5), p95: at(0.95), p99: at(0.99) }
}

let browser
try {
  await server.listen()
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
    args: [
      ...(renderer === 'webgl' ? ['--enable-unsafe-swiftshader'] : []),
      ...(audioMode ? ['--autoplay-policy=no-user-gesture-required'] : []),
    ],
    ignoreDefaultArgs: audioMode ? ['--mute-audio'] : undefined,
  })
  const url = server.resolvedUrls.local[0] + 'audit-probe.html'
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  page.on('pageerror', error => console.error(error))
  await page.route(url, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><div id="game"></div>' }))
  await page.goto(url)
  console.log(JSON.stringify({ root, chromium: browser.version(), renderer, mapId: mapId ?? 'bosque-encantado', audioMode, viewport: '1920x1080', canvas: '960x480' }))

  if (suites.has('world')) {
    const session = await page.context().newCDPSession(page)
    async function heap() {
      await session.send('HeapProfiler.collectGarbage')
      const { usedSize } = await session.send('Runtime.getHeapUsage')
      return Number((usedSize / 2 ** 20).toFixed(2))
    }
    const before = await heap()
    const result = await page.evaluate(async ({ entry, renderer, mapId, audioMode }) => {
      const { default: Phaser } = await import(entry)
      const { ArenaScene } = await import('/src/game/arena-scene.ts')
      const { dungeonMap } = await import('/src/content/maps/index.ts')
      const { FOREST_PHASES } = await import('/src/content/forest-campaign.ts')
      const map = dungeonMap(mapId ?? 'bosque-encantado')
      if (!map) throw new Error('Mapa de auditoría desconocido')
      let audio
      if (audioMode) {
        audio = (await import('/src/audio/game-audio.ts')).appAudio()
        audio.setSettings({ muted: audioMode !== 'on' })
        if (!await audio.unlock()) throw new Error('AudioContext no se pudo activar en el banco')
      }
      const { startDungeon, dungeonParty } = await import('/src/domain/dungeon.ts')
      const { legacySave, recordDungeon } = await import('/src/persistence/schema.ts')
      const characters = [
        ['archer', 'monkey'], ['mage', 'tiger'], ['summoner', 'dragon'],
      ].map(([role, species], index) => ({
        id: 'audit-' + index, name: role, role, species, color: '#67edbc',
        skills: {}, attributes: {}, equipment: {}, progression: { level: 8, points: 14, xp: 0 },
      }))
      let seed = 169
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 2 ** 32
      }
      const state = startDungeon(map, 3, 'audit-world')
      const ids = characters.map(character => character.id)
      const noLoot = []
      const startSave = () => ({ ...legacySave(), profiles: [{ id: 'audit', name: 'Equipo', characters,
        forestVictories: FOREST_PHASES.map(phase => phase.id),
        ...(map.bestiary === 'water' ? { waterVictories: Array.from({ length: Number(map.id.at(-1)) - 1 },
          (_, index) => 'agua-fase-' + (index + 1)) } : {}),
      }] })
      let campaign = startSave()
      let tick = 0
      let rapid = false
      let armed = true
      let view
      let ready
      let game
      const scene = new ArenaScene({
        characters, dungeon: { map, state, recovered: false,
          save: async (snapshot, positions) => {
            campaign = recordDungeon(campaign, map, ids, snapshot, positions)
            return true
          },
          loot: { automatic: () => true, capacity: () => 30,
            visible: run => campaign.dungeons?.[0]?.dungeon.run === run ? campaign.dungeons[0].loot ?? noLoot : noLoot,
            collect: async () => false },
        }, save: async () => true,
        commands: () => characters.map((_, index) => ({
          x: rapid ? Math.cos(tick / 1020 + index * 0.6) : 1,
          y: rapid ? Math.sin(tick / 1020 + index * 0.6) : Math.sin(tick / 650) * 0.24,
          basic: tick > 0, special: tick > 0 && tick % 1300 < 750, interact: false,
        })).map(command => tick && armed ? command : { x: 0, y: 0, basic: false, special: false, interact: false }),
      }, next => {
        view = next
        ready ??= performance.now()
      })
      const update = scene.update.bind(scene)
      let updateMs = 0
      scene.update = (time, delta) => {
        tick += delta
        const timestamp = performance.now()
        if (rapid) for (const actor of scene.players) { actor.life = actor.maxLife; actor.body.enable = true }
        update(time, delta)
        updateMs = performance.now() - timestamp
      }
      const started = performance.now()
      game = new Phaser.Game({
        type: renderer === 'webgl' ? Phaser.WEBGL : Phaser.CANVAS, parent: 'game',
        width: 960, height: 480, banner: false, scene: [scene], physics: { default: 'arcade' },
        input: { keyboard: false, mouse: false, touch: false },
      })
      const counts = () => {
        const textures = Object.entries(game.textures.list)
        const terrain = textures.filter(([id]) => id.startsWith('map-'))
        const enemies = textures.filter(([id]) => id.startsWith(`${map.bestiary ?? 'forest'}-enemy-`))
        const landArt = textures.filter(([id]) => id.startsWith('water-') && !id.includes('-enemy-'))
        const loot = textures.filter(([id]) => id.startsWith('wildverse-loot-'))
        const rgbaMiB = entries => Number((entries.flatMap(([, t]) => t.source)
          .reduce((sum, source) => sum + source.width * source.height * 4, 0) / 2 ** 20).toFixed(2))
        return {
          mapTextures: terrain.length, mapMiB: rgbaMiB(terrain),
          enemyTextures: enemies.length, enemyMiB: rgbaMiB(enemies),
          landAtlasTextures: landArt.length, landAtlasMiB: rgbaMiB(landArt),
          otherBestiary: textures.filter(([id]) => id.startsWith(map.bestiary === 'water' ? 'forest-enemy-' : 'water-enemy-')).length,
          lootTextures: loot.length, lootMiB: rgbaMiB(loot),
          display: scene.children.list.length, colliders: scene.physics.world.colliders.getActive().length,
          jsonEntries: game.cache.json.getKeys().length,
        }
      }
      const samples = []
      let voices = 0
      let previous
      let startRender = 0
      const beforeRender = () => { startRender = performance.now() }
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error(`La muestra de mundo no terminó (tick ${tick}, fase ${view?.phase})`)), 45000)
        const afterRender = (_renderer, time) => {
          if (tick < 3000) return
          if (previous !== undefined) samples.push({
            frame: time - previous, update: updateMs, render: performance.now() - startRender,
          })
          previous = time
          voices = Math.max(voices, audio?.activeVoices ?? 0)
          if (tick >= 10000) {
            clearTimeout(timeout)
            game.events.off('prerender', beforeRender)
            game.events.off('postrender', afterRender)
            resolve()
          }
        }
        game.events.on('prerender', beforeRender)
        game.events.on('postrender', afterRender)
      })
      const gl = game.renderer.gl
      const debug = gl?.getExtension('WEBGL_debug_renderer_info')
      const hardware = gl ? gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER) : 'Canvas 2D (sin contexto WebGL)'
      game.loop.sleep()
      const delta = 1000 / 60
      let manual = performance.now()
      const step = () => game.headlessStep(manual += delta, delta)
      window.advanceAudit = async (index, seconds) => {
        rapid = true
        campaign = startSave()
        const dungeon = startDungeon(map, 3, 'audit-world')
        dungeon.checkpoint = index
        dungeon.players = dungeonParty(map.zones[index].checkpoint, 3)
        dungeon.cleared = map.zones.slice(0, index).flatMap(zone => zone.required)
        const generation = scene.generation
        scene.nextDungeon = dungeon
        armed = false
        scene.scene.restart()
        for (let attempt = 0; scene.generation === generation && attempt < 400; attempt++) {
          step()
          if (scene.generation === generation) await new Promise(resolve => setTimeout(resolve, 5))
        }
        if (scene.generation === generation) throw new Error('El escenario no se reinició')
        scene.blockHeldInputs()
        armed = true
        for (let frame = 0; frame < seconds * 60; frame++) step()
        const elapsed = view.dungeon.result?.elapsed ?? scene.dungeon.state.elapsed
        if (elapsed < seconds * 900) throw new Error(`El punto ${index + 1} solo ejecutó ${elapsed} ms (${scene.phase})`)
        return { ...counts(), zone: index + 1, elapsed }
      }
      window.destroyAudit = () => {
        game.destroy(true)
        step()
        audio?.dispose()
        delete window.advanceAudit
        delete window.destroyAudit
      }
      return { samples, zones: map.zones.length, voices, readyMs: ready - started, hardware, ...counts() }
    }, { entry, renderer, mapId, audioMode })
    const active = await heap()
    const lifecycle = []
    for (let cycle = 0; cycle < cycles; cycle++) for (let zone = 1; zone <= result.zones; zone++) {
      const index = zone % result.zones
      const sample = await page.evaluate(index => window.advanceAudit(index, 60), index)
      lifecycle.push({ ...sample, heapMiB: await heap() })
    }
    await page.evaluate(() => window.destroyAudit())
    const destroyed = await heap()
    const { samples, ...world } = result
    console.log(JSON.stringify({
      suite: 'world', ...world, frames: samples.length,
      fps: Number((1000 * samples.length / samples.reduce((sum, sample) => sum + sample.frame, 0)).toFixed(2)),
      frame: percentiles(samples.map(sample => sample.frame)), update: percentiles(samples.map(sample => sample.update)),
      render: percentiles(samples.map(sample => sample.render)), heapMiB: { before, active, destroyed },
      lifecycleSeconds: lifecycle.length * 60, lifecycle,
    }))
  }

  if (suites.has('navigation')) {
    const result = await page.evaluate(async () => {
      const { FOREST_DUNGEON: map } = await import('/src/content/maps/forest.ts')
      const { dungeonWalls } = await import('/src/domain/dungeon.ts')
      const { dungeonCollision, walkableTile } = await import('/src/domain/map-geometry.ts')
      const { clearPath } = await import('/src/game/arena.ts')
      const { Navigation } = await import('/src/game/navigation.ts')
      const geometry = dungeonCollision(map.geometry, dungeonWalls(map))
      const trail = []
      for (let y = 0; y < map.geometry.rows; y++) for (let x = 0; x < map.geometry.columns; x++) {
        if (walkableTile(map.geometry, x, y)) trail.push({ x: (x + 0.5) * map.geometry.tileSize, y: (y + 0.5) * map.geometry.tileSize })
      }
      const runs = []
      for (let sample = 0; sample < 8; sample++) {
        const nav = new Navigation(geometry)
        let checksum = 0
        const start = performance.now()
        for (let i = 0; i < 1200; i++) {
          const index = i * 7 % trail.length
          nav.update([trail[index], trail[(index + 1) % trail.length], trail[(index + 8) % trail.length]])
          if (i % 7 === 0) {
            const point = nav.waypoint(trail[(index + 70) % trail.length])
            checksum += point?.x ?? 0
          }
        }
        const navigateMs = performance.now() - start
        const collisionStart = performance.now()
        let visible = 0
        for (let i = 0; i < 120000; i++) {
          const a = trail[i * 3 % trail.length]
          const b = trail[(i * 13 + 19) % trail.length]
          visible += Number(clearPath(a, b, i % 4, geometry))
        }
        runs.push({ navigateMs, collisionMs: performance.now() - collisionStart, checksum, visible })
      }
      return runs.slice(2)
    })
    console.log(JSON.stringify({ suite: 'navigation', runs: result }))
  }

  if (suites.has('storage')) {
    const result = await page.evaluate(async () => {
      const { FOREST_DUNGEON: map } = await import('/src/content/maps/forest.ts')
      const { startDungeon } = await import('/src/domain/dungeon.ts')
      const { combatRound } = await import('/src/game/save.ts')
      const { SaveSession } = await import('/src/persistence/repository.ts')
      const { legacySave } = await import('/src/persistence/schema.ts')
      const persisted = await SaveSession.open()
      persisted.db.close()
      const db = await new Promise((resolve, reject) => {
        const query = indexedDB.open('wildverse', 1)
        query.onerror = () => reject(query.error)
        query.onsuccess = () => resolve(query.result)
      })
      const encoder = new TextEncoder()
      const samples = []
      for (const [players, teams, inventory] of [[8, 12, 0], [24, 48, 30], [24, 1000, 30]]) {
        const data = legacySave()
        const roster = Array.from({ length: players }, (_, index) => ({
          id: 'character-' + index, name: 'Personaje ' + index, species: 'panda', role: 'mage', color: '#67edbc',
          progression: { level: 1, xp: 0, points: 0 }, skills: {}, equipment: {}, attributes: {},
          ...(inventory ? { items: Array.from({ length: inventory }, (_, slot) => ({
            id: 'synthetic-' + index + '-' + slot, kind: 'ring', rarity: 'rare',
            level: 1 + slot, affixes: { vitality: 1, energy: 2 },
          })) } : {}),
        }))
        data.profiles = Array.from({ length: players / 8 }, (_, index) => ({
          id: 'profile-' + index, name: 'Perfil ' + index, characters: roster.slice(index * 8, index * 8 + 8),
        }))
        const parties = roster.flatMap(a => roster.filter(b => b !== a).flatMap(b =>
          roster.filter(c => c !== a && c !== b).map(c => [a.id, b.id, c.id]))).slice(0, teams)
        data.arenas = parties.map(characters => ({ characters, round: combatRound(3) }))
        data.dungeons = parties.map((characters, index) => ({ characters, dungeon: {
          ...startDungeon(map, 3, 'save-' + index), seen: Array.from({ length: 300 }, (_, tile) => tile),
          cleared: map.zones[0].required, elapsed: 350000,
        } }))
        samples.push({ players, teams, inventory, jsonBytes: encoder.encode(JSON.stringify(data)).byteLength,
          open: [], write: [] })
        const sample = samples.at(-1)
        for (let iteration = 0; iteration < 9; iteration++) {
          await new Promise((resolve, reject) => {
            const tx = db.transaction('saves', 'readwrite')
            const store = tx.objectStore('saves')
            store.clear()
            for (const key of ['current', 'previous', 'before-import']) store.put({ revision: key, data }, key)
            tx.oncomplete = resolve
            tx.onabort = () => reject(tx.error)
          })
          const start = performance.now()
          const game = await SaveSession.open()
          const endRead = performance.now()
          if (game.data.dungeons?.length !== teams || inventory && game.data.profiles[0].characters[0].items?.length !== inventory) {
            throw new Error('El escenario de guardado no se pudo abrir')
          }
          if (!await game.update(data)) throw new Error('El escenario de guardado no se pudo confirmar')
          if (iteration >= 2) {
            sample.open.push(endRead - start)
            sample.write.push(performance.now() - endRead)
          }
          game.db.close()
        }
        sample.quota = await navigator.storage.estimate()
      }
      db.close()
      return samples
    })
    console.log(JSON.stringify({ suite: 'storage', samples: result.map(({ open, write, ...rest }) => ({
      ...rest, openMs: percentiles(open), writeMs: percentiles(write),
    })) }))
  }
} finally {
  await browser?.close()
  await server.close()
}
