// Shared timing and eligibility rules for the Candy runtime.
import type { Point } from '../maps/types.ts'
import type { ItemKind } from '../items.ts'
import type { ClassId } from '../characters.ts'

type Pattern = { id: string; shape: 'circle' | 'lane' | 'ring'; warningMs: number; activeMs: number; recoverMs: number; radius: number; reach: number; phase?: 2 }
export const CANDY_BOSSES = {
  'chocolate-golem-molten': {
    threshold: .45, patterns: [
      { id:'molten-punch',shape:'circle',warningMs:1400,activeMs:280,recoverMs:1600,radius:80,reach:390 },
      { id:'molten-wave',shape:'lane',warningMs:1550,activeMs:450,recoverMs:1750,radius:38,reach:430 },
    ],
  },
  'chocolate-golem-caramel': {
    threshold: .45, patterns: [
      { id:'caramel-break',shape:'ring',warningMs:1550,activeMs:350,recoverMs:1650,radius:100,reach:100 },
      { id:'crystal-impact',shape:'circle',warningMs:1450,activeMs:280,recoverMs:1750,radius:78,reach:435 },
    ],
  },
  'nightmare-king': {
    threshold: .45, patterns: [
      { id:'scepter-sweep',shape:'lane',warningMs:1550,activeMs:500,recoverMs:1650,radius:45,reach:435 },
      { id:'sugar-fracture',shape:'circle',warningMs:1550,activeMs:350,recoverMs:1700,radius:82,reach:435 },
      { id:'nightmare-bolts',shape:'lane',warningMs:1850,activeMs:700,recoverMs:1850,radius:58,reach:435,phase:2 },
    ],
  },
} as const satisfies Record<string,{threshold:number;patterns:readonly Pattern[]}>
export type CandyBossId = keyof typeof CANDY_BOSSES
export const CANDY_REMOTE = { id:'candy-retaliation',shape:'circle',warningMs:1550,activeMs:280,recoverMs:1850,radius:74,reach:600 } as const satisfies Pattern
export const CANDY_THREAT = {range:600,windowMs:2500,damageFactor:.75} as const
type Target = Point & { alive:boolean; visible:boolean; lastHitAt?:number }
type Stage = 'rest' | 'warning' | 'active' | 'recovery'
type Cue = {stage:Stage;phase:1|2;serial:number;pattern?:Pattern;target?:Point;remote:boolean}
const nearest = (origin:Point,targets:readonly Target[],range:number,predicate:(target:Target)=>boolean=()=>true) =>
  targets.filter(t=>t.alive&&t.visible&&predicate(t)&&Math.hypot(t.x-origin.x,t.y-origin.y)<=range)
    .reduce<Target|undefined>((best,t)=>!best||Math.hypot(t.x-origin.x,t.y-origin.y)<Math.hypot(best.x-origin.x,best.y-origin.y)?t:best,undefined)
export class CandyBossClock {
  private stage:Stage='rest'
  private phase:1|2=1
  private serial=0
  private index=0
  private until=0
  private pattern?:Pattern
  private target?:Point
  private remote=false
  private readonly kind:CandyBossId
  private readonly recoveryScale:number
  constructor(kind:CandyBossId, recoveryScale=1) { this.kind=kind;this.recoveryScale=recoveryScale }
  private reset() { this.stage='rest';this.until=0;this.pattern=undefined;this.target=undefined;this.remote=false }
  update(now:number,activated:boolean,lifeRatio:number,origin:Point,targets:readonly Target[]):Cue {
    if(!activated) { this.reset();return this.snapshot() }
    const def=CANDY_BOSSES[this.kind]
    if(lifeRatio<=def.threshold)this.phase=2
    if(now<this.until)return this.snapshot()
    if(this.stage==='warning'){
      this.stage='active';this.until=now+this.pattern!.activeMs
    }else if(this.stage==='active'){
      this.stage='recovery';this.until=now+this.pattern!.recoverMs
    }else{
      this.reset()
      const patterns:readonly Pattern[]=def.patterns
      const eligible=patterns.filter(p=>!p.phase||this.phase===2)
      // If the next move is melee-only, select the next real move in reach.
      // Retaliation is exclusively for a visible recent attacker outside all
      // normal moves; it must not consume the next normal rotation slot.
      let normal:Pattern|undefined, close:Target|undefined
      for(let offset=0;offset<eligible.length;offset++){
        const slot=(this.index+offset)%eligible.length
        const candidate=eligible[slot]!
        const target=nearest(origin,targets,candidate.reach)
        if(target){normal=candidate;close=target;this.index=slot+1;break}
      }
      const remote=close?undefined:nearest(origin,targets,CANDY_THREAT.range,t=>
        t.lastHitAt!==undefined&&t.lastHitAt<=now&&now-t.lastHitAt<=CANDY_THREAT.windowMs)
      const opponent=close??remote
      if(!opponent)return this.snapshot()
      this.remote=!close
      const selected=normal??CANDY_REMOTE
      this.pattern=this.recoveryScale===1?selected:{...selected,recoverMs:Math.round(selected.recoverMs*this.recoveryScale)}
      this.target=this.pattern.shape==='ring'?{...origin}:{x:opponent.x,y:opponent.y}
      this.stage='warning';this.serial++;this.until=now+this.pattern.warningMs
    }
    return this.snapshot()
  }
  private snapshot():Cue { return {stage:this.stage,phase:this.phase,serial:this.serial,pattern:this.pattern,target:this.target&&{...this.target},remote:this.remote} }
}

// Pure geometry check for the damage window. The adapter must supply actual
// line of sight at impact time and enforce one hit per actor per serial.
export function candyHit(cue:Cue,origin:Point,point:Point,visible:boolean):boolean {
  if(cue.stage!=='active'||!cue.pattern||!cue.target||!visible)return false
  const p=cue.pattern
  if(p.shape==='circle'||p.shape==='ring')return Math.hypot(point.x-cue.target.x,point.y-cue.target.y)<=p.radius
  const dx=cue.target.x-origin.x,dy=cue.target.y-origin.y,len=Math.hypot(dx,dy)
  if(len===0)return false
  const ux=dx/len,uy=dy/len
  const longitudinal=(point.x-origin.x)*ux+(point.y-origin.y)*uy
  return longitudinal>=0&&longitudinal<=p.reach&&Math.abs((point.x-origin.x)*uy-(point.y-origin.y)*ux)<=p.radius
}

export const CANDY_LEGENDARIES = [
  {id:'sugarblade',kind:'sword',role:'warrior',name:'Espada de azúcar quebrada',icon:'legend-sugarblade',effect:'fracture',factor:.25,cooldownMs:1800},
  {id:'royal-licorice-bow',kind:'bow',role:'archer',name:'Arco de regaliz real',icon:'legend-royal-licorice-bow',effect:'mark',factor:.35,cooldownMs:1800,hits:3,windowMs:2500},
  {id:'abyssal-cocoa-grimoire',kind:'spellbook',role:'mage',name:'Grimorio de cacao abisal',icon:'legend-abyssal-cocoa-grimoire',effect:'pulse',factor:.15,cooldownMs:2200,extraTargets:2,extraFactor:.15,radius:70},
  {id:'nightmare-scepter',kind:'scepter',role:'summoner',name:'Cetro de la pesadilla dulce',icon:'legend-nightmare-scepter',effect:'empower',factor:.25,cooldownMs:2000,windowMs:1800},
] as const satisfies readonly {id:string;kind:ItemKind;role:ClassId;name:string;icon:string;effect:string;factor:number;cooldownMs:number;hits?:number;windowMs?:number;extraTargets?:number;extraFactor?:number;radius?:number}[]
export const CANDY_SET = {id:'sugar-court',name:'Corte de azúcar',pieces:['helmet','armor','gloves','boots','belt'] as readonly ItemKind[],
  bonuses:[{pieces:2,life:8},{pieces:3,defense:.025},{pieces:5,moveMultiplier:1.04}] } as const
type LegendaryId=typeof CANDY_LEGENDARIES[number]['id']
type ProcState={readyAt:number;target?:string;count?:number;expires?:number}
type ProcEvent={time:number;target:string;kind:'basic'|'special'|'companion';firstEffectiveHit:boolean;visible:boolean;damage:number}
export function candyProc(id:LegendaryId,state:ProcState,event:ProcEvent){
  const item=CANDY_LEGENDARIES.find(v=>v.id===id)!
  const no={state,bonusFactor:0,extraTargets:0,extraFactor:0}
  if(!event.firstEffectiveHit||!event.visible||!Number.isFinite(event.damage)||event.damage<=0)return no
  if(item.id==='nightmare-scepter'){
    if(event.kind==='basic'&&event.time>=state.readyAt&&(state.expires??-1)<event.time)
      return {...no,state:{readyAt:state.readyAt,expires:event.time+item.windowMs}}
    if(event.kind==='companion'&&event.time>=state.readyAt&&state.expires!==undefined&&event.time<=state.expires)
      return {...no,state:{readyAt:event.time+item.cooldownMs},bonusFactor:item.factor}
    return no
  }
  if(event.time<state.readyAt)return no
  if(item.id==='royal-licorice-bow'){
    if(event.kind!=='basic')return no
    const count=state.target===event.target&&event.time<=(state.expires??-1)?(state.count??0)+1:1
    if(count<item.hits)return {...no,state:{readyAt:state.readyAt,target:event.target,count,expires:event.time+item.windowMs}}
  }else if(event.kind!==(item.id==='abyssal-cocoa-grimoire'?'special':'basic'))return no
  return {state:{readyAt:event.time+item.cooldownMs},bonusFactor:item.factor,
    extraTargets:item.id==='abyssal-cocoa-grimoire'?item.extraTargets:0,extraFactor:item.id==='abyssal-cocoa-grimoire'?item.extraFactor:0}
}

export const CANDY_STARS=[
  {id:'dulces-sin-quemaduras',name:'Sin una quemadura',phase:3,minPlayers:1},
  {id:'dulces-equipo',name:'Custodios de caramelo',phase:4,minPlayers:2},
  {id:'dulces-dominio',name:'Pesadilla vencida',phase:5,minPlayers:1},
] as const
type StarId=typeof CANDY_STARS[number]['id']
type Trial={mapId:string;won:boolean;stats:readonly {downs:number}[];chests:readonly string[];trapHits?:number;bossHits?:number;bossPatterns?:readonly string[]}
export function candyChallengePassed(id:StarId,result:Trial,requiredChests:readonly string[]):boolean {
  const star=CANDY_STARS.find(s=>s.id===id)!
  if(!result.won||result.mapId!=='dulces-fase-'+star.phase+'-heroic'||result.stats.length<star.minPlayers||result.stats.length>3)return false
  if(!result.stats.every(s=>Number.isSafeInteger(s.downs)&&s.downs===0))return false
  if(id==='dulces-sin-quemaduras')return result.trapHits===0
  if(id==='dulces-equipo')return requiredChests.length===2&&new Set(requiredChests).size===2&&requiredChests.every(c=>result.chests.includes(c))
  return result.bossHits===0&&CANDY_BOSSES['nightmare-king'].patterns.every(p=>result.bossPatterns?.includes(p.id))
}
