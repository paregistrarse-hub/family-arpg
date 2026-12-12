// Opt-in validation: only chooses the same movement and attack commands
// exposed to a player. Reads enemy positions and the current (visible) warning
// to simulate a controlled strategy. Never modifies life, damage or encounters.
import { canOccupy, clearPath } from '../../src/game/arena.ts'
import { distance } from '../../src/domain/combat.ts'

export function masteryCommand(scene, player, focus, idle) {
  const { map, collision } = scene.dungeon
  const origin = player.position
  const battle=scene.dungeon.active.find(pack=>pack.behavior?.clock)
  const cue=battle?.behavior.clock.snapshot()
  const boss=battle?.enemies[0]?.position
  const imminent=cue?.pattern&&cue.target&&boss&&['warning','active'].includes(cue.stage)
  const now=scene.elapsed
  const anchor=boss?{x:boss.x-170,y:boss.y-180}:focus
  const enemies=scene.dungeon.active.flatMap(pack=>pack.enemies).concat(scene.enemyAI?.reinforcements??[]).filter(e=>e.alive&&e.body.enable && distance(e.position,origin)<580)
  const hazards=(map.hazards??[]).filter((h,i)=>{
    const age=(now+i*577)%h.periodMs
    return h.zone===map.zones[scene.dungeon.state.checkpoint]?.id && age<h.warningMs+h.activeMs && distance(h.position,origin)<h.radius+160
  })
  const dangerous=at=>{
    let cost=0
    if(imminent){
      const mark=cue.target,p=cue.pattern
      if(p.shape!=='lane') cost+=Math.max(0,p.radius+22-distance(at,mark))*40
      else{
        const length=Math.max(1,distance(boss,mark)),dx=(mark.x-boss.x)/length,dy=(mark.y-boss.y)/length
        const dX=at.x-boss.x,dY=at.y-boss.y, forward=dX*dx+dY*dy
        if(forward>-18&&forward<p.reach+18)cost+=Math.max(0,p.radius+19-Math.abs(dX*dy-dY*dx))*40
      }
    }
    for(const h of hazards)if(clearPath(h.position,at,0,collision))cost+=Math.max(0,h.radius+15-distance(at,h.position))*4
    for(const projectile of scene.enemyAI?.projectiles??[]){
      if(distance(projectile.position,at)>210)continue
      const dx=at.x-projectile.position.x,dy=at.y-projectile.position.y
      const front=dx*projectile.direction.x+dy*projectile.direction.y
      if(front>=-20&&front<95 && front<projectile.remaining+23)
        cost+=Math.max(0,34-Math.abs(dx*projectile.direction.y-dy*projectile.direction.x))*12
    }
    for(const e of enemies)if(!e.isBoss){
      const target=e.position
      const range=e.archetype==='healer'?100:e.archetype==='shooter'?248:e.profile?.charge?225:e.definition.range+85
      const dist=distance(target,at)
      if(dist<range&&clearPath(target,at,0,collision))cost+=(range-dist)*(e.profile?.charge?1.6:e.archetype==='shooter'?.8:2)
    }
    return cost
  }
  const visible=enemies.filter(e=>distance(origin,e.position)<=player.stats.basic.range+e.extraReach-12&&clearPath(origin,e.position,1,collision)).sort((a,b)=>distance(a.position,origin)-distance(b.position,origin))
  const cost=dangerous(origin)
  // The moving King can put the same warning next to different pieces of cover.
  // Exit circular marks with short, outward steps instead of repeatedly changing
  // direction to favor the old anchor on the other side of a wall.
  if (imminent && cue.pattern.shape !== 'lane') {
    const marked = distance(origin, cue.target)
    if (marked < cue.pattern.radius + 22) {
      let escape, gain = 0.02
      for (let direction = 0; direction < 32; direction++) {
        const angle = direction * Math.PI / 16
        const at = { x: origin.x + 14 * Math.cos(angle), y: origin.y + 14 * Math.sin(angle) }
        if (!canOccupy(at, 16, collision) || !clearPath(origin, at, 14, collision) ||
            !scene.dungeon.clearBossBody(origin, at)) continue
        const improvement = distance(at, cue.target) - marked
        if (improvement > gain) { gain = improvement; escape = at }
      }
      if (escape) return { ...idle, x: escape.x - origin.x, y: escape.y - origin.y }
    }
  }
  if(boss&&!imminent&&distance(origin,anchor)>75&&clearPath(origin,anchor,14,collision)) {
    return {...idle,x:anchor.x-origin.x,y:anchor.y-origin.y}
  }
  if(cost>0 || visible.length) {
    const enemy=visible[0]
    if(cost<20 && enemy && now+17>=player.nextAttack){
      const x=enemy.position.x-origin.x,y=enemy.position.y-origin.y
      return {...idle,x,y,basic:true,special:!enemy.isBoss&&distance(origin,enemy.position)<player.stats.special.range-14&&player.mana>=player.stats.special.cost}
    }
    if(cost===0&&enemy) return idle
    if(cost>0) {
      let best,score=Infinity
      for(let n=0;n<24;n++){
        const angle=n*Math.PI/12
        const at={x:origin.x+Math.cos(angle)*86,y:origin.y+Math.sin(angle)*86}
        if(!canOccupy(at,16,collision)||!clearPath(origin,at,14,collision))continue
        const middle={x:(origin.x+at.x)*.5,y:(origin.y+at.y)*.5}
        const near={x:(origin.x*3+at.x)*.25,y:(origin.y*3+at.y)*.25}
        const penalty=dangerous(at)*3+(imminent?dangerous(middle)*2+dangerous(near):0)+(enemy?Math.max(0,distance(enemy.position,at)-340)*.25:0)+distance(anchor,at)*.024
        if(penalty<score){best=at;score=penalty}
      }
      if(best&&score < cost*(imminent?6:3)+distance(anchor,origin)*.024-1)
        return {...idle,x:best.x-origin.x,y:best.y-origin.y,basic:false}
      if(enemy&&now+17>=player.nextAttack){
        return {...idle,x:enemy.position.x-origin.x,y:enemy.position.y-origin.y,basic:true,special:distance(origin,enemy.position)<player.stats.special.range-14}
      }
    }
  }
}
