import test from 'node:test'
import assert from 'node:assert/strict'
import { readLife, encodeLife, act, errand } from '../src/systems/life.ts'
import { parseSave } from '../src/save/index.ts'

function restore(state) {
  const campaign = ['clock:480', encodeLife(state), 'smith']
  const result = parseSave(JSON.stringify({
    version: 1, safeAnchor: { layer: 'surface', id: 'meadow' },
    position: [-34,0,0], yaw: 0, openedChests: [], visitedRegions: [], campaign,
  }))
  assert.equal(result.status, 'ok')
  const recovered = readLife(result.data.campaign)
  assert.deepEqual(recovered, state)
  return recovered
}

test('普通新档与旧档缺省生活状态一致，空手不能卖菜、欠款买种', () => {
  const start = readLife([])
  assert.deepEqual(readLife(['smith', 'clock:480']), start)
  assert.deepEqual([start.day,start.veg,start.coins,start.seed,start.sold], [1,0,0,true,0])
  assert.equal(act(start,'sell'), start)
  assert.equal(act(start,'seed'), start)
  const crop = act(Object.freeze(start),'harvest')
  assert.equal(crop.veg, 2)
  assert.equal(crop.seed, false)
  assert.equal(act(crop,'harvest'), crop)
  assert.equal(act(crop,'seed'), crop)
})

test('村县往返两日，逐步经真实存档格式往返，钱货与次数守恒', () => {
  let state = restore(readLife([]))
  for (let day=1; day<=2; day++) {
    const before = state.coins
    const crop = restore(act(Object.freeze(state),'harvest'))
    assert.equal(crop.veg, 2)
    assert.equal(crop.coins, before)
    const sold = restore(act(Object.freeze(crop),'sell'))
    assert.equal(sold.coins, before+30)
    assert.equal(sold.sold, day)
    assert.equal(sold.veg, 0)
    assert.equal(act(sold,'sell'), sold)
    const stocked = restore(act(Object.freeze(sold),'seed'))
    assert.equal(stocked.coins, before+20)
    assert.equal(stocked.seed, true)
    assert.equal(act(stocked,'seed'), stocked)
    assert.equal(act(stocked,'harvest'), stocked)
    state = restore(act(Object.freeze(stocked),'sleep'))
    assert.equal(state.day, day+1)
    assert.equal(state.sold, day)
    assert.equal(state.coins, day*20)
  }
})

test('开市与收摊边界，错过市集保留青菜并记得邻里代送，次日可卖',()=>{
  const crop = act(readLife([]),'harvest')
  assert.equal(errand(crop,359).action,'sleep')
  assert.equal(errand(crop,360).action,'sell')
  assert.equal(errand(crop,1079).action,'sell')
  assert.equal(errand(crop,1080).action,'sleep')
  const next = restore(act(crop,'sleep'))
  assert.equal(next.yesterday,'neighbor')
  assert.equal(next.veg,2)
  assert.equal(next.coins,0)
  assert.equal(next.sold,0)
  const sold=act(next,'sell')
  assert.equal(sold.coins,30)
  assert.equal(restore(act(sold,'sleep')).yesterday,'player')
})

test('损坏的生活记录不可产生负数物品或余额',()=>{
  const fresh=readLife([])
  assert.deepEqual(readLife(['life1:1:2:-1000:1:0:0:0:player']),fresh)
  assert.deepEqual(readLife(['life1:1:2:0:0']),fresh)
})
