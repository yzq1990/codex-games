import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const server = await createServer({ server: { port: 5328 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const [layer, id, pos] of [
    ['sky', 'camp', [-244, 0, 0]],
    ['surface', 'meadow', [-34, 0, 0]],
    ['depths', 'grotto', [-30, 0, 0]],
    ['overview'],
  ]) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    })
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type()))
        console.log(m.text().slice(0, 800))
    })
    page.on('pageerror', (e) => console.log(String(e)))
    if (id)
      await page.addInitScript(
        ({ layer, id, pos }) =>
          localStorage.setItem(
            'skylands.save',
            JSON.stringify({
              version: 1,
              safeAnchor: { layer, id },
              position: pos,
              yaw: 0,
              openedChests: [],
              visitedRegions: [],
            }),
          ),
        { layer, id, pos },
      )
    await page.goto(server.resolvedUrls.local[0] + (id ? '?trial' : ''))
    if (id) await page.waitForSelector('#hint[data-layer]', { timeout: 12000 })
    await page.waitForTimeout(600)
    console.log(
      layer,
      await page.locator('#hint').evaluate((e) => ({ ...e.dataset })),
    )
    await page.screenshot({ path: 'reports/blender/' + layer + '.png' })
    if (id) {
      console.log(
        'RAF ms',
        await page.evaluate(async () => {
          let a = performance.now()
          for (let i = 0; i < 25; i++) await new Promise(requestAnimationFrame)
          return (performance.now() - a) / 25
        }),
      )
      await page.setViewportSize({ width: 960, height: 640 })
      await page.waitForTimeout(250)
      await page.screenshot({ path: 'reports/blender/' + layer + '-960.png' })
    }
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
