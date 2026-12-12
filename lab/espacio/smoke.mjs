import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const base=process.env.PLANET_PILOT_URL??'http://127.0.0.1:4549'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',resp=>{if(resp.status()>=400)errors.push(resp.status()+' '+resp.url())})
  await page.goto(base+'/lab/espacio/')
  await page.getByRole('button',{name:'1 jugador'}).click()
  await page.waitForFunction(()=>document.querySelector('#status')?.textContent?.startsWith('Zona 1'))
  await page.keyboard.down('KeyD')
  await page.waitForTimeout(1300)
  await page.keyboard.up('KeyD')
  await page.screenshot({path:'/tmp/wv-space-pilot.png'})
  await page.reload()
  for (const n of [1,3]){
    const result=await page.evaluate(async n=>{
      const [{planetPilotMap},{exerciseDungeon},{challengeCharacter}]=await Promise.all([
        import('/src/content/planet/pilot.ts'),import('/tests/fixtures/dungeon-probe.mjs'),import('/src/domain/campaign.ts')])
      const party=['warrior','archer','mage'].slice(0,n)
      const characters=party.map(role=>challengeCharacter({id:role,name:role,role,species:'panda',color:'#87cbcd',skills:{},attributes:{},equipment:{},
        progression:{level:40,xp:0,points:0}},'prehistoria-habilidad'))
      const s=await exerciseDungeon(party,{map:planetPilotMap(n),characters,normal:true,chests:true,gateAudit:true,steps:6000,debug:true})
      return {phase:s.phase,checkpoints:s.checkpoints,packs:s.packs,chests:s.snapshot.chests,gates:s.gates,elapsed:s.snapshot.elapsed,party:s.party,positions:s.actualPositions,goal:s.goal,stats:s.snapshot.stats}
    },n)
    console.log(JSON.stringify({n,...result}))
    assert.equal(result.phase,'victory')
    assert.equal(result.packs.length,3)
    assert.equal(result.chests.length,2)
    assert.equal(result.gates.length,2)
    assert.ok(result.gates.every(gate=>gate.fits&&gate.centered&&gate.closed&&gate.open))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
