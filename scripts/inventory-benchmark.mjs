import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined })
  const page = await browser.newPage()
  const url = server.resolvedUrls.local[0] + 'inventory-benchmark.html'
  await page.route(url, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url)
  const result = await page.evaluate(async () => {
    const { legacySave, recordEquipment } = await import('/src/persistence/schema.ts')
    const { SaveSession } = await import('/src/persistence/repository.ts')
    const { partitionSave } = await import('/src/persistence/partition.ts')
    const { FOREST_DUNGEON: map } = await import('/src/content/maps/forest.ts')
    const { startDungeon } = await import('/src/domain/dungeon.ts')
    const { combatRound } = await import('/src/game/save.ts')
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('inventory-comparison', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('records')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const transaction = (mode, run) => new Promise((resolve, reject) => {
      const tx = db.transaction('records', mode)
      tx.oncomplete = resolve
      tx.onabort = () => reject(tx.error)
      run(tx.objectStore('records'))
    })
    const encoder = new TextEncoder()
    const bytes = value => encoder.encode(JSON.stringify(value)).length
    const stats = values => {
      values.sort((a, b) => a - b)
      return Object.fromEntries([0.5, 0.95].map(p => [p === 0.5 ? 'p50' : 'p95', Number(values[Math.ceil(values.length * p) - 1].toFixed(2))]))
    }
    function fixture(teams) {
      const characters = Array.from({ length: 24 }, (_, i) => ({
        id: 'hero-' + i, name: 'Personaje ' + i, role: 'warrior', species: 'panda', color: '#67edbc',
        equipment: {}, skills: {}, attributes: {}, progression: { level: 1, xp: 0, points: 0 },
        items: Array.from({ length: 30 }, (_, j) => ({ id: `item-${i}-${j}`, kind: j === 2 ? 'helmet' : j % 2 ? 'ring' : 'sword',
          level: 1, rarity: j % 2 ? 'rare' : 'common', affixes: j % 2 ? { vitality: 1, energy: 2 } : {} })),
      }))
      const subsets = []
      for (const first of characters) for (const second of characters) for (const third of characters) {
        if (subsets.length < teams && first !== second && second !== third && first !== third) subsets.push([first.id, second.id, third.id])
      }
      return { ...legacySave(), profiles: Array.from({ length: 3 }, (_, i) => ({ name: 'Familia ' + i, id: 'profile-' + i,
        characters: characters.slice(i * 8, i * 8 + 8) })), arenas: subsets.map(characters => ({ characters, round: combatRound(3) })),
        dungeons: subsets.map((characters, i) => ({ characters, dungeon: { ...startDungeon(map, 3, 'run-' + i),
          seen: Array.from({ length: 300 }, (_, cell) => cell) } })) }
    }
    const output = []
    for (const teams of [48, 1000]) {
      const data = fixture(teams)
      const next = { ...data, profiles: [{ ...data.profiles[0], characters: [{ ...data.profiles[0].characters[0],
        equipment: { weapon: 'item-0-0' } }, ...data.profiles[0].characters.slice(1)] }, ...data.profiles.slice(1)],
        dungeons: [{ ...data.dungeons[0], dungeon: { ...data.dungeons[0].dungeon, elapsed: 3000 } }, ...data.dungeons.slice(1)] }
      const selected = partitionSave(data, 'base', new Map())
      const cases = [
        ['documento', data, next, []],
        ['perfil', { ...data, profiles: [] }, { ...next, profiles: [] }, [next.profiles[0]]],
        ['personaje', { ...data, profiles: [] }, { ...next, profiles: [] }, [next.profiles[0].characters[0]]],
        ['perfil y mapa/equipo', selected.head, partitionSave(next, 'next', selected.cache).head,
          [...partitionSave(next, 'next', selected.cache).rows.values()]],
      ]
      const storage = []
      for (const [layout, prior, current, dirty] of cases) {
        const samples = []
        for (let iteration = 0; iteration < 16; iteration++) {
          await transaction('readwrite', store => { store.put(prior, 'current'); store.put(prior, 'previous') })
          const start = performance.now()
          await transaction('readwrite', store => {
            const previous = store.get('current')
            previous.onsuccess = () => {
              store.put(previous.result, 'previous')
              for (const [index, row] of dirty.entries()) store.put(row, 'dirty-' + index)
              store.put(current, 'current')
            }
          })
          if (iteration >= 3) samples.push(performance.now() - start)
        }
        storage.push({ layout, bytesWritten: bytes(prior) + bytes(current) + dirty.reduce((sum, row) => sum + bytes(row), 0), write: stats(samples) })
      }
      const session = await SaveSession.open()
      if (!await session.import(data)) throw new Error('No se pudo sembrar la partida')
      const writes = [], reads = []
      for (let iteration = 0; iteration < 12; iteration++) {
        const { profiles, dungeons } = session.data
        const start = performance.now()
        const member = profiles[0].characters[0]
        if (!await session.update({ ...session.data, profiles: [{ ...profiles[0], characters: [{ ...member,
          equipment: iteration % 2 ? { weapon: 'item-0-0' } : {} }, ...profiles[0].characters.slice(1)] }, ...profiles.slice(1)],
          dungeons: [{ ...dungeons[0], dungeon: { ...dungeons[0].dungeon, elapsed: iteration * 3000 } }, ...dungeons.slice(1)] })) throw new Error('Escritura fallida')
        if (iteration >= 2) writes.push(performance.now() - start)
        const reading = performance.now()
        const reopened = await SaveSession.open()
        if (reopened.data.dungeons.length !== teams) throw new Error('Faltan puntos de control')
        if (iteration >= 2) reads.push(performance.now() - reading)
        reopened.db.close()
      }
      const equipment = []
      for (let iteration = 0; iteration < 10; iteration++) {
        const start = performance.now()
        if (!await session.confirm(save => {
          const before = save.profiles[0].characters[0]
          const after = { ...before, equipment: { ...before.equipment, helmet: iteration % 2 ? undefined : 'item-0-2' } }
          if (!after.equipment.helmet) delete after.equipment.helmet
          return recordEquipment(save, before, after)
        })) throw new Error('No se pudo confirmar equipo')
        if (iteration >= 2) equipment.push(performance.now() - start)
      }
      session.db.close()
      output.push({ teams, jsonBytes: bytes(data), storage,
        session: { write: stats(writes), open: stats(reads), equipment: stats(equipment) }, quota: await navigator.storage.estimate() })
    }
    db.close()
    return output
  })
  console.log(JSON.stringify({ chromium: browser.version(), characters: 24, itemsPerCharacter: 30, result }))
} finally {
  await browser?.close()
  await server.close()
}
