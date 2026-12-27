import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'

test('与老人交谈后确认接取、刷新恢复、四个面板可打开退出',async t=>{
  const server = await createServer({server:{host:'127.0.0.1',port:0}})
  t.after(()=>server.close())
  await server.listen()
  const browser = await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', e=>errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0]+'?trial')
  await page.locator('#hint[data-state="接地"]').waitFor()
  const quest = page.locator('#quest')
  const open = page.locator('#journal[open]')
  await quest.filter({hasText:'初入江湖'}).waitFor()
  await page.keyboard.press('e')
  await open.waitFor()
  assert.ok((await open.innerText()).trim())
  await page.keyboard.press('Enter')
  await open.waitFor({state:'hidden'})
  await quest.filter({hasText:'失踪的商队'}).waitFor()
  await page.reload()
  await quest.filter({hasText:'失踪的商队'}).waitFor()
  const panels = new Set()
  for (const key of ['j','b','c','k']) {
    await page.keyboard.press(key)
    await open.waitFor()
    const text = (await open.innerText()).trim()
    assert.ok(text)
    panels.add(text)
    await page.keyboard.press('Escape')
    await open.waitFor({state:'hidden'})
  }
  assert.equal(panels.size,4)
  assert.deepEqual(errors,[])
})
