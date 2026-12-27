import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
const base = process.argv[2] ?? 'http://localhost:5196/?trial=lift'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
console.log(browser.version(), base, 'accelerated RAF, 84ms, E W S, no jump')
async function run(width, height) {
  const page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(30000)
  page.on('pageerror', (err) => errors.push(err.message))
  await page.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window)
    let t = performance.now(),
      prior = -1
    window.requestAnimationFrame = (cb) =>
      raf((now) => {
        if (prior !== now) {
          t += 84
          prior = now
        }
        cb(t)
      })
  })
  async function shot(name) {
    const hud = await page
      .locator('#hint')
      .evaluate((el) => ({ ...el.dataset }))
    console.log(width, name, JSON.stringify(hud))
    await page.screenshot({
      path: fileURLToPath(
        new URL(width + '-' + name + '.png', import.meta.url),
      ),
    })
    return hud
  }
  async function walk(k, z, name, y) {
    await page.evaluate(
      async ({ k, z }) => {
        const send = (type) =>
          window.dispatchEvent(
            new KeyboardEvent(type, {
              code: 'Key' + k,
              key: k.toLowerCase(),
              bubbles: true,
            }),
          )
        const dir = k === 'W' ? -1 : 1
        send('keydown')
        try {
          let previous,
            stalled = 0
          for (let i = 0; i < 500; i++) {
            await new Promise(requestAnimationFrame)
            const cur = +document.querySelector('#hint').dataset.z
            if ((cur - z) * dir >= -0.2) return
            if (previous === cur) stalled++
            else stalled = 0
            if (stalled > 18) break
            previous = cur
          }
          throw Error('blocked ' + k + ' ' + z)
        } finally {
          send('keyup')
        }
      },
      { k, z },
    )
    await page.waitForTimeout(120)
    const hud = await shot(name)
    assert.equal(hud.layer, 'surface')
    assert.ok(Math.abs(+hud.z - z) < 0.6 && Math.abs(+hud.x + 34) < 0.4)
    if (y != null) assert.ok(Math.abs(+hud.elevation - y) < 0.06)
  }
  try {
    await page.goto(base)
    await page.locator('#hint[data-layer="sky"][data-state="接地"]').waitFor()
    await page.keyboard.press('e')
    for (const h of [78, 62, 49, 25]) {
      await page.waitForFunction(
        (h) => +document.querySelector('#hint').dataset.altitude <= h,
        h,
      )
      await shot('lift-' + h)
    }
    await page
      .locator('#hint[data-layer="surface"][data-state="接地"]')
      .waitFor()
    await shot('meadow')
    for (const [z, n, y] of [
      [-28, 'way'],
      [-51, 'street'],
      [-59, 'bank'],
      [-66, 'bridge', 1.2],
      [-80, 'foot'],
      [-106, 'stairs'],
      [-123, 'climb'],
      [-136, 'gate'],
      [-145, 'summit', 24],
    ])
      await walk('W', z, n, y)
    await page.mouse.move(350, 480)
    await page.mouse.down()
    await page.mouse.move(42, 480, { steps: 10 })
    await page.mouse.up()
    await shot('side')
  } catch (e) {
    await shot('failure')
    throw e
  } finally {
    await page.close()
  }
}
try {
  const results = await Promise.allSettled(
    [[390, 844]].map(([w, h]) => run(w, h)),
  )
  for (const r of results)
    if (r.status === 'rejected') errors.push(r.reason.stack)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
