import test from 'node:test'
import assert from 'node:assert/strict'
import {progress} from '../src/systems/story.ts'

test('初始乡民，未知、重复和越序事件不改变进度或物品',()=>{
  const start = progress([])
  assert.equal(start.realm,'乡民')
  assert.equal(start.level,1)
  assert.equal(start.stage,0)
  assert.deepEqual(progress(['fake','jade1','villager','altar','seal']),start)
  const first = progress(['elder','jade1'])
  assert.equal(first.bag['货签'],1)
  assert.deepEqual(progress(['elder','elder','jade1','jade1','tablet','herb2','seal']),first)
})

test('七阶段仅在全部目标满足时结算，采集顺序自由且不可重复领奖',()=>{
  const events = ['elder','jade3','jade1','jade2','villager','herb2','herb1','tablet','ore2','ore1','altar','seal']
  const stages = [1,1,1,2,3,3,4,5,5,5,6,7]
  for (let i=0;i<events.length;i++) {
    const prefix = events.slice(0,i+1)
    const state = progress(prefix)
    assert.equal(state.stage,stages[i],events[i])
    assert.deepEqual(state.events,prefix)
    assert.ok(Number.isFinite(state.xp) && state.xp>=0)
    assert.ok(Object.values(state.bag).every(n=>Number.isInteger(n)&&n>=0))
    assert.deepEqual(progress([...prefix,...prefix]),state)
    if (i<9) assert.deepEqual(progress([...prefix,'altar']),state)
    if (i<10) assert.deepEqual(progress([...prefix,'seal']),state)
  }
  const end = progress(events)
  assert.equal(end.level,11)
  assert.equal(end.realm,'义士')
})

test('归还药箱、查案消耗材料，交差后两宝匣各结算一次',()=>{
  const events = ['elder','jade1','jade2','jade3']
  const reject = (...invalid)=>assert.deepEqual(progress([...events,...invalid]),progress(events))
  reject('letter','thanks')
  events.push('villager')
  reject('thanks')
  events.push('letter')
  assert.equal(progress(events).bag['药箱'],1)
  reject('letter')
  events.push('thanks')
  const returned = progress(events)
  assert.equal(returned.bag['药箱'] ?? 0,0)
  assert.equal(returned.bag['碎银'],8)
  assert.equal(returned.stage,3)
  reject('letter','thanks')
  events.push('herb1','herb2','tablet','ore1','ore2')
  const materials = progress(events).bag
  assert.equal(materials['止血草'],2)
  assert.equal(materials['账页'],2)
  events.push('altar')
  const lit = progress(events).bag
  assert.equal(lit['止血草'] ?? 0,0)
  assert.equal(lit['账页'] ?? 0,0)
  assert.equal(lit['货签'],3)
  reject('altar','wind','moon')
  events.push('seal')
  const end = progress(events)
  assert.equal(end.bag['货签'] ?? 0,0)
  reject('seal')
  for (const id of ['moon','wind']) {
    const previous = progress(events)
    events.push(id)
    const next = progress(events)
    assert.deepEqual(next.events,events)
    assert.equal(next.bag['铜钱'],previous.bag['铜钱']+100)
    assert.equal(next.bag['碎银'],previous.bag['碎银']+10)
    assert.equal(next.xp,end.xp)
    reject(id)
  }
  reject(...events)
})
