import {tmpdir} from 'node:os'
import {mkdtemp, rm} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'

test('标题进入设置，键盘调节配乐，Esc 关闭并刷新保持', async t => {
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
  const page = await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  const menu = page.locator('#title-screen')
  const settings = page.locator('#settings')
  const music = settings.locator('[name=music]')
  await menu.waitFor()
  await menu.locator('[data-menu=settings]').click()
  await settings.waitFor()
  assert.equal(await music.getAttribute('type'),'range')
  assert.equal(+(await music.getAttribute('min') ?? '0'),0)
  assert.equal(+(await music.getAttribute('max') ?? '100'),100)
  const initial = Number(await music.inputValue())
  const expected = initial > 50 ? 0 : 100
  await music.press(expected ? 'End' : 'Home')
  assert.equal(Number(await music.inputValue()),expected)
  await page.keyboard.press('Escape')
  await settings.waitFor({state:'hidden'})
  assert.ok(await menu.isVisible())
  await page.reload()
  await menu.locator('[data-menu=settings]').click()
  await music.waitFor()
  assert.equal(Number(await music.inputValue()),expected)
  assert.deepEqual(errors,[])
})
