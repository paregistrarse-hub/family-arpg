import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { strict as assert } from 'node:assert'
import { PREHISTORIC_PHASES } from '../src/content/prehistoric/catalog.ts'
import { FOREST_PHASES } from '../src/content/forest-campaign.ts'
import { CANDY_PHASES } from '../src/content/candy/catalog.ts'
import { DESERT_PHASES } from '../src/content/desert/catalog.ts'
import { WATER_PHASES } from '../src/content/water/catalog.ts'
async function saved(page, key = 'current') {
  return page.evaluate(key => new Promise((resolve, reject) => {
    const request = indexedDB.open('wildverse', 1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('saves', 'readonly')
      const store = tx.objectStore('saves')
      const head = store.get(key)
      let document
      head.onsuccess = () => {
        document = head.result?.data
        if (!head.result?.parts) return
        for (const [group, refs] of Object.entries(head.result.parts)) {
          if (group === 'dungeons' && refs.length === 0) continue
          document[group] = []
          for (const [index, ref] of refs.entries()) {
            const row = store.get(ref)
            row.onsuccess = () => { document[group][index] = row.result }
          }
        }
      }
      tx.oncomplete = () => { db.close(); resolve(document) }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  }), key)
}

async function overwriteSave(page, data) {
  await page.evaluate(data => new Promise((resolve, reject) => {
    const open = indexedDB.open('wildverse', 1)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('saves', 'readwrite')
      tx.objectStore('saves').put({ revision: crypto.randomUUID(), data }, 'current')
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  }), data)
}

async function createProfile(page, name) {
  await page.getByLabel('Nombre del perfil', { exact: true }).fill(name)
  await page.getByRole('button', { name: 'Crear perfil', exact: true }).click()
  await page.locator('#menu-notice').filter({ hasText: 'Perfil creado.' }).waitFor()
}

async function createCharacter(page, name, species, role, color) {
  await page.getByLabel('Nombre del personaje', { exact: true }).fill(name)
  await page.getByLabel('Especie', { exact: true }).selectOption(species)
  await page.getByLabel('Clase', { exact: true }).selectOption(role)
  if (color) await page.getByLabel('Color', { exact: true }).selectOption(color)
  await page.getByRole('button', { name: 'Crear personaje', exact: true }).click()
  await page.locator('#character-list').getByText(name, { exact: true }).waitFor()
}

const root=process.env.WV_REPO || process.cwd()
const server=await preview({root,configFile:false,base:'/family-arpg/',preview:{host:'127.0.0.1',port:0}})
const url=`http://127.0.0.1:${server.httpServer.address().port}/family-arpg/`
let browser
try {
browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined, args:['--enable-unsafe-swiftshader']})
const context=await browser.newContext({viewport:{width:1366,height:768}})
const page=await context.newPage()
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
await page.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext
  const gl=[]
  const track=(context,list)=>{
    if(context && !list.some(x=>x.deref()===context)) list.push(new WeakRef(context))
    return context
  }
  HTMLCanvasElement.prototype.getContext=function(...args){
    const value=Reflect.apply(original,this,args)
    return /^webgl/.test(args[0]) || args[0]==='experimental-webgl'?track(value,gl):value
  }
  const audio=[]
  const buffers=[], sources=[]
  const audioCtor=window.AudioContext
  const stdSource=audioCtor?.prototype.createBufferSource
  const stdDecode=audioCtor?.prototype.decodeAudioData
  if(stdSource)audioCtor.prototype.createBufferSource=function(...args){return track(Reflect.apply(stdSource,this,args),sources)}
  if(stdDecode)audioCtor.prototype.decodeAudioData=function(...args){return Reflect.apply(stdDecode,this,args).then(buffer=>track(buffer,buffers))}
  if(audioCtor)window.AudioContext=new Proxy(audioCtor,{construct(...args){return track(Reflect.construct(...args),audio)}})
  window.collectStats=()=>({
    glAlive:gl.filter(r=>r.deref()).length,
    glUsable:gl.filter(r=>{const x=r.deref();return x&&!x.isContextLost()}).length,
    glCreated:gl.length,
    audioAlive:audio.filter(r=>r.deref()?.state !== undefined).length,
    audioOpen:audio.filter(r=>{const x=r.deref();return x&&x.state!=='closed'}).length,
    audioCreated:audio.length,
    audioBuffers:buffers.filter(r=>r.deref()).length,
    audioBufferPcmBytes:buffers.reduce((sum,r)=>{const a=r.deref();return sum+(a?a.length*a.numberOfChannels*4:0)},0),
    audioSources:sources.filter(r=>r.deref()).length,
    gameCanvases:document.querySelectorAll('#game canvas').length,
  })
})
await page.goto(url)
await page.locator('#open-profiles').click()
await createProfile(page,'Paleontólogos')
await createCharacter(page,'Roca','panda','warrior')
const data=await saved(page)
const ids=list=>list.map(x=>x.id)
Object.assign(data.profiles[0],{forestVictories:ids(FOREST_PHASES),waterVictories:ids(WATER_PHASES),desertVictories:ids(DESERT_PHASES),candyVictories:ids(CANDY_PHASES),prehistoriaVictories:ids(PREHISTORIC_PHASES.slice(0,4))})
await overwriteSave(page,data)
await page.reload()
await page.locator('#open-party').click()
await page.locator('#enter-village').click()
const hub=page.locator('#village-screen')
await hub.locator('[data-portal=prehistoric]').click()
const cdp=await context.newCDPSession(page)
async function sample(phase,cycle,state){
 await cdp.send('HeapProfiler.collectGarbage')
 await cdp.send('HeapProfiler.collectGarbage')
 const object=await cdp.send('Runtime.evaluate',{expression:'document',objectGroup:'memory-sample'})
 const eventRows=(await cdp.send('DOMDebugger.getEventListeners',{objectId:object.result.objectId})).listeners
 const visibilityListeners=eventRows.filter(e=>/visibilitychange$/.test(e.type)).length
 await cdp.send('Runtime.releaseObjectGroup',{objectGroup:'memory-sample'})
 const [heap,dom,extra]=await Promise.all([cdp.send('Runtime.getHeapUsage'),cdp.send('Memory.getDOMCounters'),page.evaluate(()=>window.collectStats())])
 const result={phase,cycle,state,visibilityListeners,...heap,...dom,...extra}
 console.log(JSON.stringify(result))
 return result
}
const baseline=await sample(0,0,'baseline')
const rounds=Number(process.env.WV_CYCLES || 20)
assert.ok(Number.isInteger(rounds)&&rounds>=1&&rounds<=100,'WV_CYCLES debe estar entre 1 y 100')
const assertClean=current=>{
  if(process.env.WV_ASSERT_CLEAN==='1'){
    assert.equal(current.visibilityListeners,baseline.visibilityListeners,'listener de visibilidad retenido')
    assert.equal(current.gameCanvases,0,'elemento canvas retenido')
  }
}
for (const [i,phase] of PREHISTORIC_PHASES.entries()) {
  await hub.locator('#forest-phase').selectOption(phase.id)
  for(let n=1;n<=rounds;n++){
    await hub.locator('#enter-dungeon').click()
    await page.getByText('Listos para explorar',{exact:true}).waitFor()
    await page.locator('#game canvas').waitFor()
    await page.keyboard.down('d')
    await page.waitForTimeout(115)
    await page.keyboard.up('d')
    const sampled=[1,5,10,15,rounds].includes(n)
    if(sampled)await sample(i+1,n,'active')
    await page.keyboard.press('Escape')
    await page.locator('#pause-village').click()
    await page.locator('#confirm-village-return').click()
    await hub.waitFor()
    await page.locator('#game canvas').waitFor({state:'detached'})
    if(sampled)assertClean(await sample(i+1,n,'released'))
  }
}
await page.waitForTimeout(1000)
assertClean(await sample(0,rounds*5,'final'))
assert.deepEqual(errors,[])
} finally {
await browser?.close()
await server.close()
}
