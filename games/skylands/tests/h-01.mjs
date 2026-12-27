import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh,
  catalog,
  draw,
  equip,
  upgrade,
} from '../src/systems/collection.ts'
test('千分概率分段、独立保底、免费十连及扣款', () => {
  const tally = Array(6).fill(0)
  for (let n = 0; n < 1000; n++) {
    const [id] = draw(fresh(100), 0, 1, () => n / 1000)
    tally[catalog[id].rank]++
  }
  assert.deepEqual(tally, [450, 300, 160, 70, 18, 2])
  const c = fresh(8100)
  const results = Array.from({ length: 10 }, () => draw(c, 2, 10, () => 0))
    .flat()
    .map((id) => catalog[id].rank)
  for (let n = 1; n <= 100; n++)
    assert.equal(
      results[n - 1],
      n === 100 ? 5 : n === 50 ? 4 : n % 10 === 0 ? 3 : 0,
    )
  assert.equal(c.stones, 0)
  assert.deepEqual(c.pity, [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ])
  const before = structuredClone(c)
  assert.throws(() => draw(c, 0, 10))
  assert.deepEqual(c, before)
})
test('重复变碎片，升级受限，装备须持有', () => {
  const c = fresh()
  draw(c, 1, 10, () => 0)
  assert.equal(c.shards, 8)
  assert.throws(() => equip(c, 0))
  equip(c, 12)
  upgrade(c, 12)
  upgrade(c, 12)
  assert.equal(c.levels[12], 3)
  assert.equal(c.shards, 2)
  assert.throws(() => upgrade(c, 12))
  c.shards = 14
  upgrade(c, 12)
  upgrade(c, 12)
  assert.throws(() => upgrade(c, 12))
})
