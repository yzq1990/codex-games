import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
test('实际加载三层模型、近远景替换、回收实例', async (t) => {
  const server = await createServer({ server: { port: 0 } })
  t.after(() => server.close())
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto(server.resolvedUrls.local[0] + '?trial')
  await page.waitForSelector('#hint[data-layer="surface"]')
  const counts = await page.evaluate(async () => {
    const { relief } = await import('/src/core/relief.ts')
    return ['sky', 'surface', 'depths'].map((id) => {
      const root = relief(id, () => {})
      root.userData.refresh({ position: { x: id === 'sky' ? -244 : 0, z: 0 } })
      const values = Object.fromEntries(
        root.children.map((obj) => [obj.name, obj.count]),
      )
      let released = 0
      for (const obj of root.children)
        obj.addEventListener('dispose', () => released++)
      root.geometry.dispose()
      root.material.dispose()
      root.dispose()
      return { values, released }
    })
  })
  for (const [i, { values, released }] of counts.entries()) {
    console.log(values)
    assert.equal(Object.keys(values).length, released)
    assert.ok(
      i === 2
        ? values.crystal
        : values.pine && values.pineFar && values.roof && values.grass,
    )
  }
  assert.deepEqual(errors, [])
})
