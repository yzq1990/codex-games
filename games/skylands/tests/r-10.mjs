import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

test('战斗静音使用重绑键，弹窗内输入不会触发静音', async t=>{
  const cacheDir=await mkdtemp(join(tmpdir(),'skylands-r10-'))
  const server=await createServer({cacheDir,server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
  t.after(async()=>{await server.close();await rm(cacheDir,{recursive:true,force:true})})
  await server.listen()
  const browser=await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(10000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const url=server.resolvedUrls.local[0]
  const muted=()=>page.evaluate(()=>localStorage.getItem('skylands.mute')==='1')
  await page.goto(url)
  await page.click('[data-menu=settings]')
  await page.click('[data-panel=controls]')
  await page.click('[data-bind=KeyM]')
  await page.keyboard.press('n')
  assert.equal(await page.locator('[data-bind=KeyM]').innerText(),'N')
  await page.keyboard.press('Escape')
  await page.goto(url+'?trial=grove')
  await page.waitForSelector('#grove[data-phase=ready]')
  assert.equal(await muted(),false)
  await page.keyboard.press('m')
  assert.equal(await muted(),false,'旧键仍然触发静音')
  await page.keyboard.press('n')
  assert.equal(await muted(),true,'新键没有触发静音')
  await page.evaluate(()=>{
    const dialog=document.createElement('dialog')
    dialog.id='test-modal'
    dialog.append(document.createElement('input'))
    document.body.append(dialog)
    dialog.showModal()
  })
  await page.keyboard.press('n')
  assert.equal(await muted(),true,'弹窗输入触发静音')
  await page.evaluate(()=>document.querySelector('#test-modal').close())
  await page.keyboard.press('n')
  assert.equal(await muted(),false)
  assert.deepEqual(errors,[])
})
