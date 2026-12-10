import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const {createServer} = await import('vite')
let server, browser
try {
  let url = process.env.CANDY_PILOT_URL
  if (!url) {
    server = await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
    await server.listen()
    url = new URL('/lab/dulces/',server.resolvedUrls.local[0]).href
  }
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
    args:['--no-sandbox'],
  })
  for (const [width,height] of [[1366,768],[1920,1080]]) {
    const page = await browser.newPage({viewport:{width,height}})
    const errors = []
    const resources = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('requestfailed', r => errors.push(r.url() + ': ' + r.failure()?.errorText))
    page.on('response', r => { if(r.status()>=400) errors.push(r.url()+' '+r.status()); else resources.push(r.url()) })
    await page.goto(url)
    const msg = page.getByRole('status')
    await page.waitForFunction(()=>document.querySelector('[role=status]').textContent.startsWith('Listo.'))
    assert.equal(await page.locator('#arena canvas').count(),1)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true)
    assert.equal(await page.waitForFunction(()=>document.querySelector('canvas').getContext('2d').getImageData(9,9,1,1).data[3]>0).then(()=>true),true)
    await page.getByRole('button',{name:'Activar audio'}).click()
    assert.equal(await page.getByRole('button',{name:'Silenciar audio'}).getAttribute('aria-pressed'),'true')
    assert.equal(resources.filter(url=>url.includes('/assets/audio/')).length,4)
    await page.getByRole('button',{name:'Probar embestida'}).click()
    assert.equal(await msg.textContent(),'Aviso de embestida')
    await page.waitForFunction(()=>document.querySelector('[role=status]').textContent==='Impacto')
    await page.getByLabel('Comparar animación').check()
    await page.getByLabel('Mostrar dos compañeros').check()
    await page.locator('h1').click()
    await page.getByRole('button',{name:'Probar embestida'}).waitFor()
    await page.waitForFunction(()=>!document.querySelector('#charge').disabled)
    await page.keyboard.press('Space')
    assert.equal(await msg.textContent(),'Aviso de embestida')
    await page.keyboard.down('ArrowDown')
    await page.waitForTimeout(400)
    await page.keyboard.up('ArrowDown')
    await page.waitForFunction(()=>document.querySelector('[role=status]').textContent==='Embestida esquivada')
    if(process.env.CANDY_SCREENSHOT_DIR) await page.screenshot({path:process.env.CANDY_SCREENSHOT_DIR+'/dulces-'+width+'.png'})
    assert.deepEqual(errors,[])
    console.log(width+'×'+height+': recursos, impacto, esquiva, comparación E01 y controles correctos')
    await page.close()
  }
} finally { await browser?.close(); await server?.close() }
