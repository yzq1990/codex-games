import './economy.test.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readYard,encodeYard,work,quote,yardAt} from '../src/systems/yard.ts'
import {prices,readMarket} from '../src/systems/market.ts'

test('石磨坊到南市，熟客雨天加价，限单，错过当日可留饼',()=>{
  assert.equal(yardAt(-34,-28),'mill')
  assert.equal(yardAt(-34,-25),undefined)
  const old=readYard(['yard1:2:0:0:0:0:0:1:0:0:0:200000'])
  const step=(y,a,minute=840)=>work(y,a,0,1,0,prices(readMarket([]),minute)).yard
  const pack=step(old,'bake')
  assert.deepEqual(pack,{...old,grain:0,eggs:0,meal:1})
  assert.equal(step(pack,'bake'),pack)
  assert.equal(step(old,'deliver'),old)
  const full={...pack,sales:3}
  assert.equal(step(full,'deliver'),full)
  assert.deepEqual(step(full,'rest'),pack)
  const paid=step(pack,'deliver')
  assert.deepEqual(paid,{...pack,net:38,meal:2,ties:[3,0,0,0,0,0],sales:1})
  assert.equal(step(pack,'deliver',480).net,34)
  assert.equal(step(paid,'deliver'),paid)
  assert.equal(step(paid,'rest').meal,0)
  for(const y of [old,pack,paid]) assert.deepEqual(readYard([encodeYard(y)]),y)
  assert.equal(new Set(Array.from({length:6},(_,i)=>quote(old,i+1,0).thanks)).size,6)
})

import {openSlot} from '../src/save/index.ts'
test('三槽旧档迁移，写入失败后重试，陈旧窗口不能重复交饼',()=>{
  const map=new Map()
  let fail=false
  const storage={getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k),
    setItem(k,v){if(fail && !k.endsWith('.backup'))throw Error('quota');map.set(k,v)}}
  const base={version:1,safeAnchor:{layer:'surface',id:'meadow'},position:[-34,0,-28],
    yaw:0,visitedRegions:[],openedChests:[]}
  for(let i=1;i<=3;i++){
    const slot=openSlot(i,storage)
    const entry=y=>({...base,campaign:['old',encodeYard(y)]})
    const previous=[...map]
    assert.equal(slot.write({...base,campaign:['old','yard1:2:0:0:0:0:0:1:0:0:0']}),'saved')
    const read=()=>readYard(slot.load().data.campaign)
    const packed=work(read(),'bake',0,1,0).yard
    assert.equal(slot.write(entry(packed)),'saved')
    const stale=openSlot(i,storage)
    stale.load()
    const paid=work(read(),'deliver',0,1,0).yard
    fail=true
    assert.equal(slot.write(entry(paid)),'unavailable')
    assert.deepEqual(read(),packed)
    fail=false
    assert.equal(slot.write(entry(paid)),'saved')
    assert.equal(stale.write(entry(packed)),'unavailable')
    assert.deepEqual(read(),paid)
    assert.equal(work(read(),'deliver',30,1,0).cost,0)
    for(const [k,v] of previous)assert.equal(map.get(k),v)
  }
})

test('小院账目到顶不产生读不回的进度',()=>{
  const max=readYard(['yard1:99999999999:3:0:0:0:1:9999999999:0:1:999999999999:000000:1'])
  assert.equal(max.meal,1)
  for(const action of ['reap','collect','buy','deliver'])assert.equal(work(max,action,100,1,0).yard,max)
})
