import {tmpdir} from 'node:os'
import {mkdtemp,rm} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'

test('标题实景创建、调小动效、窗口缩放、卸载与重新创建', async t => {
  const cacheDir = await mkdtemp(join(tmpdir(),'skylands-vite-'))
  const server = await createServer({cacheDir,server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
  t.after(async () => {
    await server.close()
    await rm(cacheDir,{recursive:true,force:true})
  })
  await server.listen()
  const browser = await chromium.launch({channel:'chrome'})
  t.after(() => browser.close())
  const page = await browser.newPage({viewport:{width:1280,height:720}})
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const url = server.resolvedUrls.local[0]
  const external = []
  await page.route('**/*', route=>{
    const request = route.request().url()
    if (new URL(request).origin === new URL(url).origin) return route.continue()
    external.push(request)
    return route.abort()
  })
  await page.route(url, route=>route.fulfill({
    contentType:'text/html',
    body:'<!doctype html><style>body{margin:0}#host{width:100vw;height:100vh}</style><div id="host"></div>',
  }))
  await page.goto(url)
  async function create(reduced) {
    const api = await page.evaluate(async reduced => {
      const {createPanorama} = await import('/src/art/panorama.ts')
      const pano = createPanorama(document.querySelector('#host'), reduced)
      window.qaPano = pano
      return [typeof pano.setReduced,typeof pano.dispose]
    },reduced)
    assert.deepEqual(api,['function','function'])
    assert.equal(await page.locator('#host canvas').count(),1)
  }
  async function check(width,height,label) {
    await page.waitForFunction(({width,height})=>{
      const c = document.querySelector('#host canvas')
      return c && c.clientWidth===width && c.clientHeight===height &&
        Math.abs(c.width/c.height-width/height)<.02
    }, {width,height}, {timeout:5000})
    const surface = page.locator('#host canvas')
    assert.ok(await surface.evaluate(c=>!!c.getContext('webgl2')))
    // Sample the composited screenshot so this also works for a paused frame
    // when the GL drawing buffer is not preserved after presentation.
    const data = await surface.screenshot(process.env.SKY_BASELINE==='1'
      ? {path:'reports/release/baseline/panorama-'+label+'.png'} : {})
    const colors = await page.evaluate(async image => {
      const source = await createImageBitmap(new Blob([Uint8Array.from(atob(image),c=>c.charCodeAt(0))],{type:'image/png'}))
      const c = new OffscreenCanvas(80,45).getContext('2d')
      c.drawImage(source,0,0,80,45)
      source.close()
      const pixels = c.getImageData(0,0,80,45).data
      const tones = new Set()
      for(let i=0;i<pixels.length;i+=4)
        tones.add([pixels[i]>>3,pixels[i+1]>>3,pixels[i+2]>>3].join('/'))
      return tones.size
    },data.toString('base64'))
    assert.ok(colors>15,'标题场景为空白或无层次')
    t.diagnostic(JSON.stringify({label,width,height,colors}))
  }
  async function dispose() {
    await page.evaluate(async () => {
      window.qaPano.dispose()
      for (let i=0;i<3;i++) await new Promise(resolve => requestAnimationFrame(resolve))
    })
    assert.equal(await page.locator('canvas').count(),0)
  }
  await create(false)
  await check(1280,720,'normal')
  await page.evaluate(()=>window.qaPano.setReduced(true))
  await page.setViewportSize({width:900,height:600})
  await check(900,600,'reduced')
  await dispose()
  await create(true)
  await page.evaluate(()=>window.qaPano.setReduced(false))
  await check(900,600,'reopened')
  await dispose()
  assert.deepEqual(external,[])
  assert.deepEqual(errors,[])
})
