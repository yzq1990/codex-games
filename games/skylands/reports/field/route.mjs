import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { world } from '../../data/layers/index.ts'
import { sites, routes } from '../../data/entities/field.ts'
const server = await createServer({
  server: { host: '127.0.0.1', hmr: false, watch: null, port: 0 },
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const errors = []
p.on('console',msg=>{if(msg.type()==='error'&&/shader|GLSL|WebGL/i.test(msg.text()))errors.push(msg.text())})
p.on('pageerror', (e) => errors.push(e.message))
p.setDefaultTimeout(5500)
const snap = (label) =>
  p.screenshot({ path: 'reports/field/' + label + '.png' })
const read = () =>
  p.evaluate(() => JSON.parse(localStorage.getItem('skylands.save')))
const key = (k) => p.keyboard.press(k)
const ready = (layer) =>
  p
    .locator('#hint[data-layer="' + layer + '"][data-state=接地]')
    .waitFor({ state: 'attached' })
const move = (axis, n) =>
  p.evaluate(
    async ([axis, n]) => {
      const hint = document.querySelector('#hint')
      const sign = Math.sign(n - Number(hint.dataset[axis]))
      if (Math.abs(n - Number(hint.dataset[axis])) < 0.5) return
      const code =
        axis === 'x'
          ? sign === 1
            ? 'KeyD'
            : 'KeyA'
          : sign === 1
            ? 'KeyS'
            : 'KeyW'
      const send = (type) =>
        window.dispatchEvent(
          new KeyboardEvent(type, { code, bubbles: true, cancelable: true }),
        )
      send('keydown')
      try {
        for (let i = 0; i < 1300; i++) {
          await new Promise(requestAnimationFrame)
          if ((+hint.dataset[axis] - n) * sign >= -0.35) return
        }
        throw Error('blocked ' + axis + ' ' + n + JSON.stringify(hint.dataset))
      } finally {
        send('keyup')
      }
    },
    [axis, n],
  )
const warp = async (id) => {
  await key('m')
  await p.click('[data-warp=' + id + ']')
  const r = routes.find((r) => r.id === id)
  await ready(r.layer)
  await p.waitForFunction(
    (r) =>
      Math.hypot(
        +document.querySelector('#hint').dataset.x - r.x,
        +document.querySelector('#hint').dataset.z - r.z,
      ) < 1,
    r,
  )
  console.log('warp', id)
}
const wait = async (hour) => {
  await key('m')
  await p.click('[data-hour="' + hour + '"]')
}
const talk = async (id, ...labels) => {
  const site = sites.find((t) => t.id === id)
  await p.locator('#prompt').filter({ hasText: site.name }).waitFor()
  await key('e')
  await p.locator('#field-dialog').waitFor()
  for (const label of labels)
    await p.locator('.talk button').filter({ hasText: label }).click()
  console.log(id, await p.locator('#field-dialog .talk').innerText())
  await key('Escape')
  await p.locator('#field-dialog').waitFor({ state: 'hidden' })
}
try {
  await p.addInitScript(() => {
    const native = requestAnimationFrame.bind(window)
    let time = performance.now(),
      previous = -1
    window.requestAnimationFrame = (fn) =>
      native((stamp) => {
        if (stamp !== previous) {
          time += 84
          previous = stamp
        }
        fn(time)
      })
  })
  await p.goto(server.resolvedUrls.local[0] + '?trial')
  await ready('sky')
  await key('m')
  assert.ok(await p.locator('[data-warp=market]').isDisabled())
  await p.click('[data-zoom]')
  await snap('islands')
  await key('Escape')
  const cx = world.layers.sky.anchors.camp[0]
  await move('z', -33)
  await snap('palace')
  await talk('main', '领取')
  await move('x', cx - 34)
  await move('z', -52)
  await talk('crane', '接过')
  await move('z', -71)
  await wait(20)
  await snap('night')
  await talk('moonHall', '采集')
  await move('x', cx + 34)
  await wait(8)
  await talk('star', '观日')
  await move('z', -54)
  await talk('phoenix', '北方', '南方')
  await move('z', -35)
  await talk('oracle', '推演')
  await move('x', cx)
  await move('z', -71)
  await talk('north', '四象')
  await warp('camp')
  await move('x', world.layers.sky.anchors.drop[0] - 1)
  await key('e')
  await ready('surface')
  await move('z', -49)
  await wait(14)
  await snap('rain')
  await move('x', -46)
  await talk('smith', '接下')
  await move('x', -22)
  await talk('healer', '护心')
  await warp('market')
  await move('z', -81)
  await talk('child', '答应')
  await move('z', -141)
  await warp('summit')
  await snap('summit')
  await talk('master', '呈上', '行拜师礼', '静修')
  await move('z', -81)
  await snap('descent')
  await warp('meadow')
  await move('x', 39)
  await key('e')
  await ready('depths')
  await warp('grotto')
  await move('x', -22)
  await talk('miner', '借用')
  await move('x', -14)
  await move('z', -12)
  await talk('vein1', '采集')
  await move('x', 14)
  await talk('vein2', '采集')
  await move('x', 0)
  await move('z', -22.8)
  await snap('ruin')
  await talk('ruin', '先铁', '先铜')
  await move('z', -42)
  await snap('cave')
  await talk('cave', '取下')
  await warp('market')
  await move('x', -46)
  await talk('smith', '交付')
  await warp('market')
  await move('z', -81)
  await talk('child', '交出')
  await warp('camp')
  await move('z', -35)
  await move('x', cx - 32)
  await talk('forge', '引天火')
  await p.reload()
  await ready('sky')
  await key('c')
  await snap('perks')
  const save = await read()
  console.log(save)
  for (const id of [
    'main',
    'oracle',
    'phoenix',
    'crane',
    'moonHall',
    'star',
    'north',
    'master',
    'trained',
    'letterSent',
    'miner',
    'vein1',
    'vein2',
    'ruin',
    'cave',
    'child',
    'smith',
    'healer',
    'forge',
  ])
    assert.ok(save.campaign.includes(id), id)
  assert.equal(save.collection.stones, 280)
  assert.equal(save.collection.shards, 10)
  assert.deepEqual(errors, [])
  console.log('PASS')
} catch (e) {
  await snap('blocked')
  console.log(
    errors,
    await p.locator('body').innerText(),
    await p.locator('#hint').evaluate((el) => ({ ...el.dataset })),
  )
  throw e
} finally {
  await browser.close()
  await server.close()
}
