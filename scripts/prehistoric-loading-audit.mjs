import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { PREHISTORIC_PHASES } from '../src/content/prehistoric/catalog.ts'
import { CANDY_PHASES } from '../src/content/candy/catalog.ts'
import { DESERT_PHASES } from '../src/content/desert/catalog.ts'
import { WATER_PHASES } from '../src/content/water/catalog.ts'
import { FOREST_PHASES } from '../src/content/forest-campaign.ts'

const ids = phases => phases.map(phase => phase.id)
const save = {
  format: 'wildverse.save', version: 15, arenas: [], calibrations: [[], []],
  profiles: [{
    id: 'performance-profile', name: 'Banco de rendimiento',
    forestVictories: ids(FOREST_PHASES), waterVictories: ids(WATER_PHASES),
    desertVictories: ids(DESERT_PHASES), candyVictories: ids(CANDY_PHASES),
    prehistoriaVictories: ids(PREHISTORIC_PHASES),
    characters: ['archer','mage','summoner'].map((role,i) => ({
      id: 'performance-' + role, name: ['Arco','Magia','Guía'][i], role, species: ['tiger','dragon','panda'][i],
      color: ['#ffcc7b','#9c76ff','#6befba'][i], progression: { level:40, xp:0, points:78 },
      attributes: {}, skills: {}, equipment: {},
    })),
  }],
}

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  args: ['--enable-unsafe-swiftshader'] })
let server
try {
  server = await preview({configFile:false, base:'/family-arpg/', preview:{host:'127.0.0.1',port:0}})
  const url = `http://127.0.0.1:${server.httpServer.address().port}/family-arpg/`
  const results = []
  for (const phase of PREHISTORIC_PHASES) {
    const context = await browser.newContext({ viewport: {width:1366,height:768} })
    try {
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('response', r => {if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)})
      await page.addInitScript(() => {
        Object.defineProperty(navigator,'getGamepads',{value:()=>[0,1].map(index=>({
          index, id:'Mando simulado '+index, mapping:'standard', connected:true,
          timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false})),
        }))})
      })
      const cdp = await context.newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
      await page.goto(url)
      await page.waitForFunction(()=>document.activeElement?.id==='open-party')
      await page.evaluate(data => new Promise((resolve,reject) => {
        const open=indexedDB.open('wildverse',1)
        open.onerror=()=>reject(open.error)
        open.onsuccess=()=>{
          const db=open.result, tx=db.transaction('saves','readwrite')
          tx.objectStore('saves').put({revision:crypto.randomUUID(),data},'current')
          tx.oncomplete=()=>{db.close();resolve()}
          tx.onerror=()=>reject(tx.error)
        }
      }),save)
      await page.reload()
      await page.locator('#open-party').click()
      await page.locator('#party-size').selectOption('3')
      const slots=page.locator('#party-selectors fieldset')
      for(let i=0;i<3;i++){
        await slots.nth(i).getByLabel('Personaje').selectOption(save.profiles[0].characters[i].id)
        await slots.nth(i).getByLabel('Dispositivo').selectOption(['keyboard','pad-0','pad-1'][i])
      }
      await page.locator('#enter-village').click()
      await page.locator('#village-screen').waitFor()
      await page.locator('[data-portal=prehistoric]').click()
      await page.locator('#forest-phase').selectOption(phase.id)
      await page.evaluate(()=>{performance.setResourceTimingBufferSize(1500);performance.clearResourceTimings();performance.mark('route-enter')})
      await page.locator('#enter-dungeon').click()
      await page.getByText('Listos para explorar',{exact:true}).waitFor()
      assert.equal(await page.locator('#game canvas').count(),1)
      assert.equal(await page.locator('#party h3').count(),3)
      results.push({id:phase.id,...await page.evaluate(()=>{
        const entries=performance.getEntriesByType('resource').filter(entry=>{
          const u=new URL(entry.name)
          return u.origin===location.origin && !u.pathname.endsWith('.html')
        })
        const files=entries.map(e=>({path:new URL(e.name).pathname, bytes:e.encodedBodySize}))
        const sum=items=>items.reduce((size,e)=>size+e.bytes,0)
        return {readyMs:Math.round(performance.now()-performance.getEntriesByName('route-enter')[0].startTime),
          requests:files.length,unique:new Set(files.map(e=>e.path)).size,encodedBytes:sum(files),
          imageBytes:sum(files.filter(e=>/\.(png|webp|jxl|svg)$/.test(e.path))),
          audioBytes:sum(files.filter(e=>e.path.endsWith('.ogg'))),files}
      })})
      assert.deepEqual(errors,[])
    } finally { await context.close() }
  }
  console.log(JSON.stringify({version:browser.version(),viewport:'1366×768',requests:'HTTP loopback; browser cache off',results},null,2))
} finally {
  await server?.close()
  await browser.close()
}
