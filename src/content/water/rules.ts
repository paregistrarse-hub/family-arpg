import type { WaterBiome } from '../maps/types.ts'
/** Pure domain functions for the second world. No Phaser, storage, clock or DOM dependency. */
import { WATER_DIFFICULTIES, WATER_HAZARDS, WATER_MAPS, WATER_PHASES } from './catalog.ts'
export type WaterDifficulty = keyof typeof WATER_DIFFICULTIES
export type WaterPhaseId = typeof WATER_PHASES[number]['id']
export const WATER_DIFFICULTY_IDS = Object.keys(WATER_DIFFICULTIES) as WaterDifficulty[]
export type Point = { x: number; y: number }
export type WaterRect = Point & { width: number; height: number }
export interface WaterHazard {
  id: string; kind: 'current'|'algae'|'geyser'|'whirlpool'|'jelly'; bounds: WaterRect;
  vector: Point; strength: number; periodMs: number; warningMs: number; activeMs: number;
  offsetMs: number; damage: number; damageCooldownMs: number
}
export function waterMapId(phase: WaterPhaseId, difficulty: WaterDifficulty): string {
  return difficulty === 'adventurer' ? phase : `${phase}-${difficulty}`
}
export function waterIdentity(id: string): { phase: WaterPhaseId; difficulty: WaterDifficulty }|undefined {
  for(const p of WATER_PHASES) for(const difficulty of WATER_DIFFICULTY_IDS)
    if(waterMapId(p.id,difficulty)===id) return {phase:p.id,difficulty}
}
export function waterUnlocked(id:string, victories:ReadonlySet<string>, forestComplete:boolean):boolean {
  const route=waterIdentity(id); if(!route||!forestComplete)return false
  const pi=WATER_PHASES.findIndex(p=>p.id===route.phase),di=WATER_DIFFICULTY_IDS.indexOf(route.difficulty)
  if(di>0 && !WATER_PHASES.every(p=>victories.has(waterMapId(p.id,WATER_DIFFICULTY_IDS[di-1]!))))return false
  return WATER_PHASES.slice(0,pi).every(p=>victories.has(waterMapId(p.id,route.difficulty)))
}
export function validWaterVictories(values:unknown, forestComplete:boolean):values is string[] {
  if(!Array.isArray(values)||values.length>20||new Set(values).size!==values.length)return false
  const victories = new Set(values)
  return Array.from(values).every(v=>typeof v==='string'&&waterUnlocked(v,victories,forestComplete))
}
export function waterNext(id:string):string|undefined {
  const r=waterIdentity(id);if(!r)return
  const n=WATER_PHASES[WATER_PHASES.findIndex(p=>p.id===r.phase)+1];return n&&waterMapId(n.id,r.difficulty)
}
export const WATER_VARIANTS=WATER_MAPS.flatMap(map=>WATER_DIFFICULTY_IDS.map(difficulty=>{
  const d=WATER_DIFFICULTIES[difficulty],phase=map.id as WaterPhaseId
  if(difficulty==='adventurer')return map
  return {...map,id:waterMapId(phase,difficulty),name:`${map.name} · ${d.name}`,victoryXp:Math.round(map.victoryXp*d.xp),zones:map.zones.map(z=>({...z,life:z.life*d.life,damage:z.damage*d.damage,xp:Math.round(z.xp*d.xp)})),chests:map.chests.map(c=>({...c,xp:Math.round(c.xp*d.xp)}))}
}))
export function waterLootLevel(id:string,zone:number,level:number):number|undefined {
  const r=waterIdentity(id);if(!r)return
  const p=WATER_PHASES.find(p=>p.id===r.phase)!;return Math.max(1,Math.min(level,p.lootMax,p.lootMin+zone))
}
export function waterRarityWeight(id:string,rarity:string,base:number):number {
  const r=waterIdentity(id);return r&&['rare','epic','legendary'].includes(rarity)?base*WATER_DIFFICULTIES[r.difficulty].rareWeight:base
}
export function waterMusic(id:string,boss:boolean):`water-${WaterBiome | 'boss'}`|undefined {
  const r=waterIdentity(id);if(!r)return
  return boss?'water-boss':`water-${WATER_PHASES.find(p=>p.id===r.phase)!.biome}`
}
export function waterHazards(id:string):readonly WaterHazard[] {
  const r=waterIdentity(id);return r?WATER_HAZARDS[r.phase] as readonly WaterHazard[]:[]
}
export type HazardState='idle'|'warning'|'active'
export function hazardState(h:WaterHazard,elapsed:number):HazardState {
  if(h.periodMs<=0)return 'active'
  const phase=((Math.max(0,elapsed)+h.offsetMs)%h.periodMs+h.periodMs)%h.periodMs
  // Warning follows the quiet period, active follows the warning, then wraps back to idle.
  const quiet=h.periodMs-h.warningMs-h.activeMs
  return phase<quiet?'idle':phase<quiet+h.warningMs?'warning':'active'
}
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x))
export function insideHazard(h:WaterHazard,at:Point):boolean {
  const dx=(at.x-h.bounds.x)/(h.bounds.width/2),dy=(at.y-h.bounds.y)/(h.bounds.height/2)
  return h.kind==='whirlpool'||h.kind==='jelly'?dx*dx+dy*dy<=1:Math.abs(dx)<=1&&Math.abs(dy)<=1
}
export interface WaterMotion { velocity:Point; damaging:readonly WaterHazard[]; inside:readonly string[] }
/** Input velocity is the *desired* movement, not the output of last frame. Previous velocity is local, ephemeral.
 * Apply returned velocity through normal collision/party-separation pipeline. Never teleport or modify persistent position here.
 * Caller passes active simulation delta in milliseconds; reset memory when pause, death or scene exit occurs. */
export function waterMotion(hazards:readonly WaterHazard[],at:Point,desired:Point,previous:Point,elapsed:number,delta:number,maxSpeed:number,protectedArea=false):WaterMotion {
  if(protectedArea)return {velocity:desired,damaging:[],inside:[]}
  const dt=clamp(delta,0,50)/1000
  let vx=desired.x,vy=desired.y,px=0,py=0;const damaging:WaterHazard[]=[],inside:string[]=[]
  for(const h of hazards){
    if(!insideHazard(h,at))continue;inside.push(h.id)
    if(hazardState(h,elapsed)!=='active')continue
    if(h.kind==='algae'){const a=1-Math.exp(-dt*5);vx=previous.x+(vx-previous.x)*a;vy=previous.y+(vy-previous.y)*a}
    if(h.kind==='current'||h.kind==='geyser'){px+=h.vector.x*h.strength;py+=h.vector.y*h.strength}
    if(h.kind==='whirlpool'){const dx=h.bounds.x-at.x,dy=h.bounds.y-at.y,d=Math.hypot(dx,dy);if(d>4){px+=dx/d*h.strength;py+=dy/d*h.strength}}
    if(h.damage>0)damaging.push(h)
  }
  const push=Math.hypot(px,py),cap=maxSpeed*.5;if(push>cap){px*=cap/push;py*=cap/push}
  vx+=px;vy+=py;const len=Math.hypot(vx,vy),limit=maxSpeed*1.35;if(len>limit){vx*=limit/len;vy*=limit/len}
  return {velocity:{x:vx,y:vy},damaging,inside}
}
/** Local per-player cooldown; use simulation time, never Date.now(). Must be cleared on retry or scene disposal. */
export function takeHazardDamage(last:Map<string,number>,playerId:string,h:WaterHazard,elapsed:number):number {
  if(h.damage<=0||hazardState(h,elapsed)!=='active')return 0
  const key=`${playerId}/${h.id}`,prev=last.get(key)
  if(prev!==undefined&&elapsed-prev<h.damageCooldownMs)return 0
  last.set(key,elapsed);return h.damage
}
export const WATER_STARS=[
 {id:'agua-sin-dano',name:'Danzarín de las mareas',description:'Supera la fosa del tiburón sin recibir daño.',phase:'agua-fase-4',minimum:1},
 {id:'agua-equipo',name:'Tripulación invencible',description:'Completa el puerto naufragado con 2–3 participantes, ambos cofres y ninguna caída.',phase:'agua-fase-3',minimum:2},
 {id:'agua-dominio',name:'Dominio abisal',description:'Derrota al Kraken en menos de 5 minutos de juego activo y sin caídas.',phase:'agua-fase-5',minimum:1}
] as const
export type WaterStar=typeof WATER_STARS[number]['id']
export function waterChallengeMap(id:WaterStar):string {return waterMapId(WATER_STARS.find(s=>s.id===id)!.phase,'heroic')}
export function waterChallengeUnlocked(victories:ReadonlySet<string>,id:WaterStar,count:number):boolean {
  return count>=WATER_STARS.find(s=>s.id===id)!.minimum&&count<=3&&WATER_PHASES.every(p=>victories.has(p.id))
}
export function waterChallengePassed(id:WaterStar,snapshot:{mapId:string;won:boolean;elapsed:number;chests:readonly string[];stats:readonly {received:number;downs:number}[]}):boolean {
  if(!snapshot.won||snapshot.mapId!==waterChallengeMap(id)||snapshot.stats.length<WATER_STARS.find(s=>s.id===id)!.minimum||snapshot.stats.length>3)return false
  if(id==='agua-sin-dano')return snapshot.stats.every(s=>s.received===0)
  if(id==='agua-equipo')return ['cofre-1','cofre-2'].every(c=>snapshot.chests.includes(c))&&snapshot.stats.every(s=>s.downs===0)
  return snapshot.elapsed<300000&&snapshot.stats.every(s=>s.downs===0)
}
// Pattern descriptors; actual execution uses the existing combat damage, telegraph and collision APIs.
export const WATER_BOSSES={
 'crab-captain':{threshold:.5,patterns:[{id:'claw-sweep',warningMs:950,activeMs:250,recoveryMs:850,radius:100},{id:'shell-charge',warningMs:1100,activeMs:420,recoveryMs:900,length:260,width:85}]},
 'shark':{threshold:.5,patterns:[{id:'tidal-charge',warningMs:1100,activeMs:500,recoveryMs:1050,length:380,width:90},{id:'trident-strike',warningMs:1000,activeMs:250,recoveryMs:850,radius:115}]},
 'kraken':{threshold:.45,patterns:[{id:'tentacle-slam',warningMs:1250,activeMs:280,recoveryMs:950,radius:125},{id:'abyss-beam',warningMs:1400,activeMs:350,recoveryMs:1150,length:420,width:95},{id:'abyss-whirlpool',warningMs:1600,activeMs:1800,recoveryMs:1300,radius:140}]}
} as const
export { WATER_ITEMS, WATER_MASTERY_HASTE } from './equipment.ts'

export type WaterBossId=keyof typeof WATER_BOSSES
export type WaterBossPattern=(typeof WATER_BOSSES)[WaterBossId]['patterns'][number]
export type BossStage='rest'|'warning'|'active'|'recovery'
export interface BossTell { stage:BossStage; pattern?:WaterBossPattern; phase:1|2; target?:Point; serial:number; changed:boolean }
/** Deterministic boss timing. Scene chooses a visible target at warning, stores it here, and applies
 * existing hit detection once for each attack serial (or bounded pulses for whirlpool). No timers. */
export class WaterBossClock {
 private stage:BossStage='rest'; private until=0;private index=0;private serial=0;private target?:Point;private pattern?:WaterBossPattern;private phase:1|2=1
 private readonly kind:WaterBossId;private readonly soloRecovery:number
 constructor(kind:WaterBossId,soloRecovery=1){this.kind=kind;this.soloRecovery=soloRecovery}
 update(now:number,lifeRatio:number,chooseTarget:()=>Point|undefined, distantTarget?:()=>Point|undefined,origin?:Point):BossTell {
  const def=WATER_BOSSES[this.kind];if(lifeRatio<=def.threshold)this.phase=2
  let changed=false
  if(now>=this.until){
   if(this.stage==='rest'||this.stage==='recovery'){
    const nearby=chooseTarget()
    const target=nearby??(this.kind==='kraken'?distantTarget?.():undefined);if(!target)return this.result(false)
    const list=def.patterns;const count=this.kind==='kraken'&&this.phase===1?2:list.length
    if(nearby){
      let slot=this.index%count
      // The captain's sweep is centered on its body. At range, charge first.
      if(this.kind==='crab-captain'&&origin&&list[slot]!.id==='claw-sweep'&&
        Math.hypot(target.x-origin.x,target.y-origin.y)>WATER_BOSSES['crab-captain'].patterns[0].radius)
        slot=(slot+1)%count
      this.pattern=list[slot]!;this.index=slot+1
    }else this.pattern=WATER_BOSSES.kraken.patterns[0]
    this.target={...target};this.stage='warning';this.serial++;this.until=now+this.pattern.warningMs;changed=true
   }else if(this.stage==='warning'){this.stage='active';this.until=now+this.pattern!.activeMs;changed=true}
   else if(this.stage==='active'){this.stage='recovery';this.until=now+this.pattern!.recoveryMs*this.soloRecovery;changed=true}
  }
  return this.result(changed)
 }
 private result(changed:boolean):BossTell{return {stage:this.stage,pattern:this.pattern,phase:this.phase,target:this.target&&{...this.target},serial:this.serial,changed}}
}
