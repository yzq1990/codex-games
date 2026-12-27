import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'

test('十轮并发启动、渲染及销毁', async t => {
  const server = await createServer({server:{host:'127.0.0.1',port:0}})
  t.after(() => server.close())
  await server.listen()
  const browser = await chromium.launch({channel:'chrome'})
  t.after(() => browser.close())
  const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2})
  console.log(browser.version(), '1440x900 @2')
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const url = server.resolvedUrls.local[0]
  await page.route(url, route => route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
  await page.goto(url)
  const rows = await page.evaluate(async () => {
    const {createEngine} = await import('/src/core/index.ts')
    const host = document.createElement('div')
    host.style.cssText = 'width:640px;height:360px'
    document.body.replaceChildren(host)
    const active = []
    for (const target of [window, document]) {
      for (const name of ['addEventListener','removeEventListener']) {
        const original = target[name]
        target[name] = function(type, fn, opts) {
          const capture = typeof opts === 'boolean' ? opts : !!opts?.capture
          const i = active.findIndex(a => a.target === target && a.fn === fn && a.type === type && a.capture === capture)
          if (name === 'addEventListener' && i < 0 && fn) {
            const entry = {target,type,fn,capture}
            active.push(entry)
            opts?.signal?.addEventListener('abort', () => {
              if (active.includes(entry)) active.splice(active.indexOf(entry),1)
            })
          } else if (name === 'removeEventListener' && i >= 0) active.splice(i,1)
          return original.apply(this, arguments)
        }
      }
    }
    const tick = () => new Promise(resolve => requestAnimationFrame(resolve))
    const rows = []
    let previous
    for (let i=0;i<10;i++) {
      const [a,b] = await Promise.all([createEngine(host),createEngine(host)])
      if (a !== b || a.physics !== b.physics || a.physics === previous) throw Error('物理世界生命周期错误')
      previous = a.physics
      if (host.querySelectorAll('canvas').length !== 1 || !host.contains(a.renderer.domElement)) throw Error('画布错误')
      if (a.renderer.getPixelRatio() > 1.5) throw Error('像素比超限')
      const first = a.renderer.info.render.frame
      await tick()
      await tick()
      if (a.renderer.info.render.frame <= first) throw Error('未持续渲染')
      a.dispose()
      a.dispose()
      const frame = a.renderer.info.render.frame
      await tick()
      await tick()
      rows.push({canvas:host.querySelectorAll('canvas').length, listeners:active.map(a=>a.type),
        frames:a.renderer.info.render.frame-frame, memory:{...a.renderer.info.memory}})
    }
    return rows
  })
  console.table(rows)
  for (const row of rows) {
    assert.equal(row.canvas,0)
    assert.deepEqual(row.listeners,[])
    assert.equal(row.frames,0)
    assert.deepEqual(row.memory,rows[0].memory)
  }
  assert.deepEqual(errors,[])
})
