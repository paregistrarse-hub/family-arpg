import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lavaVisibleAreas, PrehistoricHazardRun, prehistoricCue, prehistoricHerdSegment, type Herd, type Lava, type Meteor,
  type PrehistoricImpact, type PrehistoricTarget } from '../src/domain/prehistoric-hazards.ts'

const party = (x: number, y=0, id='a', zone='valle', alive=true): PrehistoricTarget => ({id,position:{x,y},zone,alive})
const herd: Herd = { id:'crossing', zone:'valle', kind:'herd', startsAt:100, warningMs:100,
  from:{x:0,y:0}, to:{x:100,y:100}, durationMs:100, lengthFraction:.2, radius:5, damage:10 }
const meteor: Meteor = { id:'meteor', zone:'valle', kind:'meteor', startsAt:100, warningMs:100,
  center:{x:5,y:5}, impactMs:50, blastMs:90, impactRadius:8, blastRadius:20, impactDamage:14, blastDamage:6 }
const lava: Lava = { id:'river', zone:'valle', kind:'lava', area:{x:0,y:0,width:40,height:20},
  safe:[{x:12,y:0,width:8,height:20}], intervalMs:300, damage:6 }

test('herd warns first, crosses diagonally and only credits attended, completed events', () => {
  const run = new PrehistoricHazardRun(), hits:string[] = []
  const contact = (p: PrehistoricTarget) => { hits.push(p.id); return true }
  assert.equal(prehistoricCue(herd,99),'waiting')
  assert.equal(prehistoricCue(herd,199),'warning')
  assert.deepEqual(prehistoricHerdSegment(herd,250),{from:{x:30,y:30},to:{x:50,y:50},radius:5})
  run.update(herd,[party(0)],199,contact)
  run.update(herd,[party(50,50),party(50,56,'b'),party(50,-10,'c'),party(50,50,'d','otro')],250,contact)
  run.update(herd,[party(50,50),party(55,55,'b')],255,contact)
  assert.deepEqual(hits,['a','b'])
  run.update(herd,[party(0)],300,contact)
  run.update(herd,[party(0)],309,contact)
  run.forget(herd)
  const skipped = { ...herd, startsAt: 500 }
  run.update(skipped,[party(0,0,'a','otro')],610,contact)
  run.update(skipped,[party(0)],700,contact)
  assert.deepEqual(run.statistics,{herdEventsCompleted:1,herdHits:2})
})

test('meteor impact and wider blast are separate, bounded windows for living heroes', () => {
  const run = new PrehistoricHazardRun(), hits:string[] = []
  const roster = [party(5,5),party(20,5,'b'),party(5,5,'c','valle',false),party(40,0,'d')]
  const contact = (p: PrehistoricTarget, d: number, t: PrehistoricImpact) => { hits.push(p.id+':'+t+':'+d); return true }
  for(const time of [100,199,200,215,249,250,251,339,340]) run.update(meteor,roster,time,contact)
  assert.deepEqual(hits,['a:meteor-impact:14','a:meteor-blast:6','b:meteor-blast:6'])
  run.forget(meteor)
})

test('lava spares bridges, ticks independently per hero and does not backfill missed ticks', () => {
  const run = new PrehistoricHazardRun(), hits:string[] = []
  const contact = (p: PrehistoricTarget) => { hits.push(p.id); return true }
  run.update(lava,[party(2,2),party(12,2,'bridge'),party(41,2,'outside')],0,contact)
  run.update(lava,[party(12,2),party(20,2,'b')],100,contact)
  run.update(lava,[party(2,2),party(20,2,'b')],299,contact)
  run.update(lava,[party(2,2),party(20,2,'b')],300,contact)
  run.update(lava,[party(2,2),party(20,2,'b')],900,contact)
  assert.deepEqual(hits,['a','b','a','a','b'])
})

test('a contact denied by immunity or geometry is not a mastery hit', () => {
  const run = new PrehistoricHazardRun()
  run.update(herd,[party(50,50)],250,()=>false)
  run.update(herd,[party(50,50)],251,()=>true)
  run.update(herd,[party(100,100,'a','valle',false)],300,()=>true)
  assert.deepEqual(run.statistics,{herdEventsCompleted:0,herdHits:1})
})

test('L06 meteor can only damage a hero once across both impact windows; escape avoids both', () => {
  const run = new PrehistoricHazardRun()
  const constrained = { ...meteor, oncePerHero: true }
  const roster = [party(5,5),party(20,5,'b'),party(40,0,'safe')]
  const hits:string[] = []
  const take = (p: PrehistoricTarget, _damage:number, kind:PrehistoricImpact) => { hits.push(p.id+':'+kind); return true }
  for(const time of [199,200,215,249,250,251,339,340]) run.update(constrained,roster,time,take)
  assert.deepEqual(hits,['a:meteor-impact','b:meteor-blast'])
  run.forget(constrained)
  assert.deepEqual(run.statistics,{herdEventsCompleted:0,herdHits:0})
})

test('verified herd event IDs and hits are reported independently per hero', () => {
  const run = new PrehistoricHazardRun()
  for (const t of [199,200,250,255,300,305]) run.update(herd,[party(50,50,'hit'),party(-90,-90,'safe')],t,()=>true)
  run.forget(herd)
  assert.deepEqual(run.completedHerdIds,['crossing'])
  assert.deepEqual(run.herdHitsPerHero,{hit:1})
})

test('lava drawing cuts the same safe bridge rectangles out of the logical mask', () => {
  assert.deepEqual(lavaVisibleAreas(lava.area,lava.safe),[
    {x:0,y:0,width:12,height:20},{x:20,y:0,width:20,height:20},
  ])
  const clipped = lavaVisibleAreas(lava.area,[{x:-5,y:5,width:20,height:10},{x:10,y:2,width:35,height:10}])
  for (let x=0;x<40;x++) for (let y=0;y<20;y++) {
    const expected = !(x<15&&y>=5&&y<15) && !(x>=10&&y>=2&&y<12)
    const actual = clipped.filter(r=>x>=r.x&&x<r.x+r.width&&y>=r.y&&y<r.y+r.height).length
    assert.equal(actual,Number(expected))
  }
})

test('recurring attended herd events count once per serial without storing every serial', () => {
  const run = new PrehistoricHazardRun()
  for (let i=0;i<100;i++) {
    const event = {...herd,startsAt:herd.startsAt+i*1000}
    const players = [party(-90,-90)]
    run.update(event,players,event.startsAt+150,()=>false)
    run.update(event,players,event.startsAt+201,()=>false)
    run.update(event,players,event.startsAt+230,()=>false)
    run.forget(event)
  }
  assert.deepEqual(run.completedHerdIds,['crossing'])
  assert.deepEqual(run.statistics,{herdEventsCompleted:100,herdHits:0})
})
