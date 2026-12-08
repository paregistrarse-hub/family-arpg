import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const output = process.env.WILDVERSE_VISUAL_OUT
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  if (output) await mkdir(output, { recursive: true })
  await page.exposeFunction('saveArtSheet', async (file, png) => {
    if (output) await writeFile(join(output, file), Buffer.from(png.split(',')[1], 'base64'))
  })
  const url = server.resolvedUrls.local[0] + 'art-probe.html'
  await page.route(url, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url)
  const result = await page.evaluate(async () => {
    const { inspectProductionArt } = await import('/tests/fixtures/art-probe.mjs')
    return inspectProductionArt(window.saveArtSheet)
  })
  const bestiary = await page.evaluate(async () => {
    const { exerciseBestiary } = await import('/tests/fixtures/bestiary-probe.mjs')
    return exerciseBestiary(window.saveArtSheet)
  })
  const water = await page.evaluate(async () => (await import('/tests/fixtures/water-art-probe.mjs')).inspectWaterArt())
  const enemyFrames = bestiary.frames.reduce((sum, count) => sum + count, 0)
  if (bestiary.frames.length !== 14 || enemyFrames !== 240) throw new Error('Bestiario incompleto')
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => {
    const logo = document.querySelector('#home-art')
    return logo instanceof HTMLImageElement && logo.complete && logo.naturalWidth > 0
  })
  if (output) await page.locator('#home-screen').screenshot({ path: join(output, 'menu.png') })
  if (errors.length) throw new Error(errors.join('\n'))
  console.log(JSON.stringify({ chromium: browser.version(), ...result, ...water, enemyFrames, enemySheets: bestiary.frames.length }))
} finally {
  await browser?.close()
  await server.close()
}
