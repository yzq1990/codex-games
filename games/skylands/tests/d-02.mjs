import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, catalog, pools, qualities, purchase, upgrade, equip } from '../src/systems/collection.ts'
import { validCollection } from '../contracts/collection.ts'

test('三类 36 件商品可按固定标价购置，旧档编号、余额和装备槽保持一致',()=>{
  assert.equal(catalog.length,36)
  assert.equal(new Set(catalog.map(c=>c.name)).size,36)
  assert.doesNotMatch(JSON.stringify([pools,catalog,qualities]),/仙品|万法阁|御灵阁|灵宠|灵力|修仙/)
  for(let id=0;id<36;id++){
    const pool=Math.floor(id/12)
    const rank=Math.floor((id%12)/2)
    assert.deepEqual([catalog[id].id,catalog[id].pool,catalog[id].rank],[id,pool,rank])
    const price=[60,120,200,320,480,720][rank]
    const c=fresh(price-1)
    const before=structuredClone(c)
    assert.throws(()=>purchase(c,id))
    assert.deepEqual(c,before)
    c.stones++
    purchase(c,id)
    assert.equal(c.stones,0)
    assert.equal(c.levels[id],1)
    assert.deepEqual(c.pity,before.pity)
    equip(c,id)
    assert.equal(c.slots[pool],id)
    assert.ok(validCollection(c))
  }
})

test('新手套装只能领取一次，旧档已有装备保持，精铁可用于强化',()=>{
  const c=fresh(120)
  c.levels[1]=2
  c.slots[0]=1
  purchase(c,-1)
  assert.deepEqual(c.slots,[1,12,24])
  assert.equal(c.levels[1],2)
  assert.equal(c.stones,120)
  assert.equal(c.shards,4)
  assert.equal(c.free,false)
  const before=structuredClone(c)
  for(const id of [-1,-3,36,NaN,1.5]){
    assert.throws(()=>purchase(c,id))
    assert.deepEqual(c,before)
  }
  upgrade(c,12)
  assert.equal(c.levels[12],2)
  assert.equal(c.shards,2)
  assert.ok(validCollection(c))
})
