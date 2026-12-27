import test from 'node:test'
import assert from 'node:assert/strict'
import { pageFor } from './grove-browser.mjs'
test('兵器坊领取行装、装备、读档及碎银不足保护', async (t) => {
  const p = await pageFor(t)
  await p.keyboard.press('Escape')
  await p.keyboard.press('t')
  const button = (op) => p.locator('#pavilion [data-op="' + op + '"]').last()
  await button('2').click()
  await button('starter').click()
  assert.ok(await button('equip').isDisabled())
  await button('upgrade').click()
  const read = () =>
    p.evaluate(
      () => JSON.parse(localStorage.getItem('skylands.save')).collection,
    )
  const c = await read()
  assert.deepEqual(c.slots,[0,12,24])
  assert.equal(c.levels[24],2)
  assert.equal(c.shards,2)
  assert.equal(c.free,false)
  await p.reload()
  await p.waitForSelector('#grove[data-phase=ready]')
  await p.keyboard.press('Escape')
  await p.keyboard.press('t')
  assert.equal(await button('starter').count(),0)
  await p.locator('#pavilion [data-id="1"]').click()
  await button('buy').click()
  assert.match(await p.locator('#pavilion output').innerText(), /碎银不足/)
  assert.deepEqual(await read(), c)
  await button('fight').click()
  await p.waitForSelector('#grove[data-phase=ready]')
  assert.equal(await p.locator('#pavilion').isVisible(), false)
})
