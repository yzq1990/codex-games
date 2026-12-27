import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, recommend, bonus } from '../src/systems/collection.ts'
import { validCollection } from '../contracts/collection.ts'

test('配装预览不消耗资源，按流派选择，空阁跳过', () => {
  const c = fresh(200)
  assert.deepEqual(recommend(c, 0), [-1,-1,-1])
  for (const id of [0,1,3,7,12,13,24,25]) c.levels[id] = 1
  c.levels[1] = 5
  const before = structuredClone(c)
  assert.deepEqual(recommend(c, 0), [1,12,24])
  assert.deepEqual(recommend(c, 1), [0,13,25])
  assert.deepEqual(c, before)
  c.slots = recommend(c, 1)
  assert.ok(validCollection(c))
  assert.match(bonus(19,1), /每秒恢复体力 \+4 .*冷却 −16%/)
})
test('同效果同强度保留已装备，缺少目标属性选同阁替代', () => {
  const c = fresh()
  c.levels[0] = 2
  c.levels[2] = 1
  c.slots[0] = 2
  assert.deepEqual(recommend(c,0), [2,-1,-1])
})

import { pageFor } from './grove-browser.mjs'
test('一次写入失败，推荐装备撤销且可重试', async t => {
  const p = await pageFor(t)
  await p.keyboard.press('Escape')
  await p.keyboard.press('t')
  const op = key => p.locator('#pavilion [data-op="'+key+'"]').last()
  const seed=fresh(60)
  await p.evaluate(c=>localStorage.setItem('skylands.save',JSON.stringify({
    version:1,safeAnchor:{layer:'sky',id:'camp'},position:[-244,0,0],yaw:0,
    visitedRegions:[],openedChests:[],collection:c
  })),seed)
  await p.reload()
  await p.waitForSelector('#grove[data-phase=ready]')
  await p.keyboard.press('Escape')
  await p.keyboard.press('t')
  await op('starter').click()
  await op('return').click()
  await p.locator('#pavilion [data-id="1"]').click()
  await op('buy').click()
  await p.locator('#pavilion [data-style="0"]').click()
  assert.ok(await op('apply').isEnabled())
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('skylands.save')).collection)
  const before = await read()
  await p.evaluate(() => {
    const save = Storage.prototype.setItem
    Storage.prototype.setItem = function () {
      Storage.prototype.setItem = save
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
  await op('apply').click()
  assert.match(await p.locator('#pavilion output').innerText(), /撤销/)
  assert.deepEqual(await read(), before)
  await p.locator('#pavilion [data-style="0"]').click()
  assert.ok(await op('apply').isEnabled())
  await op('apply').click()
  assert.deepEqual(await read(), {...before, slots: recommend(before,0)})
})
