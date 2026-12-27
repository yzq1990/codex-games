import test from 'node:test'
import assert from 'node:assert/strict'
import { createJourney } from '../src/world/index.ts'
import { world } from '../data/layers/index.ts'

const route = ['sky','surface','depths','surface'].map((from,i) =>
  world.portals.find(p=>p.from.layer===from && p.to.layer===['surface','depths','surface','sky'][i]))

function fixture() {
  const live = new Set()
  const events = []
  const gates = {}
  let peak = 0
  function lease({layer,id}) {
    const region = {
      layer, spawn:world.layers[layer].anchors[id],
      dispose() {
        events.push(['dispose',region])
        live.delete(region)
      }
    }
    live.add(region)
    peak = Math.max(peak,live.size)
    return region
  }
  const initial = lease({layer:'sky',id:'camp'})
  const journey = createJourney(initial,{
    async prepare(target,signal) {
      events.push(['prepare',target])
      gates.signal = signal
      if (gates.pending) await gates.pending.promise
      if (gates.fail==='prepare') throw Error('加载失败')
      return lease(target)
    }
  }, candidate=>{
    events.push(['validate',candidate])
    return gates.fail!=='validate'
  },candidate=>{
    events.push(['commit',candidate])
    if (gates.fail==='commit') throw Error('提交失败')
  })
  return {journey,initial,gates,live,events,get peak(){return peak}}
}

for (const fail of ['prepare','validate','commit']) {
  test(`${fail} 失败保留旧层、释放候选并可重试`, async ()=>{
    const {journey,initial,gates,live,events} = fixture()
    gates.fail = fail
    assert.equal(await journey.travel(route[0]),false)
    assert.equal(journey.active,initial)
    assert.deepEqual([...live],[initial])
    assert.equal(events.some(([kind])=>kind==='commit'),fail==='commit')
    gates.fail = null
    assert.equal(await journey.travel(route[0]),true)
    journey.dispose()
    assert.equal(live.size,0)
  })
}

test('加载期间拒绝重复触发，跨层后拒绝原入口', {timeout:3000}, async ()=>{
  const {journey,gates,events,initial} = fixture()
  gates.pending = Promise.withResolvers()
  const first = journey.travel(route[0])
  const repeated = journey.travel(route[0])
  assert.equal(journey.active,initial)
  gates.pending.resolve()
  assert.deepEqual(await Promise.all([first,repeated]),[true,false])
  assert.equal(await journey.travel(route[0]),false)
  assert.equal(events.filter(([kind])=>kind==='prepare').length,1)
  journey.dispose()
})

test('销毁取消加载，迟到结果释放且不能提交', async ()=>{
  const {journey,gates,live,events} = fixture()
  gates.pending = Promise.withResolvers()
  const pending = journey.travel(route[0])
  await Promise.resolve()
  journey.dispose()
  journey.dispose()
  assert.ok(gates.signal.aborted)
  gates.pending.resolve()
  assert.equal(await pending,false)
  assert.equal(await journey.travel(route[0]),false)
  assert.equal(live.size,0)
  assert.equal(events.some(([kind])=>kind==='commit'),false)
})

test('十轮三层往返，每次先验落点再提交和释放，最多两层共存',async ()=>{
  const f = fixture()
  const {journey,events,live} = f
  for (let i=0;i<10;i++) {
    for (const portal of route) {
      const previous = journey.active
      const offset = events.length
      assert.equal(await journey.travel(portal),true)
      const active = journey.active
      assert.equal(active.layer,portal.to.layer)
      assert.deepEqual(events.slice(offset),[
        ['prepare',portal.to],['validate',active],['commit',active],['dispose',previous]
      ])
      assert.deepEqual([...live],[active])
    }
    console.log({round:i+1,live:live.size,peak:f.peak})
  }
  assert.equal(f.peak,2)
  journey.dispose()
  assert.equal(live.size,0)
})
