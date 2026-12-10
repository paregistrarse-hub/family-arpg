// Validation driver: reads current, visible combat cues and emits ordinary player
// commands. Does not alter health, opponents, rewards, collisions, or timing.
import { canOccupy, clearPath, clipPath } from '../../src/game/arena.ts'
import { buildHazard, prehistoricCue, prehistoricHerdSegment, pulseSettings } from '../../src/domain/prehistoric-hazards.ts'
import { distance } from '../../src/domain/combat.ts'

const toward = (a,b,f) => ({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f})
const disk = (at,center,r) => Math.max(0,r-distance(at,center))
const line = (at,from,to,r) => {
  const x = to.x-from.x, y = to.y-from.y
  const p = Math.min(1,Math.max(0,((at.x-from.x)*x+(at.y-from.y)*y)/Math.max(1,x*x+y*y)))
  return disk(at,toward(from,to,p),r)
}
const inRect = ({x,y},r) => x>=r.x&&y>=r.y&&x<=r.x+r.width&&y<=r.y+r.height

function visibleThreats(scene, origin) {
  const {collision,prehistoricHazards:h} = scene.dungeon
  const now=scene.elapsed, out=[]
  for (const {behavior,enemies} of scene.dungeon.active) {
    const cue=behavior?.clock?.cast
    if (!cue || !enemies[0]?.alive || !('pattern' in cue)) continue
    const {pattern:p,origin:from,target,start}=cue
    if(now>start+p.warningMs+p.activeMs || distance(origin,target)>p.reach+180) continue
    if(p.shape==='lane'){
      const d=Math.max(1,distance(from,target))
      const to=clipPath(from,toward(from,target,p.reach/d),0,collision)
      out.push(at=>clearPath(from,at,0,collision)?line(at,from,to,p.radius+18)*16:0)
    }else{
      const center=p.shape==='ring'?from:target
      out.push(at=>clearPath(from,at,0,collision)?disk(at,center,p.radius+17)*16:0)
    }
  }
  for(const enemy of [...scene.ordinaryEnemies, ...scene.enemyAI.temporary]) {
    const s = scene.enemyAI.states.get(enemy)
    if (!s) continue
    if(!enemy.alive||distance(origin,enemy.position)>430)continue
    const from=enemy.position
    if(s.intent){
      const {kind,position:at,ends}=s.intent
      if(kind==='charge'||kind==='projectile'||kind==='beam')
        out.push(p=>clearPath(from,p,0,collision)?line(p,from,at,kind==='charge'?49:39)*5:0)
      else if(['strike','area','explode'].includes(kind))
        out.push(p=>clearPath(from,p,0,collision)?disk(p,from,enemy.definition.range+21)*(ends-now<260?6:1.5):0)
    }
    if(s.dash) out.push(at=>line(at,from,s.dash.goal,50)*7)
  }
  for(const q of scene.enemyAI.projectiles) if(distance(origin,q.position)<220){
    const l=Math.min(q.remaining,155)
    const end={x:q.position.x+q.direction.x*l,y:q.position.y+q.direction.y*l}
    out.push(at=>line(at,q.position,end,31)*7)
  }
  for(const p of h?.activeByZone.get(h.zone)??[]){
    const s=h.schedules.get(p.id)
    if(!s||s.finished||s.startsAt===undefined||now<s.startsAt)continue
    const e=buildHazard(p,s.startsAt,1)
    if(e.kind==='herd'){
      const cue=prehistoricCue(e,now)
      if(cue==='warning' || cue==='active'){
        const {from,to} = cue==='warning'?e:prehistoricHerdSegment(e,now)
        out.push(at=>line(at,from,to,e.radius+17)*10)
      }
    }else if(e.kind==='meteor'){
      if(prehistoricCue(e,now)!=='ended')out.push(at=>clearPath(e.center,at,0,collision)?disk(at,e.center,e.blastRadius+18)*10:0)
    }else if(p.position && pulseSettings[p.kind]){
      const cfg=pulseSettings[p.kind]
      if(now<s.startsAt+cfg.warningMs+cfg.activeMs)out.push(at=>clearPath(p.position,at,0,collision)?disk(at,p.position,(p.radius??cfg.radius)+15)*4:0)
    }
  }
  for(const entry of h?.lava??[]){
    const p=entry.placement
    if(p.safe&&distance(origin,{x:p.area.x+p.area.width*.5,y:p.area.y+p.area.height*.5})>Math.max(p.area.width,p.area.height)+250)continue
    out.push(at=>inRect(at,p.area)&&!p.safe?.some(r=>inRect(at,r))?550:0)
  }
  return out
}

export function masteryCommand(scene, player, focus, idle) {
  if(!player.alive) return idle
  const {collision,prehistoricNests}=scene.dungeon, origin=player.position
  const threats=visibleThreats(scene,origin)
  const risk=at=>threats.reduce((sum,threat)=>sum+threat(at),0)
  const enemies=scene.enemies.filter(e=>e.canBeTargeted&&e.alive&&e.body.enable)
  const nest=prehistoricNests?.targets[0]
  const seen=enemies.filter(e=>distance(origin,e.position)<640&&clearPath(origin,e.position,1,collision))
  const range=player.stats.basic.range
  const desired=player.stats.basic.shape==='arc'?range*.68:Math.min(range*.72,278)
  const enemy=seen.map(e=>({e,score:distance(origin,e.position)+
    (nest?distance(nest.position,e.position)*.45:0)+(e.archetype==='healer'?-75:0)})).sort((a,b)=>a.score-b.score)[0]?.e
  const distanceTo=enemy?distance(origin,enemy.position):Infinity
  const pendingBoss=scene.dungeon.definitions.find(entry=>entry.pack.boss &&
    scene.dungeon.accessible(entry) && !scene.dungeon.state.cleared.includes(entry.pack.id) &&
    !scene.dungeon.active.some(active=>active.pack.id===entry.pack.id))
  if(!enemy && pendingBoss && distance(origin,pendingBoss.pack.position)<300){
    const at=pendingBoss.pack.position
    const position={x:at.x-185,y:at.y+(player.number-2)*46}
    if(distance(origin,position)>14)return {...idle,x:position.x-origin.x,y:position.y-origin.y}
    return idle
  }
  const danger=risk(origin)
  if(danger>3){
    let best,score=danger*5
    for(let i=0;i<24;i++){
      const angle=Math.PI*i/12
      const at={x:origin.x+Math.cos(angle)*78,y:origin.y+Math.sin(angle)*78}
      if(!canOccupy(at,15,collision)||!clearPath(origin,at,14,collision))continue
      const value=risk(at)*3+risk(toward(origin,at,.5))*1.4+risk(toward(origin,at,.24))*.55
        +(enemy?Math.max(0,distance(enemy.position,at)-range-enemy.extraReach)*.13:0)
        +distance(focus,at)*.002
      if(value<score){score=value;best=at}
    }
    if(best)return {...idle,x:best.x-origin.x,y:best.y-origin.y}
  }
  const inRange=enemy&&distanceTo<=range+enemy.extraReach-3
  const special=enemy&&player.mana>=player.stats.special.cost&&distanceTo<=player.stats.special.range+enemy.extraReach-12
  if(enemy?.profile?.charge && distanceTo<230 && player.stats.basic.shape!=='arc' && !nest){
    let best,score=0
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8, at={x:origin.x+Math.cos(a)*65,y:origin.y+Math.sin(a)*65}
      if(!clearPath(origin,at,14,collision))continue
      const value=distance(enemy.position,at)-distanceTo-risk(at)*2
      if(value>score){best=at;score=value}
    }
    if(best && score>15)return {...idle,x:best.x-origin.x,y:best.y-origin.y}
  }
  if(inRange || special){
    const x=enemy.position.x-origin.x,y=enemy.position.y-origin.y
    const angle=Math.atan2(y,x)
    const facing=Math.cos(player.heading-angle)>=.984
    // Do not chase inside the hit circle at every firing frame.
    if(!facing)return {...idle,x,y,basic:!!inRange,special:!!special}
    if(distanceTo<desired*.56 && player.stats.basic.shape!=='arc'){
      const away=toward(origin,enemy.position,-55/Math.max(1,distanceTo))
      if(clearPath(origin,away,14,collision)&&risk(away)<4)return {...idle,x:-x,y:-y}
    }
    return {...idle,basic:!!inRange,special:!!special}
  }
  if(enemy&&clearPath(origin,enemy.position,14,collision)&&risk(toward(origin,enemy.position,Math.min(1,50/Math.max(1,distanceTo))))<6)
    return {...idle,x:enemy.position.x-origin.x,y:enemy.position.y-origin.y}
}
