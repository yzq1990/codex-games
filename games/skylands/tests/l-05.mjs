import test from 'node:test'
import assert from 'node:assert/strict'
import { stickAxes } from '../src/systems/liftLook.ts'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
test('手柄右摇杆、双轴摇杆与中心死区', () => {
  assert.deepEqual(stickAxes([1, 1, 0.09, -0.1]), [0, 0])
  assert.deepEqual(stickAxes([0, 0, 1, 0]), [1, 0])
  assert.ok(Math.abs(Math.hypot(...stickAxes([-1, 1])) - 1) < 1e-6)
})
test('关隘直达不残留升降控件，旧环视控制器仍可旋转一周、松开停转并复位', async (t) => {
  const server = await createServer({ server: { port: 0 } })
  t.after(() => server.close())
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.addInitScript(() => {
    window.axes = [0, 0, 0, 0]
    Object.defineProperty(navigator, 'getGamepads', {
      value: () => [{ axes: window.axes }],
    })
    let time = performance.now()
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (cb) => raf(() => cb((time += 84)))
  })
  await page.goto(server.resolvedUrls.local[0] + '?trial=lift')
  const stick = page.locator('#lift-stick')
  await page.waitForSelector('#hint[data-layer="sky"]')
  assert.ok(await stick.isHidden())
  await page.keyboard.press('e')
  await page.waitForSelector('#hint[data-layer="surface"][data-state="接地"]')
  assert.ok(await stick.isHidden())
  assert.equal(await page.locator('#hint').getAttribute('data-yaw'), '0.0000')
  assert.deepEqual(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('skylands.save')).safeAnchor),{layer:'surface',id:'meadow'})
  const angles = await page.evaluate(async () => {
    const {liftLook}=await import('/src/systems/liftLook.ts')
    const control=liftLook(document.querySelector('#view canvas'))
    control.show()
    window.axes=[0,0,1,0]
    for(let i=0;i<180;i++)control.step(1/60)
    const spun=control.step(1/60).yaw
    window.axes=[0,0,0,0]
    const stop=control.step(1).yaw
    control.hide()
    control.show()
    const reset=control.step(1/60).yaw
    control.dispose()
    return [spun,stop,reset]
  })
  assert.ok(angles[0]>Math.PI*2)
  assert.equal(angles[0],angles[1])
  assert.equal(angles[2],0)
  assert.ok(await stick.isHidden())
})
