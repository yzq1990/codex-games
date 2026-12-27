import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
test('拖动俯仰、复位', async (t) => {
  const server = await createServer({ server: { port: 0 } })
  t.after(() => server.close())
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + '?trial')
  await page.waitForSelector('#hint[data-distance]')
  const distance = () => page.locator('#hint').getAttribute('data-distance')
  const initial = await distance()
  await page.mouse.move(640, 350)
  await page.mouse.down()
  await page.mouse.move(640, 480, { steps: 5 })
  await page.mouse.up()
  await page.waitForFunction(
    (d) =>
      Number(document.querySelector('#hint').dataset.distance) > Number(d) + 1,
    initial,
    { timeout: 4000 },
  )
  await page.keyboard.press('r')
  await page.waitForFunction(
    (d) => document.querySelector('#hint').dataset.distance === d,
    initial,
    { timeout: 4000 },
  )
  assert.equal(await distance(), initial)
})
