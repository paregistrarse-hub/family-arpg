import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { cpus, tmpdir } from 'node:os'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

// Both checkouts: npm ci --ignore-scripts && npm run prepare:prehistoria.
// PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/chromium node scripts/prehistory-frame-benchmark.mjs <base> <candidate> <out.json>
const [baseArg, candidateArg, output] = process.argv.slice(2)
if (!baseArg || !candidateArg || !output) throw Error('Se requieren <base> <candidate> <out.json>')
const dirs = [resolve(baseArg), resolve(candidateArg)]
const require = createRequire(join(dirs[1], 'package.json'))
const { chromium } = require('playwright-core')
const { createServer } = await import(pathToFileURL(require.resolve('vite')))
const revisions = dirs.map(cwd => execFileSync('git',['rev-parse','HEAD'],{ cwd, encoding:'utf8' }).trim())
const renderer = process.env.WILDVERSE_RENDERER ?? 'auto'
assert.ok(['auto','canvas','webgl'].includes(renderer))
const phases = (process.env.WILDVERSE_PHASES ?? '1,2,3,4,5').split(',').map(Number)
assert.ok(phases.every(x=>Number.isInteger(x)&&x>=1&&x<=5))
const reps = Number(process.env.WILDVERSE_REPETITIONS ?? 3)
const warmupMs = Number(process.env.WILDVERSE_WARMUP_MS ?? 1800)
const sampleMs = Number(process.env.WILDVERSE_SAMPLE_MS ?? 4800)
for (const n of [reps,warmupMs,sampleMs]) assert.ok(Number.isInteger(n) && n > 0)
const viewport = { width: 1366, height: 768 }
const serverEntry = '/__wildverse_phaser'
const servers = []
const caches = []
const rows = []
let browser, result
try {
  for (const root of dirs) {
    const cacheDir = await mkdtemp(join(tmpdir(), 'wildverse-frame-'))
    caches.push(cacheDir)
    const server = await createServer({
      root, configFile:false, cacheDir,
      server:{host:'127.0.0.1',port:0}, optimizeDeps:{include:['phaser']},
      plugins:[{ name:'wildverse-phaser-frame-probe', resolveId:id=>id===serverEntry?id:undefined,
        load:id=>id===serverEntry?'export { default } from "phaser"':undefined }],
    })
    await server.listen()
    servers.push(server)
  }
  browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--enable-unsafe-swiftshader']})
  result = { revisions, chromium:browser.version(), cpu:cpus()[0]?.model, platform:process.platform,
    renderer, viewport, reps, warmupMs, sampleMs, audio:false, rows }
  console.log(JSON.stringify({...result, rows:undefined}))
  for (let rep=1; rep<=reps; rep++) for (const phase of phases) for (const revision of (rep + phase) % 2 ? [1,0] : [0,1]) {
    const ctx = await browser.newContext({viewport})
    try {
      const page = await ctx.newPage()
      const pageErrors=[]
      page.on('pageerror', e=>pageErrors.push(e.message))
      page.on('response', r=>{if(r.status()>=400)pageErrors.push(r.status()+' '+r.url())})
      const html=servers[revision].resolvedUrls.local[0]+'perf.html'
      await page.route(html, r=>r.fulfill({ contentType:'text/html', body:'<!doctype html><meta charset="utf-8"><div id="game"></div>' }))
      await page.goto(html)
      const row = await page.evaluate(async ({phase,renderer,warmupMs,sampleMs,serverEntry})=>{
        const { default:Phaser } = await import(serverEntry)
        const { ArenaScene } = await import('/src/game/arena-scene.ts')
        const { dungeonMap } = await import('/src/content/maps/index.ts')
        const { dungeonParty,startDungeon,dungeonWalls,activeGates } = await import('/src/domain/dungeon.ts')
        const { canOccupy } = await import('/src/game/arena.ts')
        const { dungeonCollision } = await import('/src/domain/map-geometry.ts')

        // Snapshots only choose the start room. Real maps, scaled packs, art,
        // AI, collision and tell timings remain intact. Top up HP/mana so fight
        // does not self-terminate in a sample. This is not a fairness playtest.
        const map=dungeonMap('prehistoria-fase-'+phase)
        const starts=[
          [0,{x:620,y:1040}], [2,{x:2496,y:815}], [1,{x:1555,y:735}],
          [1,{x:1400,y:880}], [2,{x:2660,y:915}],
        ]
        const [zone,at]=starts[phase-1]
        const save=startDungeon(map,3,'benchmark-prehistoria')
        save.checkpoint=zone
        save.cleared=map.zones.slice(0,zone).flatMap(z=>z.required)
        save.players=dungeonParty(at,3)
        const collision=dungeonCollision(map.geometry,[...dungeonWalls(map),...activeGates(map,save).values()])
        if(!save.players.every(p=>canOccupy(p,15,collision)))throw Error('Inicio de benchmark obstruido: '+phase)
        const roster=[
          ['archer','monkey','spectral-arrow','arrow-storm'],
          ['mage','tiger','arcane-orb','meteor-shower'],
          ['summoner','dragon','wandering-souls','spirit-army'],
        ].map(([role,species,basic,special],i)=>({id:'perf-'+i,name:role,role,species,color:'#67edbc',
          equipment:{},skills:{basic,special},attributes:{vitality:26,defense:10,strength:22,power:20},
          progression:{level:40,points:0,xp:0}}))
        let seed=169
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
        let dt=0, updatedMs=0, start=0, readyMs=0, view
        const scene=new ArenaScene({characters:roster,
          dungeon:{map,inhabited:true,state:save,recovered:false,save:async()=>true},
          save:async()=>{throw Error('El banco no persiste perfiles')},
          commands:()=>roster.map((_,i)=>({x:dt>200?.38*Math.cos(dt/870+i*1.6):0,
            y:dt>200?.38*Math.sin(dt/1050+i*1.6):0,basic:dt>200,special:dt>220&&dt%3800<1900,interact:false})),
        },latest=>{view=latest})
        const create=scene.create.bind(scene)
        scene.create=()=>{create();readyMs=performance.now()-start}
        const update=scene.update.bind(scene)
        scene.update=(time,delta)=>{
          dt+=delta
          for(const hero of scene.players){hero.life=hero.maxLife;hero.mana=hero.maxMana}
          for(const enemy of scene.enemies)enemy.life=enemy.maxLife
          const t=performance.now();update(time,delta);updatedMs=performance.now()-t
        }
        performance.clearResourceTimings()
        const entriesBefore=new Set()
        const samples=[], peaks={enemies:0,areas:0,projectiles:0,companions:0,display:0}
        const tells=new Set(), hazards=new Set()
        let previous, renderStart, finished, startedSample
        start=performance.now()
        const game=new Phaser.Game({type:renderer==='canvas'?Phaser.CANVAS:renderer==='webgl'?Phaser.WEBGL:Phaser.AUTO,
          parent:'game',width:960,height:480,banner:false,scene:[scene],physics:{default:'arcade'},
          input:{keyboard:false,mouse:false,touch:false}})
        try {
          await new Promise((ok,no)=>{
            const timeout=setTimeout(()=>no(Error('La escena no alcanzó el final de la muestra '+phase)),30000)
            game.events.on('prerender',()=>{renderStart=performance.now()})
            game.events.on('postrender',()=>{
              if(!readyMs)return
              const t=performance.now()
              if(t-start-readyMs < warmupMs){
                for(const e of performance.getEntriesByType('resource')) if(/\.(png|json|webp)(\?|$)/i.test(e.name))entriesBefore.add(e.name)
                return
              }
              startedSample??=t
              if(previous!==undefined && t>previous) samples.push({frame:t-previous,update:updatedMs,render:t-renderStart})
              previous=t
              peaks.enemies=Math.max(peaks.enemies,scene.enemies.length)
              peaks.display=Math.max(peaks.display,scene.children.list.length)
              peaks.projectiles=Math.max(peaks.projectiles,scene.skills.projectiles.length)
              peaks.areas=Math.max(peaks.areas,scene.skills.areas.length)
              peaks.companions=Math.max(peaks.companions,scene.skills.companions.length)
              if(view?.dungeon?.boss?.tell)tells.add(view.dungeon.boss.tell)
              for(const [id,s] of scene.dungeon.prehistoricHazards?.schedules??[])if(s.previous!=='waiting'&&s.previous!=='ended')hazards.add(id)
              if(t-startedSample>=sampleMs){ finished=t; clearTimeout(timeout);ok() }
            })
          })
          const round=n=>Math.round(n*100)/100
          const percentiles=key=>{
            const xs=samples.map(s=>s[key]).sort((a,b)=>a-b)
            return Object.fromEntries([.50,.95,.99].map(p=>['p'+(100*p),round(xs[Math.max(0,Math.ceil(xs.length*p)-1)])]))
          }
          const gl=game.renderer.gl
          const ext=gl?.getExtension('WEBGL_debug_renderer_info')
          const resources=performance.getEntriesByType('resource').filter(e=>/\.(png|json|webp)(\?|$)/i.test(e.name))
          return {phase,mapId:map.id,zone,at,readyMs:round(readyMs),sampleMs:round(finished-startedSample),frames:samples.length,
            fps:round(samples.length*1000/(finished-startedSample)),frame:percentiles('frame'),update:percentiles('update'),
            render:percentiles('render'),renderer:gl?'WebGL':'Canvas 2D',hardware:gl?.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)??'Canvas 2D',
            status:view?.phase,peaks,tells:[...tells].sort(),hazards:[...hazards].sort(),
            artBeforeSample:entriesBefore.size,artRequests:resources.length,artTransferBytes:resources.reduce((n,e)=>n+e.transferSize,0)}
        }finally{
          game.destroy(true)
          await new Promise(resolve=>requestAnimationFrame(resolve))
        }
      },{phase,renderer,warmupMs,sampleMs,serverEntry})
      assert.deepEqual(pageErrors,[])
      assert.equal(row.status,'playing')
      assert.ok(row.frames>sampleMs/125 && row.peaks.enemies>=2 && row.peaks.projectiles>=1 && row.peaks.areas>=1,JSON.stringify(row))
      const report={revision:revisions[revision],rep,...row}
      rows.push(report)
      await writeFile(output,JSON.stringify(result,null,2)+'\n')
      console.log(JSON.stringify(report))
    }finally{ await ctx.close() }
  }
}finally{
  await browser?.close()
  await Promise.all(servers.map(server=>server.close()))
  await Promise.all(caches.map(dir=>rm(dir,{recursive:true,force:true})))
}
