import { pageFor } from './grove-browser.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
test('已持有平寇令的旧档恢复且不叠加，退出不发奖', async (t) => {
  const p = await pageFor(t)
  await p.keyboard.press('Escape')
  assert.equal(
    await p.evaluate(() => localStorage.getItem('skylands.save')),
    null,
  )
  await p.evaluate(() =>
    localStorage.setItem(
      'skylands.save',
      JSON.stringify({
        version: 1,
        safeAnchor: { layer: 'sky', id: 'camp' },
        position: [-244, 0, 0],
        yaw: 0,
        openedChests: ['grove.elder.seal', 'grove.elder.seal'],
        visitedRegions: [],
      }),
    ),
  )
  await p.reload()
  await p.waitForSelector('#grove[data-hp="180"]')
  await p.keyboard.press('Escape')
  await p.keyboard.press('b')
  assert.match(await p.locator('#journal').innerText(), /平寇令 × 1/)
})
