import test from 'node:test'
import assert from 'node:assert/strict'
import {createJourney} from '../src/world/index.ts'
import {world} from '../data/layers/index.ts'
test('过渡中禁止重复提交，落点失效后保留原层',async()=>{
 const a={layer:'sky',dispose(){assert.fail()}}, b={layer:'surface',dispose(){released=true}}
 let released=false, safe=true
 const gate=Promise.withResolvers()
 const j=createJourney(a,{prepare:async()=>b},()=>safe,()=>assert.fail(),async()=>{await gate.promise;safe=false})
 const route=world.portals[0]
 const run=j.travel(route)
 assert.equal(await j.travel(route),false)
 gate.resolve()
 assert.equal(await run,false)
 assert.equal(j.active,a)
 assert.ok(released)
})
