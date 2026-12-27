import test from 'node:test'
import assert from 'node:assert/strict'
import {zones,safe,floorAt} from '../src/world.ts'
test('所有通道落点可站立且能返回',()=>{
 for(const [id,zone] of Object.entries(zones)){
  for(const gate of zone.gates){
   assert(safe(id,0,gate.z))
   assert(safe(gate.to,0,gate.arrival))
   assert(zones[gate.to].gates.some(g=>g.to===id))
  }
  assert(safe(id,0,0))
  assert(!floorAt(id,1000,1000))
 }
})
test('两桥连通，房屋与树干不可站立',()=>{
 for(let x=-21;x<=21;x+=.25) assert(safe('sky',x,-2))
 assert(!safe('sky',5,-4))
 assert(!safe('sky',-5,-3))
 assert(!safe('sky',13,4))
})
