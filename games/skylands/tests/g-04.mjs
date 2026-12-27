import { pageFor } from './grove-browser.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
test('战斗暂停隔离探索，退出还原单画布和输入', async (t) => {
  const p = await pageFor(t)
  await p.keyboard.press('Enter')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#grove[data-phase="pause"]')
  await p.keyboard.press('b')
  assert.equal(await p.locator('#journal').isVisible(), false)
  await p.getByText('返回探索', { exact: true }).click()
  assert.equal(await p.locator('#view canvas').count(), 1)
  await p.keyboard.press('b')
  assert.equal(await p.locator('#journal').isVisible(), true)
})
