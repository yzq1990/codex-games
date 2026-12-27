import test from 'node:test'
import assert from 'node:assert/strict'
import {createHoist} from '../src/core/hoist.ts'
import {Matrix4} from 'three'
test('四链同步伸缩，悬点固定在105米',()=>{
 const lift=createHoist(),links=lift.root.getObjectByName('chains')
 for(const y of [100,75,50,25,0,50,100]){
  lift.setHeight(y)
  const m=new Matrix4(), corners=new Set()
  for(let i=links.count-4;i<links.count;i++){
   links.getMatrixAt(i,m)
   corners.add([m.elements[12],m.elements[14]].join())
   assert.ok(Math.abs(y+links.position.y+(m.elements[13]+links.geometry.boundingBox.max.y*m.elements[5])*links.scale.y-105)<.001)
  }
  assert.equal(corners.size,4)
 }
 lift.dispose()
})
