import {tmpdir} from 'node:os'
import {mkdtemp, rm} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'

test('从标题选择空二档，接取后刷新保留，第一槽文件字节不变', async t => {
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
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('#title-screen').waitFor()
  const original = JSON.stringify({
    version:1,safeAnchor:{layer:'surface',id:'meadow'},position:[-34,0,0],yaw:0,
    openedChests:[],visitedRegions:['pine-clearing'],events:['elder','jade1'],
  },null,2)
  await page.evaluate(raw => localStorage.setItem('skylands.save',raw),original)
  await page.reload()
  await page.locator('#title-screen [data-menu=slots]').click()
  await page.locator('#profiles [data-slot="2"] [data-profile=play]').click()
  const camp = page.locator('#hint[data-layer=surface][data-state="接地"]')
  const quest = page.locator('#quest')
  await camp.waitFor({state:'attached'})
  await quest.filter({hasText:'初入江湖'}).waitFor()
  await page.keyboard.press('e')
  await page.locator('#journal[open]').waitFor()
  await page.keyboard.press('Enter')
  await quest.filter({hasText:'失踪的商队'}).waitFor()
  await page.reload()
  await camp.waitFor({state:'attached'})
  await quest.filter({hasText:'失踪的商队'}).waitFor()
  assert.equal(await page.evaluate(()=>localStorage.getItem('skylands.save')),original)
  assert.deepEqual(errors,[])
})
