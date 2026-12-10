import { candyLoop } from '../graphics/candy-vfx.ts'
import { qa02ThreatLayer, qa02Threat } from '../graphics/qa02-art.ts'
import type Phaser from 'phaser'
import type { DungeonMap } from '../content/maps/types.ts'
import { clearPath, type CollisionMap } from './arena.ts'
import { sound } from '../audio/game-audio.ts'
import type { Player } from './player.ts'

export class CandyHazards {
  private readonly graphics:Phaser.GameObjects.Graphics
  private readonly qa02Outline:Phaser.GameObjects.Graphics
  private readonly art=new Map<string,NonNullable<ReturnType<typeof candyLoop>>>()
  private readonly pulses=new Map<string,{cycle:number;hit:Set<Player>}>()
  constructor(scene:Phaser.Scene,private map:DungeonMap,private collision:CollisionMap,private tookHit:()=>void){
    this.graphics=scene.add.graphics().setDepth(-.15)
    this.qa02Outline=qa02ThreatLayer(scene)
  }
  update(players:readonly Player[],zone:string,time:number){
    const g=this.graphics.clear()
    this.qa02Outline.clear()
    for(const entry of this.art.values())entry.image.setVisible(false)
    for(const [i,h] of (this.map.hazards??[]).entries()){
      if(h.zone!==zone || !players.some(p=>p.alive&&Math.hypot(p.position.x-h.position.x,p.position.y-h.position.y)<475))continue
      const start=time+577*i
      const cycle=Math.floor(start/h.periodMs), age=start%h.periodMs
      const active=age>=h.warningMs&&age<h.warningMs+h.activeMs
      const warning=age<h.warningMs
      const c=active?0xff755a:warning?0xffc189:0xd19eca
      g.fillStyle(c,active?.38:warning?.18:.08).fillCircle(h.position.x,h.position.y,h.radius)
      if(warning||active)qa02Threat(this.qa02Outline,c,active,out=>out.strokeCircle(h.position.x,h.position.y,h.radius))
      g.lineStyle(warning||active?3:1,c,warning||active?.84:.28).strokeCircle(h.position.x,h.position.y,h.radius)
      if(active&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        let view=this.art.get(h.id)
        if(!view){view=candyLoop(this.graphics.scene,h.kind,h.position,h.radius*2);if(view)this.art.set(h.id,view)}
        if(view){view.setTime(age-h.warningMs);view.image.setDepth(-.13).setAlpha(.58).setVisible(true)}
      }
      let pulse=this.pulses.get(h.id)
      if(pulse?.cycle!==cycle){pulse={cycle,hit:new Set()};this.pulses.set(h.id,pulse)
        if(warning)sound(h.kind==='hot-chocolate'?'candy-chocolate-peligro':'candy-jarabe-aviso',{priority:2,gain:.34,cooldownMs:420})}
      if(!active)continue
      for(const player of players){
        if(!player.alive||pulse.hit.has(player)||
          Math.hypot(player.position.x-h.position.x,player.position.y-h.position.y)>h.radius||
          !clearPath(h.position,player.position,0,this.collision))continue
        pulse.hit.add(player)
        const scale=this.map.zones.find(z=>z.id===zone)?.damage??1
        if(player.hurt(10*scale,time,'environment')>0){this.tookHit();sound(h.kind.endsWith('fracture')?'candy-caramelo-fractura':'candy-jarabe-impacto',{priority:3,gain:.48,cooldownMs:180})}
      }
    }
  }
  destroy(){this.qa02Outline.destroy();this.graphics.destroy();for(const view of this.art.values())view.image.destroy();this.art.clear();this.pulses.clear()}
}
