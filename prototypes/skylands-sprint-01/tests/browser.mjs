import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

await mkdir('reports', { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
let browser
try {
  await server.listen()
  const { port } = server.httpServer.address()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.stack || e.message))
  page.on('console', msg => { if (msg.type() === 'error' && !msg.location().url.endsWith('/favicon.ico')) errors.push(msg.text()) })
  page.setDefaultTimeout(9000)
  const state = () => page.evaluate(() => {
    const { layer, z, stars } = document.body.dataset
    return { layer, z: Number(z), stars: Number(stars) }
  })
  const at = async (layer, stars) => {
    await page.waitForFunction(([target, count]) => {
      const d = document.body.dataset
      return d.layer === target && Number.isFinite(Number(d.z)) && Number(d.stars) === count
    }, [layer, stars])
    console.log(await state())
  }
  const capture = async name => {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await page.screenshot({ path: 'reports/' + name + '.png' })
  }
  const move = async (key, target) => {
    const sign = key === 'w' ? -1 : 1
    await page.keyboard.down(key)
    try {
      await page.waitForFunction(([direction, end]) => Number(document.body.dataset.z) * direction >= end * direction, [sign, target])
    } finally {
      await page.keyboard.up(key)
    }
  }
  const travel = async (key, layer, count) => {
    const gate = key === 'w' ? -6 : 6
    await move(key, gate * 0.9)
    const current = await state()
    assert.ok(Math.abs(current.z - gate) < 1.8, '门距离超限 ' + JSON.stringify(current))
    await page.keyboard.press('e')
    await at(layer, count)
  }
  try {
    await page.goto('http://127.0.0.1:' + port)
    await at('sky', 0)
    assert.ok(Math.abs((await state()).z - 5) < 0.2)
    await capture('sky')
    await page.setViewportSize({ width: 780, height: 520 })
    await capture('narrow')
    await page.setViewportSize({ width: 1440, height: 900 })
    for (const [i, layer] of ['sky', 'surface', 'depths'].entries()) {
      if (i) {
        await travel('w', layer, i)
        await capture(layer)
      }
      await move('w', -0.1)
      await at(layer, i + 1)
    }
    // Reload after the autosave interval, away from either gate.
    await move('w', -2)
    await page.waitForTimeout(1200)
    const saved = await state()
    await page.reload()
    await at('depths', 3)
    assert.ok(Math.abs((await state()).z - saved.z) < 0.5, '刷新后未恢复角色位置')
    await travel('s', 'surface', 3)
    await travel('s', 'sky', 3)
    await page.keyboard.down('ArrowLeft')
    await page.waitForFunction(()=>Number(document.body.dataset.yaw)>.12)
    await page.keyboard.up('ArrowLeft')
    await page.keyboard.press('r')
    await page.waitForFunction(()=>Number(document.body.dataset.yaw)===0)
    await page.waitForTimeout(280)
    await page.keyboard.press('Space')
    await page.waitForFunction(()=>Number(document.body.dataset.y)>.4)
    await page.waitForFunction(()=>Number(document.body.dataset.y)<.1)
    await page.locator('#restart').click()
    await page.locator('button[value=reset]').click()
    await at('sky',0)
    await page.reload()
    await at('sky',0)
    assert.deepEqual(errors, [])
    console.log('Chrome', browser.version(), '三层往返、三枚星晶、存档恢复通过。截图见 reports/')
  } catch (error) {
    console.error('失败时状态', await state().catch(() => null), errors)
    throw error
  }
} finally {
  try { await browser?.close() } finally { await server.close() }
}
