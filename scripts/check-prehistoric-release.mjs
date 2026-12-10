import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { CANDY_PHASES } from '../src/content/candy/catalog.ts'
import { DESERT_PHASES } from '../src/content/desert/catalog.ts'
import { WATER_PHASES } from '../src/content/water/catalog.ts'
import { FOREST_PHASES } from '../src/content/forest-campaign.ts'

const ids=phases=>phases.map(phase=>phase.id)
const roles=['archer','mage','summoner']
const heroIds=roles.map(role=>'release-'+role)
const oldSave={format:'wildverse.save',version:14,arenas:[],calibrations:[[],[]],profiles:[{
  id:'release-test',name:'Equipo de validación',forestVictories:ids(FOREST_PHASES),
  waterVictories:ids(WATER_PHASES),desertVictories:ids(DESERT_PHASES),candyVictories:ids(CANDY_PHASES),
  characters:roles.map((role,i)=>({id:heroIds[i],name:['Arco','Magia','Guía'][i],role,
    species:['tiger','dragon','panda'][i],color:['#ffcc7b','#9c76ff','#6befba'][i],
    progression:{level:32,xp:0,points:62},attributes:{},equipment:{},skills:{}})),
}]}
const server=process.env.WILDVERSE_RELEASE_URL?undefined:await preview({
  configFile:false,base:'/family-arpg/',preview:{host:'127.0.0.1',port:0},
})
const url=process.env.WILDVERSE_RELEASE_URL??`http://127.0.0.1:${server.httpServer.address().port}/family-arpg/`
let browser
try {
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--enable-unsafe-swiftshader']})
  for(const [width,height] of [[1366,768],[1920,1080]]){
    const context=await browser.newContext({viewport:{width,height}})
    try{
      const page=await context.newPage()
      page.setDefaultTimeout(15000)
      const failures=[]
      page.on('pageerror',error=>failures.push(error.message))
      page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(url))failures.push(response.status()+' '+response.url())})
      await page.addInitScript(()=>{
        window.releasePads=[0,1].map(index=>({index,id:'Mando simulado '+index,mapping:'standard',connected:true,
          timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false}))}))
        Object.defineProperty(navigator,'getGamepads',{value:()=>window.releasePads})
      })
      await page.goto(url)
      assert.equal(await page.title(),'Wildverse v0.9.3 · Tierra prehistórica')
      await page.locator('#open-saves').click()
      await page.locator('#import-save').click()
      const dialog=page.locator('#import-dialog')
      await dialog.getByLabel('Archivo de partida').setInputFiles({
        name:'wildverse-partida-prueba.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(oldSave)),
      })
      await dialog.getByRole('button',{name:'Revisar copia'}).click()
      await dialog.getByRole('button',{name:'Restaurar esta copia'}).click()
      await page.getByText('Copia restaurada.',{exact:true}).waitFor()
      await page.reload()
      await page.locator('#open-party').click()
      await page.locator('#party-size').selectOption('3')
      const slots=page.locator('#party-selectors fieldset')
      for(let i=0;i<3;i++){
        await slots.nth(i).getByLabel('Personaje').selectOption(heroIds[i])
        await slots.nth(i).getByLabel('Dispositivo').selectOption(['keyboard','pad-0','pad-1'][i])
      }
      await page.locator('#enter-village').click()
      const hub=page.locator('#village-screen')
      const portal=hub.locator('[data-portal=prehistoric]')
      await portal.click()
      assert.equal(await portal.getAttribute('data-state'),'open')
      await hub.locator('#forest-phase').selectOption('prehistoria-fase-1')
      const enter=hub.locator('#enter-dungeon')
      const ready=()=>page.getByText('Listos para explorar',{exact:true}).waitFor()
      const state=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
        const open=indexedDB.open('wildverse',1)
        open.onerror=()=>reject(open.error)
        open.onsuccess=()=>{
          const db=open.result,tx=db.transaction('saves','readonly'), store=tx.objectStore('saves')
          const request=store.get('current')
          const out={rows:[]}
          request.onsuccess=()=>{
            out.version=request.result.data.version
            const refs=request.result.parts?.dungeons
            if(!refs){out.rows=request.result.data.dungeons??[];return}
            for(const ref of refs){
              const value=store.get(ref)
              value.onsuccess=()=>out.rows.push(value.result)
            }
          }
          tx.oncomplete=()=>{db.close();resolve(out)}
          tx.onerror=()=>reject(tx.error)
        }
      }))
      const valley=save=>save.rows.find(row=>row.dungeon?.mapId==='prehistoria-fase-1')?.dungeon
      await enter.click()
      await ready()
      assert.deepEqual(await page.locator('#party h3').allTextContents(),['Arco','Magia','Guía'])
      const before=await state()
      assert.equal(before.version,15)
      const start=valley(before)
      assert.ok(start,'Guardado inicial no encontrado')
      await page.keyboard.down('d')
      await page.evaluate(()=>window.releasePads.forEach(pad=>pad.axes[0]=1))
      await page.waitForTimeout(600)
      await page.keyboard.up('d')
      await page.evaluate(()=>window.releasePads.forEach(pad=>pad.axes[0]=0))
      if(process.env.WILDVERSE_VISUAL_OUT){
        await mkdir(process.env.WILDVERSE_VISUAL_OUT,{recursive:true})
        await page.screenshot({path:path.join(process.env.WILDVERSE_VISUAL_OUT,`release-093-${width}.png`)})
      }
      await page.keyboard.press('Escape')
      await page.locator('#pause-village').click()
      await page.locator('#confirm-village-return').click()
      await hub.waitFor()
      assert.equal(await page.locator('#game canvas').count(),0)
      const end=valley(await state())
      assert.equal(end.run,start.run)
      assert.ok(end.players.every((player,i)=>player.x>start.players[i].x+20),JSON.stringify({before:start.players,after:end.players}))
      assert.match(await enter.textContent(),/Continuar/)
      await enter.click()
      await ready()
      assert.equal(valley(await state()).run,end.run)
      assert.deepEqual(failures,[])
      console.log(JSON.stringify({version:15,from:14,width,height,party:3,controls:['teclado','mando simulado','mando simulado'],moved:true,saved:true,resumed:true,failedRequests:failures.length}))
    }finally{await context.close()}
  }
}finally{await browser?.close();await server?.close()}
