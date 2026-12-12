import type { PlanetLegendary } from '../content/planet/rewards.ts'
type PlanetKind='basic'|'special'|'companion'
type State<T>={item:string;ready:number;armedUntil:number;hits:number;target?:T;last:number}
export class PlanetLegendaryCombat<P extends object,T extends object>{
  private readonly states=new WeakMap<P,State<T>>()
  private readonly cooldowns=new WeakMap<P,Map<string,number>>()
  unequip(player:P, next?:string){
    const state=this.states.get(player)
    if(state&&state.item!==next)this.states.delete(player)
  }
  impact(player:P,item:string,variant:PlanetLegendary,kind:PlanetKind,target:T,time:number){
    let state=this.states.get(player)
    let cooldown=this.cooldowns.get(player)
    if(!cooldown){cooldown=new Map();this.cooldowns.set(player,cooldown)}
    for(const [id,due] of cooldown)if(due<=time)cooldown.delete(id)
    if(!state||state.item!==item){state={item,ready:cooldown.get(item)??0,armedUntil:-1,hits:0,last:-Infinity};this.states.set(player,state)}
    const start=()=>{state.ready=time+variant.cooldown;cooldown.set(item,state.ready)}
    if(variant.id==='imperial-scepter'){
      if(kind==='basic'&&time>=state.ready){state.armedUntil=time+1800;start()}
      if(kind==='companion'&&time<=state.armedUntil){state.armedUntil=-1;return {bonus:.25,pulse:0,max:0}}
      return
    }
    if(variant.id==='quasar-bow'){
      if(kind!=='basic')return
      if(state.target!==target||time-state.last>2500)state.hits=0
      state.target=target;state.last=time
      if(++state.hits!==3)return
      state.hits=0
      if(time<state.ready)return
      start()
      return {bonus:.35,pulse:0,max:0}
    }
    const mage=variant.id==='singularity-grimoire'
    if(kind!==(mage?'special':'basic')||time<state.ready)return
    start()
    return {bonus:0,pulse:mage?.20:.25,max:mage?2:1}
  }
}
