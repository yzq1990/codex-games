import test from 'node:test'
import assert from 'node:assert/strict'
import {landmarks} from '../src/core/landmarks.ts'

test('三种树和三款亭阁有不同剪影，重复生成稳定',()=>{
  function model(kind){
    const boxes=[], solids=[]
    const kit=landmarks((...b)=>boxes.push(b),(...b)=>solids.push(b))
    if(typeof kind==='number') kit.pavilion(0,0,kind)
    else kit.tree(0,0,1,kind)
    assert.ok(solids.length && boxes.length)
    return JSON.stringify(boxes.map(b=>b.slice(0,6)))
  }
  for(const kinds of [['pine','plum','ginkgo'],[1,2,3]]){
    const shapes=kinds.map(model)
    assert.equal(new Set(shapes).size,3)
    assert.deepEqual(kinds.map(model),shapes)
  }
})
