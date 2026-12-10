import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { WildverseAudio } from '../src/audio/wildverse-audio.ts'

test('QA05: tres disparos concurrentes, avisos intactos, fallback y reset', async t => {
  const started: {path:string; gain:number}[] = []
  const requested: string[] = []
  const param = () => ({ value:0, cancelScheduledValues(){}, setTargetAtTime(){}, setValueAtTime(){}, linearRampToValueAtTime(){} })
  const node = () => ({ connect(){}, disconnect(){} })
  class TestAudioContext {
    state='running'; currentTime=0; destination={}
    createGain(){ return {...node(),gain:param()} }
    createDynamicsCompressor(){return {...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()}}
    createBufferSource(){
      let out: ReturnType<TestAudioContext['createGain']> | undefined
      return {...node(),buffer:{path:'',duration:1},playbackRate:param(),onended:undefined as (()=>void)|undefined,
        connect(g:ReturnType<TestAudioContext['createGain']>){out=g}, start(){started.push({path:this.buffer.path,gain:out!.gain.value})}, stop(){this.onended?.()}}
    }
    async decodeAudioData(bytes:ArrayBuffer){return {path:new TextDecoder().decode(bytes),duration:1}}
    async resume(){this.state='running'}
    async close(){this.state='closed'}
  }
  const previous=Object.getOwnPropertyDescriptor(globalThis,'AudioContext')
  Object.defineProperty(globalThis,'AudioContext',{value:TestAudioContext,configurable:true})
  t.after(()=>{if(previous)Object.defineProperty(globalThis,'AudioContext',previous);else Reflect.deleteProperty(globalThis,'AudioContext')})
  t.mock.method(globalThis,'fetch',async (url:URL)=>{
    const path=new URL(url).pathname;requested.push(path)
    if(path.endsWith('/qa05/sfx/spirit-2.ogg')) return new Response('',{status:404})
    return new Response(path)
  })
  const audio=new WildverseAudio(new URL('https://wildverse.invalid/audio/wildverse/')); t.after(()=>audio.dispose())
  assert.equal(await audio.unlock(),true)
  await audio.play('arrow-1',{group:'player1',gain:.48})
  await audio.play('magic-1',{group:'player2',gain:.48})
  await audio.play('spirit-2',{group:'player3',gain:.48})
  await audio.play('boss-warning',{gain:.55,priority:4})
  assert.equal(started.length,4)
  assert(started[0]!.path.endsWith('/qa05/sfx/arrow-1.ogg'))
  assert.equal(started[0]!.gain,.48)
  assert(Math.abs(started[1]!.gain-.48/Math.sqrt(2))<1e-8)
  assert(Math.abs(started[2]!.gain-.48/Math.sqrt(3))<1e-8)
  assert(started[2]!.path.endsWith('/sfx/spirit-2.ogg')&&!started[2]!.path.includes('/qa05/'))
  assert(requested.some(p=>p.endsWith('/qa05/sfx/spirit-2.ogg')))
  assert.equal(started[3]!.gain,.55)
  assert(!started[3]!.path.includes('/qa05/'))
  audio.resetScene(); assert.equal(audio.activeVoices,0)
  await audio.play('arrow-1',{group:'player1',gain:.48}); assert.equal(started.at(-1)!.gain,.48)
})
