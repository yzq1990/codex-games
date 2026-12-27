import test from 'node:test'
import assert from 'node:assert/strict'
import { pageFor } from './grove-browser.mjs'

test('推荐整套替换、刷新恢复和回灵剑阵反馈', async t => {
  const p = await pageFor(t)
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('skylands.save')).collection)
  const op = name => p.locator(`#pavilion [data-op="${name}"]`)
  const style = index => p.locator(`#pavilion [data-style="${index}"]`)
  const screenshot = async name => {
    if (process.env.SKY_QA)
      await p.screenshot({path: 'reports/loadout/qa/' + name + '.png'})
  }
  const reopen = async () => {
    await p.reload()
    await p.waitForSelector('#grove[data-phase=ready]')
    await p.keyboard.press('Escape')
    await p.keyboard.press('t')
    await p.locator('#pavilion').getByRole('button', {name:'装备背包', exact:true}).click()
  }
  t.diagnostic(p.context().browser().version())
  for (const [width, height, chain, sustain, life, maxCD] of [
    [1440, 900, [11,22,34], [10,23,35], 192, 3.8],
    [390, 844, [1,12,24], [0,13,25], 157, 4.8],
  ]) {
    await p.setViewportSize({width, height})
    const initial = {
      stones: 123, shards: 15, free: false, slots: [-1,-1,-1],
      levels: Array.from({length:36}, (_,i) => Number(width === 1440 || i % 12 < 2)),
      pity: [[0,0,0],[0,0,0],[0,0,0]],
    }
    await p.evaluate(collection => localStorage.setItem('skylands.save', JSON.stringify({
      version: 1, safeAnchor: {layer:'sky',id:'camp'}, position:[-244,0,0],
      yaw:0, visitedRegions:[], events:['elder'], openedChests:[], collection,
    })), initial)
    await reopen()
    for (const [i, slots] of [chain, sustain].entries()) {
      const before = await read()
      await style(i).click()
      assert.deepEqual(await read(), before)
      await screenshot(width + '-bag-' + i)
      assert.ok(await p.locator('#pavilion').evaluate(n => n.scrollWidth <= n.clientWidth))
      await op('apply').click()
      assert.deepEqual(await read(), {...initial, slots})
      assert.ok(await op('apply').isDisabled())
    }
    await reopen()
    await style(1).click()
    assert.ok(await op('apply').isDisabled())
    assert.deepEqual(await read(), {...initial, slots:sustain})
    await op('fight').click()
    await p.waitForSelector('#grove[data-phase=ready]')
    await p.keyboard.press('Enter')
    await p.waitForSelector('#grove .cast.ready')
    assert.match(await p.locator('#grove .cast').innerText(), /可用/)
    assert.match(await p.locator('#grove .life span').innerText(), new RegExp('/ ' + life))
    await p.keyboard.press('1')
    await p.waitForSelector('#grove .cast:not(.ready)')
    const cd = parseFloat((await p.locator('#grove .cast').innerText()).match(/([\d.]+)s/)[1])
    assert.ok(cd > 0 && cd <= maxCD)
    await screenshot(width + '-fight')
    t.diagnostic(JSON.stringify({width,height,chain,sustain,life,cd}))
  }
  assert.deepEqual(errors, [])
})
