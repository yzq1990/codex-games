import test from 'node:test'
import assert from 'node:assert/strict'
import { createSaveStore } from '../src/save/index.ts'

function fixture() {
  const map = new Map()
  const storage = {
    getItem:k=>map.get(k) ?? null,
    setItem:(k,v)=>map.set(k,String(v)),
    removeItem:k=>map.delete(k)
  }
  return {map,storage,store:createSaveStore(storage)}
}
const data = {version:1,safeAnchor:{layer:'sky',id:'home'},position:[0,1,-4],yaw:1.2,
  openedChests:['a','b'],visitedRegions:['r1','r2']}

test('各层写入、重建、清档', () => {
  const {store,storage} = fixture()
  assert.equal(store.load().status,'empty')
  for (const layer of ['sky','surface','depths','surface','sky']) {
    const snapshot = {...data,safeAnchor:{layer,id:'home'}}
    assert.equal(store.write(snapshot),'saved')
    assert.deepEqual(createSaveStore(storage).load(),{status:'ok',data:snapshot})
  }
  store.clear()
  assert.equal(createSaveStore(storage).load().status,'empty')
})

test('存储不可用', () => {
  const store = createSaveStore(new Proxy({}, {get(){ throw new Error('disabled') }}))
  assert.equal(store.load().status,'unavailable')
  assert.equal(store.write(data),'unavailable')
  store.clear()
})

test('损坏数据与高版本保护', () => {
  const {map,storage,store} = fixture()
  store.write(data)
  const [key] = map.keys()
  for (const raw of ['{','null','{}',JSON.stringify({...data,position:[1,2]}),
    JSON.stringify({...data,openedChests:[5]}),JSON.stringify({...data,yaw:null})]) {
    map.set(key,raw)
    assert.equal(createSaveStore(storage).load().status,'invalid')
  }
  const future = JSON.stringify({...data,version:99})
  map.set(key,future)
  assert.equal(createSaveStore(storage).load().status,'unsupported')
  assert.equal(store.write(data),'unavailable')
  assert.equal(map.get(key),future)
})
