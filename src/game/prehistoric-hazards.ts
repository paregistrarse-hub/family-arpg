import type Phaser from 'phaser'
import type { DungeonMap, Point, Rectangle } from '../content/maps/types.ts'
import {
  buildHazard, hazardTiming, isHerd, lavaVisibleAreas, placementOrigin, prehistoricCue, prehistoricHerdSegment,
  PrehistoricHazardRun, pulseSettings, type PrehistoricHazard, type PrehistoricHazardPlacement,
  type Herd, type PrehistoricTarget, type PulsePlacement,
} from '../domain/prehistoric-hazards.ts'
import { prehistoricHazardSound } from '../audio/game-audio.ts'
import { PrehistoricView, prehistoricLoop } from '../graphics/prehistoric-actors.ts'
import { canOccupy, clearPath, PLAYER_RADIUS, type CollisionMap } from './arena.ts'
import type { Player } from './player.ts'
import { threatContour, threatContourLayer } from './prehistoric-threat-art.ts'

export type { PrehistoricHazardPlacement } from '../domain/prehistoric-hazards.ts'
type Loop = NonNullable<ReturnType<typeof prehistoricLoop>>
type Progress = 'waiting' | 'warning' | 'active' | 'impact' | 'blast' | 'ended'
type TimedEvent = Exclude<PrehistoricHazard, { kind:'lava' }>
type Profile = Exclude<PrehistoricHazardPlacement,{kind:'lava-river'}>
interface Schedule {
  startsAt?: number; previous: Progress; hit: Set<Player>; fallPlayed?: boolean; finished?: boolean
}
interface Movement { until: number; x: number; y: number }
const status = (): Schedule => ({ previous: 'waiting', hit: new Set() })
const point = (a: Point,b: Point,t: number): Point => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
const distance = (a: Point,b: Point) => Math.hypot(a.x-b.x,a.y-b.y)
const lavaColor = 0xff6838
function drawDisk(g: Phaser.GameObjects.Graphics, outline: Phaser.GameObjects.Graphics, at: Point, radius: number, color: number, active: boolean) {
  g.fillStyle(color,active?.28:.12).fillCircle(at.x,at.y,radius)
  threatContour(outline, color, active, edges => edges.strokeCircle(at.x,at.y,radius))
}

/** The location data lives with the map; events are driven by arena simulation time, never by audio length or wall time. */
export class PrehistoricHazards {
  private readonly graphics: Phaser.GameObjects.Graphics
  private readonly outline: Phaser.GameObjects.Graphics
  private readonly run = new PrehistoricHazardRun()
  private readonly schedules = new Map<string,Schedule>()
  private readonly views = new Map<string,Loop>()
  private readonly push = new Map<Player,Movement>()
  private readonly herds: PrehistoricView[] = []
  private herdViewsUsed = 0
  private readonly activeByZone = new Map<string,PrehistoricHazardPlacement[]>()
  private readonly lava: {placement: Extract<PrehistoricHazardPlacement,{kind:'lava-river'}>; visible:Rectangle[]}[] = []
  private readonly reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  private released = false
  private zone?: string

  constructor(private readonly scene:Phaser.Scene, private readonly map:DungeonMap, private readonly collision:CollisionMap,
    private readonly tookHit:()=>void) {
    this.graphics = scene.add.graphics().setDepth(-.15)
    this.outline = threatContourLayer(scene)
    for (const p of map.prehistoricHazards ?? []) {
      if (p.kind === 'lava-river') this.lava.push({placement:p,visible:lavaVisibleAreas(p.area,p.safe??[])})
      else {
        const list = this.activeByZone.get(p.zone)
        if (list) list.push(p)
        else this.activeByZone.set(p.zone,[p])
      }
    }
  }

  get statistics(){ return this.run.statistics }
  get completedHerdIds(){ return this.run.completedHerdIds }
  get herdHitsPerHero(){ return this.run.herdHitsPerHero }

  update(players:readonly Player[],zone:string,time:number,bossWarning=false){
    if (this.released) return
    this.graphics.clear()
    this.outline.clear()
    this.herdViewsUsed = 0
    for (const {image} of this.views.values()) image.setVisible(false)
    if (this.zone !== zone) {
      for (const p of this.activeByZone.get(this.zone ?? '') ?? []) {
        const schedule = this.schedules.get(p.id)
        if (!schedule || schedule.finished) continue
        if (schedule.startsAt !== undefined && (isHerd(p) || p.kind === 'meteor-shower')) {
          const event = buildHazard(p,schedule.startsAt,1)
          if (event.kind !== 'lava') this.run.forget(event)
        }
        // Never resume an unseen warning halfway through a pending impact.
        this.schedules.delete(p.id)
      }
      this.zone = zone
    }
    const living = players.filter(p=>p.alive)
    const targets = living.map(p=> ({id:String(p.number),position:p.position,alive:true,zone}))
    const playerAt = (t: PrehistoricTarget) => living.find(p=>String(p.number) === t.id)
    const damageScale = this.map.zones.find(z=>z.id===zone)?.damage ?? 1

    for (const {placement:p,visible} of this.lava) {
      const area = p.area
      if (!living.some(player => player.position.x >= area.x-720 && player.position.x <= area.x+area.width+720 &&
        player.position.y >= area.y-570 && player.position.y <= area.y+area.height+570)) continue
      this.lavaArt(p.id,visible,time)
      const event = buildHazard(p,time,damageScale)
      this.run.update({...event,zone},targets,time,(target,damage)=>{
        const player = playerAt(target)
        if (!player || !this.damage(player,damage,time)) return false
        prehistoricHazardSound(p.kind,'contact',{group:`lava:${player.number}`,cooldownMs:900})
        return true
      })
    }

    for (const p of this.activeByZone.get(zone) ?? []) {
      if (p.kind === 'lava-river') continue
      const origin = placementOrigin(p)
      if (p.kind === 'amber-resin-pool') {
        if (living.some(player=>distance(player.position,origin)<580)) this.resin(p,living,time,damageScale)
        continue
      }
      let schedule = this.schedules.get(p.id)
      if (!schedule) this.schedules.set(p.id,schedule=status())
      if (schedule.finished) continue
      const {delay,repeat} = hazardTiming(p)
      if (schedule.startsAt === undefined) {
        if (bossWarning) continue
        const activationRadius = p.triggerRadius ?? (isHerd(p) ? 370 : 400)
        if (!living.some(player=>distance(player.position,origin) <= activationRadius)) continue
        schedule.startsAt = time + delay
      }
      const start = schedule.startsAt
      if (time < start) continue
      if (isHerd(p) || p.kind === 'meteor-shower') {
        const event = buildHazard(p,start,damageScale) as TimedEvent
        const cue = prehistoricCue(event,time)
        this.emit(p,schedule,cue,event.warningMs,time-start)
        this.run.update(event,targets,time,(target,damage,kind,at)=>{
          const player = playerAt(target)
          if (!player || !clearPath(at,player.position,0,this.collision) || !this.damage(player,damage,time)) return false
          if (kind === 'herd' && event.kind === 'herd') {
            this.recoil(player,event.from,event.to,time,110)
            this.effect(p.id+':impact','herd-impact',player.position,48,0)
            prehistoricHazardSound(p.kind,'hit',{group:`herd-hit:${p.id}`,cooldownMs:220})
          }
          return true
        })
        if (cue === 'ended') {
          this.run.forget(event)
          this.finish(schedule,repeat,start,time)
          continue
        }
        if (event.kind === 'herd') this.herdArt(p,event,cue,time)
        else this.meteorArt(event,cue,time)
      } else {
        const cfg = pulseSettings[p.kind], age = time - start
        const cue = age >= cfg.warningMs+cfg.activeMs ? 'ended' : age < cfg.warningMs ? 'warning' : 'active'
        this.emit(p,schedule,cue,cfg.warningMs,age)
        if (cue === 'ended') {
          this.finish(schedule,repeat,start,time)
          continue
        }
        const radius = p.radius ?? cfg.radius
        drawDisk(this.graphics,this.outline,p.position,radius,cfg.color,cue==='active')
        const clip = ({
          'mud-burst':'mud-burst', 'falling-rocks':'falling-rocks', 'magma-geyser':'magma-geyser',
          'lava-splash-edge':'lava-splash-edge','lava-cracks':'lava-cracks','amber-resin-pool':undefined,
        } as const)[p.kind]
        if (cue === 'active' && clip) this.effect(p.id+':active',clip,p.position,radius*2,age-cfg.warningMs)
        else if (cue === 'warning') this.effect(p.id+':warning',
          p.kind==='magma-geyser'||p.kind==='lava-cracks'?'magma-warning':'hazard-circle',p.position,radius*2,age,.42)
        if (cue !== 'active') continue
        for (const player of living) {
          if (schedule.hit.has(player) || distance(player.position,p.position)>radius || !clearPath(p.position,player.position,0,this.collision)) continue
          if (this.damage(player,cfg.damage*damageScale,time)) {
            schedule.hit.add(player)
            if (p.kind === 'mud-burst') this.recoil(player,p.position,player.position,time,68,true)
          }
        }
      }
    }

    for (const [player,e] of this.push) {
      if (!player.alive || time>=e.until) { this.push.delete(player); continue }
      const next = {x: player.position.x+e.x*.05,y:player.position.y+e.y*.05}
      if (canOccupy(next,PLAYER_RADIUS,this.collision) && clearPath(player.position,next,PLAYER_RADIUS,this.collision)) {
        player.body.setVelocity(player.body.velocity.x+e.x,player.body.velocity.y+e.y)
      } else this.push.delete(player)
    }
    for (let i=this.herdViewsUsed;i<this.herds.length;i++) this.herds[i]!.hide()
  }

  private finish(s:Schedule,repeat:number,start:number,time:number){
    if (!repeat) {s.finished=true;return}
    // An unusually delayed update cannot skip the following telegraph.
    s.startsAt = Math.max(start+repeat,time+200)
    s.previous = 'waiting'
    s.fallPlayed = false
    s.hit.clear()
  }

  private damage(player:Player,amount:number,time:number){
    if (!(player.hurt(amount,time,'environment')>0)) return false
    this.tookHit()
    return true
  }

  private recoil(player:Player,from:Point,to:Point,time:number,strength:number,radial=false) {
    if (!player.alive) return
    if (radial) to=player.position
    const length=distance(from,to)
    if (length>0) this.push.set(player,{until:time+185,x:(to.x-from.x)/length*strength,y:(to.y-from.y)/length*strength})
  }

  private emit(p:Profile,s:Schedule,cue:Progress,warningMs:number,age:number) {
    if (cue === 'warning' && p.kind === 'meteor-shower' && !s.fallPlayed && age >= warningMs-290) {
      s.fallPlayed = true
      prehistoricHazardSound(p.kind,'fall',{group:`prehistoria:${p.id}:fall`})
    }
    if (s.previous === cue) return
    if (cue === 'warning' || cue === 'active' || cue === 'impact') {
      prehistoricHazardSound(p.kind,cue==='warning'?'warning':'active',{group:`prehistoria:${p.id}:${cue}`})
    }
    s.previous = cue
  }

  private resin(p:PulsePlacement,players:readonly Player[],time:number,scale:number){
    const c=pulseSettings['amber-resin-pool'], radius=p.radius??c.radius
    drawDisk(this.graphics,this.outline,p.position,radius,c.color,false)
    this.effect(p.id,'amber-resin-pool',p.position,radius*2,time,.54)
    let schedule=this.schedules.get(p.id)
    if(!schedule) this.schedules.set(p.id,schedule=status())
    for(const player of players){
      if(!player.alive||distance(player.position,p.position)>radius||!clearPath(p.position,player.position,0,this.collision)){
        schedule.hit.delete(player)
        continue
      }
      player.body.setVelocity(player.body.velocity.x*.65,player.body.velocity.y*.65)
      if(schedule.hit.has(player))continue
      schedule.hit.add(player)
      prehistoricHazardSound(p.kind,'contact',{group:`amber:${player.number}`,cooldownMs:900})
      if(this.map.id.endsWith('-heroic'))this.damage(player,c.damage*scale,time)
    }
  }

  private effect(key:string,clip:string,at:Point,size:number,time:number,alpha=.72,verticalSize?:number){
    if(this.reduceMotion)return
    let view=this.views.get(key)
    if(!view){
      view=prehistoricLoop(this.scene,clip,at,size)
      if(view)this.views.set(key,view)
    }
    if(!view)return
    view.image.setPosition(at.x,at.y).setDepth(-.13).setAlpha(alpha).setVisible(true)
    if(verticalSize!==undefined)view.image.setDisplaySize(size,verticalSize)
    view.setTime(time)
  }

  private lavaArt(id:string,visible:readonly Rectangle[],time:number){
    for(const [index,r] of visible.entries()){
      this.graphics.fillStyle(lavaColor,.34).fillRect(r.x,r.y,r.width,r.height)
      threatContour(this.outline, 0xffa363, true, edges => edges.strokeRect(r.x,r.y,r.width,r.height))
      this.effect(`${id}:${index}`,'lava-river',{x:r.x+r.width/2,y:r.y+r.height/2},r.width,time,.7,r.height)
    }
  }

  private herdArt(p:Profile,event:Herd,cue:Progress,time:number){
    if(cue === 'warning'){
      const g=this.graphics; const {from,to,radius}=event
      g.lineStyle(radius*2,0x302019,.48).lineBetween(from.x,from.y,to.x,to.y)
      const dx=to.x-from.x,dy=to.y-from.y,len=Math.max(1,Math.hypot(dx,dy))
      const ox=-dy/len*radius,oy=dx/len*radius
      threatContour(this.outline,0xffdf83,false,edges=>{
        for(const sign of [-1,1])edges.lineBetween(from.x+sign*ox,from.y+sign*oy,to.x+sign*ox,to.y+sign*oy)
        for(let i=1;i<=9;i++){
          const a=point(from,to,i/10),b=point(from,to,(i+.27)/10)
          edges.lineBetween(a.x+ox*.42,a.y+oy*.42,b.x,b.y).lineBetween(a.x-ox*.42,a.y-oy*.42,b.x,b.y)
        }
      })
      this.effect(event.id+':track','herd-track',point(from,to,.5),radius*2,time-event.startsAt,.55)
      return
    }
    if(cue!=='active')return
    const {from,to,radius}=prehistoricHerdSegment(event,time)
    if(distance(from,to)>0)this.graphics.lineStyle(radius*2,0xf2bc68,.16).lineBetween(from.x,from.y,to.x,to.y)
    const count=Math.max(12,Math.min(18,isHerd(p)?p.count??15:15))
    const dx=event.to.x-event.from.x,dy=event.to.y-event.from.y,len=Math.max(1,Math.hypot(dx,dy))
    for(let i=0;i<count;i++){
      const d=(i%3-1)*Math.min(11,radius*.7)
      const at=point(from,to,(i+.5)/count)
      at.x-=dy/len*d; at.y+=dx/len*d
      if(!canOccupy(at,2,this.collision))continue
      const index=this.herdViewsUsed++
      const view=this.herds[index]??(this.herds[index]=new PrehistoricView(this.scene,'mini-gallimimus'))
      const elapsed=this.reduceMotion?0:time-event.startsAt-event.warningMs+i*41
      view.draw(at,'run',elapsed,dx<0?-1:1)
    }
    this.effect(event.id,'dust-trail',from,48,time-event.startsAt-event.warningMs,.5)
  }

  private meteorArt(event:Extract<PrehistoricHazard,{kind:'meteor'}>,cue:Progress,time:number){
    const {center,blastRadius,impactRadius,id,startsAt,warningMs,impactMs}=event
    const age=time-startsAt-warningMs
    if(cue==='warning'){
      drawDisk(this.graphics,this.outline,center,blastRadius,0xffa377,false)
      this.effect(id+':warning','meteor-warning',center,blastRadius*2,time-startsAt,.44)
      threatContour(this.outline,0xffe6a8,false, edges => edges.strokeCircle(center.x,center.y,impactRadius))
      if(age>=-290)this.effect(id+':fall','meteor-fall',{x:center.x-28*(-age/290),y:center.y-105*(-age/290)},blastRadius*1.35,age+290)
    }else if(cue==='impact'||cue==='blast'){
      drawDisk(this.graphics,this.outline,center,cue==='impact'?impactRadius:blastRadius,0xff9061,true)
      this.effect(id+':impact','meteor-impact',center,blastRadius*2,Math.max(0,age+(cue==='blast'?-impactMs:0)))
    }
  }

  destroy(){
    if(this.released)return
    this.released=true
    this.graphics.destroy()
    this.outline.destroy()
    for(const view of this.views.values())view.image.destroy()
    for(const view of this.herds)view.destroy()
    this.herds.length=0
    this.views.clear()
    this.schedules.clear()
    this.activeByZone.clear()
    this.push.clear()
  }
}
