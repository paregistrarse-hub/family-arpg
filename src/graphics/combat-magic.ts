import type Phaser from 'phaser'
import type { Skill } from '../content/combat.ts'
import type { Point } from '../content/maps/types.ts'

type G = Phaser.GameObjects.Graphics
export type MagicTheme = 'steel'|'ice'|'roots'|'ember'|'spirit'|'storm'|'arrows'|'earth'|'water'|'sugar'|'solar'|'plasma'|'arcane'
const TAU = Math.PI * 2
const LIGHT = 0xfff8e6
const palettes: Record<MagicTheme, readonly [number,number,number]> = {
  steel:[0x455b85,0xbfeaf5,0xfffcf4], ice:[0x3965b4,0x71ddff,0xe6fcff],
  roots:[0x493326,0xa0e46a,0xe2ffd0], ember:[0x8c392b,0xff9460,0xffdf8f],
  spirit:[0x315287,0x8eeade,0xe0fff8], storm:[0x6450c0,0xa7aaff,0xf6f0ff],
  arrows:[0x39695d,0x9be5be,0xfff0b5], earth:[0x593a34,0xd39865,0xffdfac],
  water:[0x16416a,0x6ad4ef,0xe2fbff], sugar:[0x812858,0xff76c1,0xffedfc],
  solar:[0x79403c,0xff9366,0xffed9b], plasma:[0x514589,0xc17ff9,0xdee8ff],
  arcane:[0x483eaa,0xb29bff,0xedebff],
}
export function reducedMagicMotion() {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
}
function p(angle:number,radius:number,x=0,y=0):Point {
  return {x:x+Math.cos(angle)*radius,y:y+Math.sin(angle)*radius}
}
function shape(g:G,color:number,alpha:number,points:Point[]) { g.fillStyle(color,alpha).fillPoints(points,true) }
function spark(g:G,at:Point,size:number,angle:number,color:number,alpha=.88) {
  const x = Math.cos(angle), y = Math.sin(angle), s = size * .29
  shape(g,color,alpha,[{x:at.x+x*size,y:at.y+y*size},{x:at.x-y*s,y:at.y+x*s},
    {x:at.x-x*size,y:at.y-y*size},{x:at.x+y*s,y:at.y-x*s}])
}
function trace(g:G,points:Point[],width:number,c:number,alpha:number) {
  g.lineStyle(width,c,alpha).strokePoints(points,false)
}
function fade(scene:Phaser.Scene,g:G,ms:number) {
  scene.tweens.add({targets:g,alpha:0,duration:reducedMagicMotion()?Math.min(ms,180):ms,
    ease:'Quad.easeOut',onComplete:()=>g.destroy()})
}
function ribbon(g:G,r:number,angle:number,span:number,thickness:number,[base,glow,core]:readonly number[]) {
  const sweep=Array.from({length:13},(_,i)=>angle-span+2*span*i/12)
  const inner=(amp:number)=>sweep.map((a,i)=>p(a,r-amp*Math.sin(i*Math.PI/12)))
  const outer=sweep.map(a=>p(a,r))
  shape(g,base!,.48,[...outer,...inner(thickness*1.52).reverse()])
  shape(g,glow!,.84,[...outer,...inner(thickness).reverse()])
  shape(g,core!,.95,[...outer,...inner(thickness*.29).reverse()])
}

export function signatureSweep(scene:Phaser.Scene,skill:Skill,at:Point,heading:number,halfAngle:number) {
  const g=scene.add.graphics().setPosition(at.x,at.y).setDepth(4.78).setName('combat-magic:'+skill.id)
  const r=skill.range, still=reducedMagicMotion()
  if(skill.id==='ice-nova'){
    magicBloom(g,{x:0,y:0},r,'ice',.9)
  }else if(skill.id==='piercing-thrust'){
    const [base,glow,core]=palettes.steel
    const a=heading, tip=p(a,r*.98), behind=p(a,r*.19), side=Math.min(halfAngle*.65,.16)
    shape(g,base,.65,[behind,p(a-side,r*.70),tip,p(a+side,r*.70)])
    shape(g,glow,.87,[p(a,r*.28),p(a-side*.58,r*.75),tip,p(a+side*.58,r*.75)])
    trace(g,[p(a,r*.54),tip],2,core,.9)
    for(const sign of [-1,1])spark(g,p(a+sign*side*.70,r*.68),5,a,core,.88)
  }else if(skill.id==='spectral-claw'){
    const palette=palettes.spirit
    for(let i=0;i<3;i++)ribbon(g,r*(.79+i*.09),heading+(i-1)*halfAngle*.20,halfAngle*.76,9,palette)
    if(!still)for(let i=0;i<3;i++)spark(g,p(heading+halfAngle*(i-1)*.52,r*.85),3,heading,palette[2])
  }else if(skill.shape==='arc'){
    const palette=skill.id==='crushing-blow'?palettes.earth:palettes.steel
    ribbon(g,r*.98,heading,halfAngle,skill.id==='double-strike'?12:17,palette)
    ribbon(g,r*.74,heading-halfAngle*.04,halfAngle*.85,5,palette)
    if(!still)for(let i=0;i<5;i++){
      const angle=heading-halfAngle+(i+.5)*halfAngle*2/5
      spark(g,p(angle,r*(.84-(i%2)*.24)),3+i%3,angle+.6,palette[2],.70)
    }
  }else{
    const palette=palettes.steel
    for(let i=0;i<4;i++){
      ribbon(g,r*.98,i*TAU/4+.34,.69,15,palette)
      ribbon(g,r*.71,i*TAU/4+.62,.54,8,palette)
    }
    if(!still)for(let i=0;i<7;i++)spark(g,p(i*TAU/7,r*(.53+(i%3)*.10)),4,i*TAU/7+.9,palette[2],.73)
  }
  fade(scene,g,225)
}

export function chainArc(g:G,from:Point,to:Point,color:number,phase=0) {
  const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy)
  if(len<.1)return
  const n={x:-dy/len,y:dx/len}
  const bends=Math.max(2,Math.min(8,Math.floor(len/24)))
  const points=[from]
  for(let i=1;i<bends;i++){
    const t=i/bends,mm=Math.min(10,len*.09)*Math.sin(t*Math.PI)*(i%2?1:-1)*(.64+((i+phase)%3)*.18)
    points.push({x:from.x+dx*t+n.x*mm,y:from.y+dy*t+n.y*mm})
  }
  points.push(to)
  trace(g,points,10,color,.16);trace(g,points,5,color,.54);trace(g,points,1.8,LIGHT,.94)
  for(let i=2;i<points.length-1;i+=2){
    const fromBranch=points[i]!,sign=i%4?1:-1
    const end={x:fromBranch.x+n.x*12*sign+dx/len*7,y:fromBranch.y+n.y*12*sign+dy/len*7}
    trace(g,[fromBranch,end],1.2,color,.72)
  }
  spark(g,to,5,Math.atan2(dy,dx),LIGHT)
}

const impactTheme:Record<string,MagicTheme>={
  'devastating-leap':'earth','root-trap':'roots','arrow-rain':'arrows','arrow-storm':'arrows',
  'explosive-arrows':'ember','elemental-blast':'arcane','magic-bolt':'arcane','ice-nova':'ice',
  'arcane-orb':'arcane','meteor-shower':'ember',
}
export function magicBloom(g:G,at:Point,r:number,theme:MagicTheme,gain:number=1,axisY=1) {
  if(!(r>2))return
  const [base,glow,core]=palettes[theme], n=reducedMagicMotion()?5:8
  const pos=(a:number,l:number)=>({x:at.x+Math.cos(a)*l,y:at.y+Math.sin(a)*l*axisY})
  g.fillStyle(base,.22*gain).fillEllipse(at.x,at.y,r*1.28,r*1.28*axisY)
  for(let i=0;i<n;i++){
    const a=i*TAU/n+((i%3)*.15), d=r*(.71+(i%3)*.055)
    const tip=pos(a,d), root=pos(a+.15,r*.15)
    if(theme==='roots'){
      const bend=pos(a+.26,r*.48), end=pos(a+.13,d*.92)
      const vine=[root,pos(a-.13,r*.35),bend,pos(a+.11,r*.63),tip]
      trace(g,vine,6,base,.8*gain)
      trace(g,vine,2.4,glow,.88*gain)
      shape(g,core,.64*gain,[bend,pos(a+.45,r*.60),pos(a+.14,r*.63)])
      shape(g,glow,.72*gain,[end,pos(a+.29,d*.91),pos(a+.28,d*.81)])
    }else if(theme==='arrows'){
      const u={x:tip.x-r*.14,y:tip.y-r*.22*axisY}
      trace(g,[u,tip],5,base,.64*gain)
      trace(g,[u,tip],2.2,core,.95*gain)
      shape(g,glow,.86*gain,[tip,{x:tip.x-1,y:tip.y-r*.093*axisY},{x:tip.x-r*.085,y:tip.y-r*.032*axisY}])
      shape(g,glow,.85*gain,[u,{x:u.x-4,y:u.y+8},{x:u.x+5,y:u.y+5}])
      spark(g,tip,3,a,core,.85*gain)
    }else if(theme==='arcane'||theme==='plasma'||theme==='spirit'){
      const whisker=Array.from({length:6},(_,j)=>{
        const t=j/5
        return pos(a+.91*(1-t)*(1-t),r*.19+(d-r*.19)*t)
      })
      trace(g,whisker,9,base,.17*gain)
      trace(g,whisker,4,glow,.66*gain)
      trace(g,whisker,1.3,core,.85*gain)
      spark(g,tip,Math.min(5,r*.09),a+.66,core,.95*gain)
    }else if(theme==='water'){
      trace(g,[pos(a-.42,r*.65),pos(a-.17,r*.79),tip,pos(a+.18,d*.94)],3,glow,.78*gain)
      spark(g,pos(a-.12,r*.52),3,a,core,.62*gain)
    }else{
      const spread=theme==='ice'?.16:theme==='earth'?.29:.26
      if(theme==='earth'){
        const left=pos(a-spread,d*.61),head=pos(a+.08,d*.97),right=pos(a+spread,d*.77)
        shape(g,base,.82*gain,[root,left,head,right,pos(a+.22,d*.46)])
        shape(g,glow,.78*gain,[pos(a,d*.49),left,head,right])
        trace(g,[left,head],1.3,core,.63*gain)
      }else{
        shape(g,theme==='ice'?0x5287c2:base,.78*gain,[root,pos(a-spread,d*.61),tip,pos(a+spread,d*.59)])
        shape(g,glow,.80*gain,[root,pos(a-spread*.68,d*.64),tip,pos(a+spread*.47,d*.64)])
        trace(g,[pos(a,d*.62),tip],1.3,core,.77*gain)
      }
    }
    spark(g,pos(a+.23,d*.92),Math.min(5,r*.08),a,core,.63*gain)
  }
}

export function signatureImpact(scene:Phaser.Scene,skill:Skill,at:Point) {
  const g=scene.add.graphics().setPosition(at.x,at.y).setDepth(4.72).setName('combat-magic:'+skill.id+':impact')
  const theme=impactTheme[skill.id]??'arcane', radius=skill.radius!
  magicBloom(g,{x:0,y:0},radius,theme)
  fade(scene,g,skill.id==='meteor-shower'?300:250)
  if (reducedMagicMotion() || skill.kind==='basic') return
  const glints=scene.add.graphics().setPosition(at.x,at.y).setDepth(4.73).setName('combat-magic:'+skill.id+':glints')
  let last=-1
  scene.tweens.addCounter({from:0,to:10,duration:265,onUpdate:tween=>{
    const step=Math.floor(tween.getValue()!)
    if(last===step)return
    last=step
    glints.clear()
    const progress=step/10
    for(let i=0;i<7;i++){
      const angle=i*TAU/7+.42, d=radius*(.37+(i%3)*.10+.24*progress)
      spark(glints,p(angle,d,0,-radius*.065*Math.sin(progress*Math.PI)),3.6*(1-progress)+1,
        angle+.7,i%2?palettes[theme][2]:palettes[theme][1],.82*(1-progress))
    }
  },onComplete:()=>glints.destroy()})
}

export function summonSeal(scene:Phaser.Scene,skill:Skill,at:Point) {
  const g=scene.add.graphics().setDepth(3.1).setName('combat-magic:'+skill.id+':summon')
  const theme=skill.id==='ancestral-golem'?'earth':skill.id==='summon-wolves'?'ice':'spirit'
  const [base,glow,core]=palettes[theme]
  magicBloom(g,at,skill.id==='ancestral-golem'?42:32,theme,.56,.63)
  for(let i=0;i<6;i++) {
    const a=i*TAU/6, x=at.x+Math.cos(a)*24,y=at.y+Math.sin(a)*15
    trace(g,[{x:x-5,y:y+2},{x,y:y-3},{x:x+5,y:y+2}],4,base,.72)
    trace(g,[{x:x-4,y:y+1},{x,y:y-3},{x:x+4,y:y+1}],1.5,core,.9)
  }
  g.lineStyle(2,glow,.78).strokeEllipse(at.x,at.y,53,33)
  fade(scene,g,325)
}

const flightThemes:Record<string,MagicTheme>={
  'shockwave':'earth','ice-ray':'ice','ghost-orb':'spirit','explosive-arrows':'ember','piercing-arrow':'arrows',
}
export function signatureFlight(scene:Phaser.Scene,skill:Skill,at:Point,heading:number) {
  const theme=flightThemes[skill.id]
  if(!theme)return
  const [base,glow,core]=palettes[theme]
  const g=scene.add.graphics().setPosition(at.x,at.y).setRotation(heading).setDepth(4.98).setName('combat-magic:'+skill.id+':flight')
  if(skill.id==='shockwave'){
    for(const y of [-12,0,12]){
      shape(g,base,.69,[{x:-26,y:y*1.37},{x:-5,y:y-7},{x:12,y},{x:-7,y:y+5}])
      shape(g,glow,.86,[{x:-18,y:y*1.26},{x:-6,y:y-4},{x:12,y},{x:-4,y:y+3}])
      trace(g,[{x:-5,y:y-2},{x:12,y}],1.8,core,.94)
    }
  }else if(skill.id==='ghost-orb'){
    g.fillStyle(base,.40).fillEllipse(-6,0,29,25).fillStyle(glow,.76).fillEllipse(-4,0,21,17)
    shape(g,glow,.70,[{x:-1,y:-8},{x:-23,y:-4},{x:-14,y:4},{x:-24,y:9},{x:0,y:7}])
    g.fillStyle(core,.94).fillEllipse(3,0,10,7)
    spark(g,{x:-13,y:-7},3,0,core,.70)
  }else{
    const wide=skill.id==='ice-ray'?6:4, length=skill.id==='piercing-arrow'?45:34
    shape(g,base,.62,[{x:-length,y:0},{x:-10,y:-wide*1.7},{x:9,y:0},{x:-10,y:wide*1.7}])
    shape(g,glow,.92,[{x:-length*.9,y:0},{x:-7,y:-wide},{x:9,y:0},{x:-7,y:wide}])
    trace(g,[{x:-length*.54,y:0},{x:9,y:0}],1.6,core,.96)
    for(const sign of [-1,1])spark(g,{x:-16,y:sign*(wide+2)},4,0,core,.82)
  }
  return { move(position:Point,_time:number){g.setPosition(position.x,position.y)}, destroy(){g.destroy()} }
}

export function hostileLane(g:G,from:Point,to:Point,width:number,theme:MagicTheme) {
  const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy)
  if(len<2||width<1)return
  const [base,glow,core]=palettes[theme], w=Math.min(width*.80,32)
  const spot=(t:number,d:number)=>({x:from.x+dx*t-dy/len*d,y:from.y+dy*t+dx/len*d})
  shape(g,base,.23,[spot(0,-w),spot(1,-w),spot(1,w),spot(0,w)])
  const pieces=Math.max(3,Math.min(9,Math.floor(len/48)))
  for(let i=0;i<pieces;i++){
    const t=i/pieces,h=(i+.82)/pieces,sign=i%2?1:-1
    shape(g,glow,.61,[spot(t,-w*.17*sign),spot((t+h)*.5,w*.8*sign),spot(h,0),
      spot((t+h)*.5,-w*.45*sign)])
    trace(g,[spot(t,0),spot((t+h)*.5,w*.51*sign),spot(h,0)],1.8,core,.88)
  }
}

export function hostileFan(g:G,origin:Point,radius:number,heading:number,sweep:number,theme:MagicTheme) {
  const palette=palettes[theme], n=reducedMagicMotion()?4:7
  for(let i=0;i<n;i++){
    const a=heading+sweep*(2*(i+.5)/n-1), d=radius*(.68+(i%3)*.10)
    const start=p(a,radius*.14,origin.x,origin.y), tip=p(a,d,origin.x,origin.y)
    shape(g,palette[0],.30,[start,p(a-.08,d*.55,origin.x,origin.y),tip,p(a+.08,d*.62,origin.x,origin.y)])
    shape(g,palette[1],.59,[start,p(a-.037,d*.61,origin.x,origin.y),tip,p(a+.044,d*.68,origin.x,origin.y)])
    spark(g,tip,Math.min(5,radius*.04),a,palette[2],.80)
  }
}

// These are the last moments of the real wind-up, not a second attack timer.
export function rainApproach(scene:Phaser.Scene,skill:Skill,at:Point,remaining:number,previous?:G):G|undefined {
  const approach = 175
  if(reducedMagicMotion() || remaining>approach || remaining<=0){previous?.destroy();return}
  const g=previous??scene.add.graphics().setDepth(4.72).setName('combat-magic:'+skill.id+':fall')
  const progress=1-remaining/approach, radius=skill.radius!
  g.clear()
  for(let i=0;i<6;i++){
    const point=p(i*TAU/6+.25,radius*(.42+.24*(i%2)),at.x,at.y)
    const offset=(1-progress)*(81-i%3*8)
    const tip={x:point.x-offset*.36,y:point.y-offset}
    const tail={x:tip.x-6,y:tip.y-17}
    trace(g,[{x:tail.x-4,y:tail.y-10},tip],3,0x9be5be,.42)
    trace(g,[tail,tip],1.6,LIGHT,.88)
    spark(g,tip,3,1.22,LIGHT,.9)
  }
  return g
}
