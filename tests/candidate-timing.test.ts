import test from 'node:test'
import assert from 'node:assert/strict'
import { compileFrameTimeline,candidateFrame,candidatePhaseFrame } from '../src/graphics/candidate-timing.ts'
const timeline=compileFrameTimeline([120,220,90,90,180,180])
test('candidate timing uses authored lengths, exact frame boundaries and looping',()=>{
  assert.equal(timeline.duration,880)
  assert.deepEqual([0,119,120,339,340,429,430,519,520,699,700,879,880].map(t=>candidateFrame(timeline,t,true)),[0,0,1,1,2,2,3,3,4,4,5,5,0])
  assert.equal(candidateFrame(timeline,1760,true),0)
})
test('one shot retains final defeat pose, invalid or negative elapsed starts safely',()=>{
  assert.equal(candidateFrame(timeline,880,false),5)
  assert.equal(candidateFrame(timeline,5000,false),5)
  for(const time of [-10,NaN,Infinity]) assert.equal(candidateFrame(timeline,time,false),0)
})
test('combat phase slices are separate and scale to authoritative timings',()=>{
  const warning=(t:number)=>candidatePhaseFrame(timeline,t,1550,0,2)
  const impact=(t:number)=>candidatePhaseFrame(timeline,t,450,2,4)
  const recovery=(t:number)=>candidatePhaseFrame(timeline,t,900,4,6)
  assert.equal(warning(0),0);assert.equal(warning(1549),1);assert.equal(warning(1550),1)
  assert.equal(impact(0),2);assert.equal(impact(224),2);assert.equal(impact(225),3);assert.equal(impact(450),3)
  assert.equal(recovery(0),4);assert.equal(recovery(450),5);assert.equal(recovery(10000),5)
  assert.equal(impact(-1),2)
})
test('malformed frame durations and phase slices fail closed',()=>{
  for(const durations of [[],[0],[NaN],[Infinity],[-1],[10001],Array(121).fill(100),Array(2)])assert.throws(()=>compileFrameTimeline(durations),RangeError)
  for(const [duration,start,end] of [[0,0,2],[NaN,0,2],[100,-1,2],[100,2,2],[100,0,7],[100,.5,2]])assert.throws(()=>candidatePhaseFrame(timeline,0,duration!,start!,end!),RangeError)
})
