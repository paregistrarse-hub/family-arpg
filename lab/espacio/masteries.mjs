import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  await page.goto((process.env.PLANET_PILOT_URL??'http://127.0.0.1:4549')+'/lab/espacio/')
  const results=[]
  for(const [star,party] of [['planeta-habilidad',1],['planeta-cooperacion',3],['planeta-dominio',3]].filter(([id])=>!process.env.PLANET_TRIAL||id===process.env.PLANET_TRIAL)){
    const row=await page.evaluate(async ({star,party})=>{
      const [{PLANET_STARS},{PLANET_PHASES,PLANET_DESIGN},{dungeonMap},{exerciseDungeon},{challengeCharacter,challengePassed},{clearPath,canOccupy},{masteryCommand},{planetContains}]=await Promise.all([
        import('/src/content/planet/masteries.ts'),import('/src/content/planet/catalog.ts'),import('/src/content/maps/index.ts'),
        import('/tests/fixtures/dungeon-probe.mjs'),import('/src/domain/campaign.ts'),import('/src/game/arena.ts'),
        import('/tests/fixtures/prehistoric-mastery-driver.mjs'),import('/src/game/planet-cues.ts'),
      ])
      const picks=(star==='planeta-dominio'?['mage','archer','summoner']:['archer','mage','warrior']).slice(0,party)
      const characters=picks.map((role,i)=>challengeCharacter({id:role,name:role,role,species:'panda',color:'#87cbcd',skills:{},attributes:{},equipment:{},
        progression:{level:50,xp:0,points:0}},star))
      const map=dungeonMap(PLANET_STARS.find(row=>row.id===star).mapId)
      const driver=(scene,player,focus,idle)=>{
        if(star==='planeta-habilidad'){
          const {dungeon}=scene,h=dungeon.pilotLasers
          const at=player.position
          const p=PLANET_PHASES[0].hazards.find(p=>p.zone===dungeon.map.zones[dungeon.objective].id)
          if(p){
            const r=PLANET_DESIGN.patterns['laser-grid']
            const elapsed=scene.elapsed-h.clockOrigin-1000-p.offsetMs
            const cycle=r.warningMs+r.activeMs+r.recoveryMs
            const age=elapsed<0?cycle:elapsed%cycle
            const delta={x:p.position.x-at.x,y:p.position.y-at.y}
            const lateral=p.axis==='horizontal'?delta.y:delta.x
            const along=p.axis==='horizontal'?delta.x:delta.y
            if(Math.abs(lateral)<50&&Math.abs(along)<220&&age<r.warningMs+r.activeMs&&age>=r.warningMs-450){
              return {...idle,x:p.axis==='vertical'?(lateral>0?-1:1):0,y:p.axis==='horizontal'?(lateral>0?-1:1):0}
            }
            if(!dungeon.state.safeCircuits?.includes(p.id)&&age>r.warningMs+r.activeMs+120&&clearPath(at,p.position,14,dungeon.collision)){
              return {...idle,...delta}
            }
          }
        }
        if(star==='planeta-dominio'){
          const {dungeon}=scene,at=player.position
          const move=dungeon.active.find(pack=>pack.pack.boss)?.behavior?.move
          if(move){
            const rule=PLANET_DESIGN.patterns[move.id],age=scene.elapsed-move.started
            const risky=p=>move.areas.some(area=>planetContains(p,area,dungeon.collision))
            const projected={x:at.x+player.body.velocity.x*.22,y:at.y+player.body.velocity.y*.22}
            if(rule.damage&&(risky(at)||risky(projected))&&age>=rule.warningMs-850){
              const outs=Array.from({length:24},(_,i)=>{
                const angle=i*Math.PI/12
                return {x:at.x+100*Math.cos(angle),y:at.y+100*Math.sin(angle)}
              }).filter(p=>!risky(p)&&canOccupy(p,15,dungeon.collision)&&clearPath(at,p,14,dungeon.collision))
              const out=outs.sort((a,b)=>Math.hypot(a.x-focus.x,a.y-focus.y)-Math.hypot(b.x-focus.x,b.y-focus.y))[0]
              if(out)return {...idle,x:out.x-at.x,y:out.y-at.y}
            }
          }
          const body=dungeon.active.find(pack=>pack.pack.boss)?.enemies[0]
          if(body?.alive&&player.life/player.stats.life<.44){
            const dist=(q,b)=>Math.hypot(q.x-b.x,q.y-b.y)
            const away=Array.from({length:16},(_,i)=>{
              const angle=i*Math.PI/8
              return {x:at.x+82*Math.cos(angle),y:at.y+82*Math.sin(angle)}
            }).filter(p=>canOccupy(p,15,dungeon.collision)&&clearPath(at,p,14,dungeon.collision)&&
              dist(scene.players[0].position,p)<320)
            const out=away.sort((a,b)=>dist(b,body.position)-dist(a,body.position))[0]
            if(out&&dist(out,body.position)>dist(at,body.position)+20)return {...idle,x:out.x-at.x,y:out.y-at.y}
          }
          return masteryCommand(scene,player,focus,idle)
        }
        if(star==='planeta-cooperacion'){
          const generator=scene.dungeon.prehistoryNestTargets?.[0]
          if(generator){
            const from=player.position
            const pack=scene.dungeon.active.find(entry=>entry.pack.id.startsWith('nest-')&&entry.enemies.some(e=>e.alive))
            if(pack){
              const near=pack.enemies.filter(e=>e.alive).sort((a,b)=>Math.hypot(a.position.x-generator.position.x,a.position.y-generator.position.y)-
                Math.hypot(b.position.x-generator.position.x,b.position.y-generator.position.y))[0]
              const id=near?.position
              if(id&&clearPath(from,id,0,scene.dungeon.collision))return {...idle,x:id.x-from.x,y:id.y-from.y,basic:true,special:true}
            }
          }
          return masteryCommand(scene,player,focus,idle)
        }
      }
      const result=await exerciseDungeon(picks,{map,characters,challenge:true,star,normal:true,driver,maxSteps:18000})
      return {star,phase:result.phase,pass:challengePassed(star,map,result.snapshot),
        safe:result.snapshot.safeCircuits,trapHits:result.snapshot.trapHits,damaged:result.snapshot.generatorsDamaged,
        nests:result.snapshot.completedNestIds,patterns:result.snapshot.bossPatterns,cleared:result.cleared,
        downs:result.snapshot.stats.map(s=>s.downs)}
    },{star,party})
    console.log(JSON.stringify(row))
    results.push(row)
  }
  assert.ok(results.every(row=>row.phase==='victory'&&row.pass))
}finally{await browser.close()}
