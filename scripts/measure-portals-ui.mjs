import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { FOREST_PHASES } from '../src/content/forest-campaign.ts'
import { legacySave } from '../src/persistence/schema.ts'

const root = process.env.WILDVERSE_BALANCE_ROOT ?? process.cwd()
const output = process.env.WILDVERSE_VISUAL_OUT
const server = await preview({
  root, configFile: false, base: '/family-arpg/', preview: { host: '127.0.0.1', port: 0 },
})
let browser
try {
  if (output) await mkdir(output, { recursive: true })
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined })
  console.log(JSON.stringify({ chromium: browser.version(), sampleMs: 3000 }))
  for (const [width, height] of [[1366, 768], [1920, 1080]]) for (const unlocked of [false, true]) {
    const page = await browser.newPage({ viewport: { width, height } })
    try {
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/family-arpg/`)
      await page.locator('#open-party').waitFor()
      const save = { ...legacySave(), profiles: [{
        id: 'aurora', name: 'Aurora',
        ...(unlocked ? { forestVictories: FOREST_PHASES.map(phase => phase.id) } : {}),
        characters: [{ id: 'bruma', name: 'Bruma', role: 'warrior', species: 'tiger', color: '#67edbc',
          equipment: {}, skills: {}, attributes: {}, progression: { level: 1, xp: 0, points: 0 } }],
      }] }
      await page.evaluate(data => new Promise((resolve, reject) => {
        const open = indexedDB.open('wildverse', 1)
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const tx = db.transaction('saves', 'readwrite')
          tx.objectStore('saves').put({ revision: crypto.randomUUID(), data }, 'current')
          tx.oncomplete = () => { db.close(); resolve() }
          tx.onabort = () => { db.close(); reject(tx.error) }
        }
      }), save)
      await page.reload()
      await page.locator('#open-party').click()
      await page.evaluate(() => performance.mark('plaza-start'))
      await page.locator('#enter-village').click()
      await page.locator('#campaign-world').selectOption('water')
      const result = await page.evaluate(async () => {
        const hub = document.querySelector('#village-stations')
        const images = [...hub.querySelectorAll('img')]
        const background = new Image()
        const source = hub.style.backgroundImage
        background.src = source.slice(5, -2)
        await Promise.all([...images, background].map(image => image.decode()))
        const readyMs = performance.now() - performance.getEntriesByName('plaza-start')[0].startTime
        const media = performance.getEntriesByType('resource').filter(entry =>
          entry.name.includes('/art/village-portals/') || entry.name.endsWith('/art/enrichment/village.webp'))
        const decodedMiB = [...images, background].reduce((sum, image) => sum + image.naturalWidth * image.naturalHeight * 4, 0) / 2 ** 20
        const frameTimes = await new Promise(resolve => {
          let start
          let previous
          const deltas = []
          const sample = now => {
            start ??= now
            if (now - start > 1000 && previous !== undefined) deltas.push(now - previous)
            previous = now
            if (now - start < 4000) requestAnimationFrame(sample)
            else resolve(deltas)
          }
          requestAnimationFrame(sample)
        })
        const sorted = [...frameTimes].sort((a, b) => a - b)
        return { readyMs, decodedMiB, media: media.map(entry => ({ name: new URL(entry.name).pathname.split('/').at(-1),
          bytes: entry.encodedBodySize })), fps: frameTimes.length * 1000 / frameTimes.reduce((sum, ms) => sum + ms, 0),
        p95Ms: sorted[Math.ceil(sorted.length * .95) - 1] }
      })
      if (output) await page.screenshot({ path: join(output, `plaza-${unlocked ? 'abierta' : 'bloqueada'}-${width}.png`) })
      console.log(JSON.stringify({ width, height, unlocked, ...result }))
    } finally { await page.context().close() }
  }
} finally {
  await browser?.close()
  await server.close()
}
