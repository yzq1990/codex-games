import test from 'node:test'
import assert from 'node:assert/strict'
import {createSaveStore} from '../src/save/index.ts'

const data = {version:1,safeAnchor:{layer:'sky',id:'camp'},position:[-88,0,0],yaw:0,openedChests:[],visitedRegions:['windward']}
function mock(snapshot) {
  let raw = JSON.stringify(snapshot)
  return {getItem:()=>raw,setItem:(_,value)=>{raw=value}}
}

test('无事件旧档可读，新增任务事件顺序跨会话保持',()=>{
  const backend = mock(data)
  const store = createSaveStore(backend)
  assert.deepEqual(store.load(),{status:'ok',data})
  const next = {...data,events:['elder','jade2','jade1']}
  assert.equal(store.write(next),'saved')
  assert.deepEqual(createSaveStore(backend).load(),{status:'ok',data:next})
})

test('拒绝损坏的任务事件',()=>{
  for (const events of [null,'elder',{},['elder',1],[false]]) {
    const store = createSaveStore(mock({...data,events}))
    assert.equal(store.load().status,'invalid')
    assert.equal(store.write({...data,events}),'unavailable')
  }
})
