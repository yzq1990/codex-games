import {tmpdir} from 'node:os'
import {mkdtemp, rm} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'

test('探索暂停隔离输入、Esc 分层返回主菜单、剧情进度可继续', async t => {
  // Concurrent Vite servers must not publish optimised dependencies to one directory.
  const cacheDir = await mkdtemp(join(tmpdir(),'skylands-vite-'))
  const server = await createServer({cacheDir,server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
  t.after(async () => {
    await server.close()
    await rm(cacheDir, {recursive:true,force:true})
  })
  await server.listen()
  const browser = await chromium.launch({channel:'chrome'})
  t.after(() => browser.close())
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const menu = page.locator('#pause-menu')
  const journal = page.locator('#journal[open]')
  const ready = page.locator('#hint[data-state="接地"]')
  const read = () => page.locator('#hint').evaluate(el => [el.dataset.layer, el.dataset.x, el.dataset.z])
  const progress = () => page.locator('#quest').filter({hasText:'失踪的商队'}).waitFor()
  await page.goto(server.resolvedUrls.local[0]+'?trial')
  await ready.waitFor({state:'attached'})
  const start = await read()
  await page.keyboard.press('Escape')
  await menu.waitFor()
  await page.keyboard.down('w')
  await page.evaluate(async () => {
    for (let i=0;i<20;i++) await new Promise(resolve=>requestAnimationFrame(resolve))
  })
  assert.deepEqual(await read(),start)
  await page.keyboard.up('w')
  await page.keyboard.press('Escape')
  await menu.waitFor({state:'hidden'})
  await page.keyboard.press('e')
  await journal.waitFor()
  await page.keyboard.press('Escape')
  await journal.waitFor({state:'hidden'})
  assert.equal(await menu.isVisible(),false)
  await page.keyboard.press('e')
  await journal.waitFor()
  await page.keyboard.press('Enter')
  await progress()
  await page.keyboard.press('Escape')
  await menu.locator('[data-menu=home]').click()
  await page.locator('#title-screen [data-menu=play]').click()
  await ready.waitFor({state:'attached'})
  await progress()
  assert.deepEqual(errors,[])
})
