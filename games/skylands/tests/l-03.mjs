import test from 'node:test'
import assert from 'node:assert/strict'
import {altitudeAt,duration} from '../src/systems/lift.ts'
test('双向升降海拔连续单调且停靠准确',()=>{
 let prev=100
 for(let i=0;i<=duration*60;i++){
  const h=altitudeAt(i/60,false)
  assert.ok(h<=prev && prev-h<.16)
  assert.ok(Math.abs(100-h-altitudeAt(i/60,true))<1e-6)
  prev=h
 }
 assert.equal(prev,0)
})
