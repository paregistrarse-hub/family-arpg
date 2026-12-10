import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { combatStatus } from '../src/ui/qa04-status.ts'
test('QA04: ready status uses authoritative readiness',()=>assert.deepEqual(combatStatus(100,50,40,true,0),{state:'ready',label:'Especial listo'}))
test('QA04: insufficient mana has explicit cost',()=>assert.deepEqual(combatStatus(100,39,40,false,0),{state:'mana',label:'Falta maná (40)'}))
test('QA04: cooldown at exact mana cost',()=>assert.equal(combatStatus(100,40,40,false,0).state,'cooldown'))
test('QA04: down takes precedence over stale ready',()=>assert.equal(combatStatus(0,100,40,true,0).state,'down'))
test('QA04: revival takes precedence over down',()=>assert.deepEqual(combatStatus(0,100,40,true,.516),{state:'reviving',label:'Revivir 51%'}))
test('QA04: revival display capped at 100%',()=>assert.equal(combatStatus(0,0,40,false,1.1).label,'Revivir 100%'))
