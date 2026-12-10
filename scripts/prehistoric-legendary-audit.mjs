import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const fixture = await createServer({ logLevel:'error', server: { host: '127.0.0.1', port: 0 }, optimizeDeps:{include:['phaser']} })
let browser
try {
  await fixture.listen()
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined })
  const page = await browser.newPage()
  const url = fixture.resolvedUrls.local[0] + 'prehistoric-legendary-audit.html'
  await page.route(url, route => route.fulfill({ contentType:'text/html', body:'<!doctype html>' }))
  await page.goto(url)
  const rows = await page.evaluate(async () => (await import('/tests/fixtures/prehistoric-legendary-audit.mjs')).auditPrehistoricLegendaries())
  assert.equal(rows.length, 72)
  for (const row of rows) {
    for (const build of [row.epic, row.rarityOnly, row.legendary]) {
      assert.ok(build.dormantImmune && build.alive && build.damage > 0, JSON.stringify(row))
    }
    assert.equal(Boolean(row.legendary.procs), row.favorable, JSON.stringify(row))
    assert.ok(row.legendary.damage + 1e-8 >= row.epic.damage, JSON.stringify(row))
    assert.ok(row.favorable ||
      Math.abs(row.legendary.damage - row.rarityOnly.damage) < 1e-8, JSON.stringify(row))
  }
  console.log(JSON.stringify({ browser:browser.version(), renderer:'Canvas', windowMs:12000, rows },null,2))
} finally {
  await browser?.close()
  await fixture.close()
}
