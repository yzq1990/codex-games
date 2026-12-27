import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({
  server: { port: 0, hmr: false, watch: null },
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1000, height: 700 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window)
    let now = performance.now()
    window.requestAnimationFrame = (callback) =>
      raf(() => callback((now += 84)))
  })
  await p.goto(server.resolvedUrls.local[0] + '?trial=grove')
  await p.waitForSelector('#grove')
  await p.evaluate(async () => {
    const url = performance
      .getEntriesByType('resource')
      .find((r) => r.name.includes('/systems/battle.ts')).name
    const { Battle } = await import(url)
    const original = Battle.prototype.step
    Battle.prototype.step = function (...args) {
      window.game = this
      return original.apply(this, args)
    }
  })
  await p.keyboard.press('Enter')
  await p.waitForFunction(() => window.game)
  for (let floor = 1; floor <= 10; floor++) {
    const result = await p.evaluate(async (floor) => {
      const { decide, best } = await import('/reports/grove/sim.mjs')
      const b = window.game
      const key = (code, down) =>
        window.dispatchEvent(
          new KeyboardEvent(down ? 'keydown' : 'keyup', { code }),
        )
      const raf = () => new Promise((res) => requestAnimationFrame(res))
      let i = 0
      while (b.phase === 'fight' && i++ < 2500) {
        const move = decide(b)
        key('KeyJ', true)
        key('KeyK', move.block)
        key('KeyD', move.x === 1)
        key('KeyA', move.x === -1)
        if (move.dodge) key('ShiftLeft', true)
        if (
          !b.hero.skill &&
          b.hero.mp >= 35 &&
          b.enemies.some(
            (e) => Math.hypot(e.x - b.hero.x, e.z - b.hero.z) < 5.5,
          )
        )
          key('Digit1', true)
        await raf()
      }
      return [b.floor, b.phase, b.hero.hp, best(b.choices), i]
    }, floor)
    console.log(result)
    await p.screenshot({ path: 'reports/grove/floor-' + floor + '.png' })
    assert.equal(result[1], floor === 10 ? 'won' : 'pick')
    if (floor < 10) await p.locator('.choices button').nth(result[3]).click()
  }
  await p.reload()
  await p.waitForSelector('#grove[data-hp="180"]')
  await p.getByText('返回探索', { exact: true }).click()
  await p.keyboard.press('b')
  assert.match(await p.locator('#journal').innerText(), /青木灵印 × 1/)
  console.log('reload max hp 180, one relic', errors)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
