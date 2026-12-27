import {join} from 'node:path'
import assert from 'node:assert/strict'
import {cpus, release, platform, arch, tmpdir} from 'node:os'
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises'
import test from 'node:test'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {world} from '../data/layers/index.ts'

const dir = 'reports/release/baseline'
const capture = process.env.SKY_BASELINE === '1'
const seconds = +(process.env.SKY_SECONDS ?? (capture ? 60 : .5))
const rounds = +(process.env.SKY_ROUNDS ?? 1)
const viewport = {width:1440, height:900}

test('正式分支三层往返、复位和落点首跳、读档及独立时钟实测', async t => {
  assert.ok(Number.isFinite(seconds) && seconds > 0)
  assert.ok(Number.isSafeInteger(rounds) && rounds > 0)
  if (capture) await mkdir(dir,{recursive:true})
  // Concurrent Vite servers must not publish optimised dependencies to one directory.
  let base = process.env.SKY_TEST_URL
  if (!base) {
    const cacheDir = await mkdtemp(join(tmpdir(),'skylands-vite-'))
    const server = await createServer({cacheDir,server:{host:'127.0.0.1', port:0, watch:null, hmr:false}})
    t.after(async () => {
      await server.close()
      await rm(cacheDir, {recursive:true,force:true})
    })
    await server.listen()
    base = server.resolvedUrls.local[0]
  }
  assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(base).hostname))
  const url = new URL('?trial',base).href
  const browser = await chromium.launch({channel:'chrome'})
  t.after(() => browser.close())
  const p = await browser.newPage({viewport,deviceScaleFactor:1.5})
  const errors = []
  p.on('pageerror', error => errors.push(error.message))
  const read = () => p.locator('#hint').evaluate(e => ({...e.dataset}))
  const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('skylands.save')))
  const report = {
    timestamp: new Date().toISOString(),
    os:[platform(),release(),arch()], cpu:cpus()[0]?.model,
    browser:browser.version(), viewport, deviceScaleFactor:1.5,
    native: [], accelerated: [], errors,
  }
  async function record() {
    if (!capture) return
    await writeFile(dir+'/real-frames.json',JSON.stringify(report,null,2)+'\n')
  }
  async function ground(layer,id) {
    await p.locator(`#hint[data-layer="${layer}"][data-state="接地"]`).waitFor({state:'attached',timeout:60000})
    const [x,,z] = world.layers[layer].anchors[id]
    const state = await read()
    assert.ok(Math.hypot(+state.x-x,+state.z-z)<.25,JSON.stringify({expected:{x,z},state}))
  }
  async function native(layer) {
    // No RAF wrapper in this document. Warm up separately and avoid Playwright
    // polling or screenshots in the sample interval.
    const sample = await p.evaluate(async ({seconds,layer}) => {
      const canvas = document.querySelector('#view canvas')
      const gl = canvas.getContext('webgl2')
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      const frame = () => new Promise(resolve=>requestAnimationFrame(resolve))
      const warmup = seconds>=10 ? 10000 : 250
      const start = await frame()
      let last = start
      while(last-start<warmup) last = await frame()
      const first = last, times=[]
      while (last-first<seconds*1000) {
        const tick = await frame()
        times.push(tick-last)
        last = tick
      }
      times.sort((a,b)=>a-b)
      const pct = f => +times[Math.ceil(times.length*f)-1].toFixed(2)
      return {
        layer, warmup, measuredMs:Math.round(last-first), ticks:times.length,
        fps:+(1000*times.length/(last-first)).toFixed(2),
        p50:pct(.5),p95:pct(.95),p99:pct(.99),maxMs:pct(1),
        css:[canvas.clientWidth,canvas.clientHeight],buffer:[canvas.width,canvas.height],
        gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown',
        pose:{...document.querySelector('#hint').dataset},
      }
    },{seconds,layer})
    report.native.push(sample)
    t.diagnostic('native '+ JSON.stringify(sample))
    if (capture) await p.screenshot({path:dir+'/'+layer+'.png'})
    assert.equal(sample.pose.layer,layer)
    assert.ok(sample.ticks>0 && sample.p95>0)
    await record()
  }
  async function jump(label) {
    const trace = await p.evaluate(async () => {
      const hint=document.querySelector('#hint')
      for (const event of ['keydown','keyup'])
        window.dispatchEvent(new KeyboardEvent(event,{code:'Space',key:' ',bubbles:true,cancelable:true}))
      const trace=[]
      for (let i=0;i<120;i++) {
        await new Promise(resolve=>requestAnimationFrame(resolve))
        const {state,elevation}=hint.dataset
        trace.push([state,+elevation])
        if (state==='接地' && trace.some(([s])=>s==='起跳')) break
      }
      return trace
    })
    assert.ok(trace.some(([state,height])=>state==='起跳' && height>.5),label+JSON.stringify(trace))
    assert.equal(trace.at(-1)[0],'接地',label)
    report.accelerated.push({label,trace})
  }
  async function walk(target) {
    await p.evaluate(async x => {
      const hint = document.querySelector('#hint')
      const sign = Math.sign(x - Number(hint.dataset.x))
      const code = sign === 1 ? 'KeyD' : 'KeyA'
      const key = type => window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}))
      key('keydown')
      try {
        for (let i=0;i<1500;i++) {
          await new Promise(resolve=>requestAnimationFrame(resolve))
          if ((+hint.dataset.x-x)*sign>=0) return
        }
        throw Error('blocked x='+x+' '+JSON.stringify(hint.dataset))
      } finally {
        key('keyup')
      }
    },target)
  }
  try {
    await p.goto(url)
    await ground('surface','meadow')
    const seedCamp=()=>p.evaluate(s=>localStorage.setItem('skylands.save',JSON.stringify(s)),{
    version:1,safeAnchor:{layer:'sky',id:'camp'},position:world.layers.sky.anchors.camp,
    yaw:0,openedChests:[],visitedRegions:['windward']
  })
    await seedCamp()
    await p.reload()
    await ground('sky','camp')
    await native('sky')
    // Full evidence mode samples all three levels under their native RAF.
    // These isolated profiles are discarded before the keyboard-only route.
    if (capture && seconds>=10) {
      for (const [layer,id] of [['surface','meadow'],['depths','grotto']]) {
        await p.evaluate(s=>localStorage.setItem('skylands.save',JSON.stringify(s)),{
          version:1,safeAnchor:{layer,id},position:world.layers[layer].anchors[id],
          yaw:0,visitedRegions:[],openedChests:[],
        })
        await p.reload()
        await ground(layer,id)
        await native(layer)
      }
      await seedCamp()
    }
    await p.addInitScript(()=>{
      const native = window.requestAnimationFrame.bind(window)
      let time=performance.now(), previous=-1
      window.requestAnimationFrame = fn => native(stamp=>{
        if (stamp !== previous) { time += 84; previous = stamp }
        fn(time)
      })
    })
    await p.reload()
    await ground('sky','camp')
    await walk(world.layers.sky.anchors.camp[0]+3)
    await p.keyboard.press('r')
    await p.waitForFunction(x=> Math.abs(+document.querySelector('#hint').dataset.x-x)<.2,world.layers.sky.anchors.camp[0])
    await ground('sky','camp')
    await jump('reset')
    const refs = new Map()
    for(let round=1;round<=rounds;round++) {
      for(const [x,layer,id] of [
        [world.layers.sky.anchors.drop[0]-1,'surface','meadow'],
        [39,'depths','grotto'],[29,'surface','trail'],[-39,'sky','updraftLanding'],
      ]) {
        await walk(x)
        await p.keyboard.press('e')
        await ground(layer,id)
        assert.deepEqual((await save()).safeAnchor,{layer,id})
        await jump(layer+'/'+id)
        const state = await read()
        const counts = ['colliders','geometries','textures'].map(k=>+state[k])
        assert.ok(counts.every(Number.isInteger) && counts[0]>0)
        if (!refs.has(id)) refs.set(id,counts)
        assert.deepEqual(counts,refs.get(id),'资源计数变化 '+id)
        report.accelerated.push({round,state})
        await record()
      }
    }
    const before = await save()
    await p.reload()
    await ground('sky','updraftLanding')
    await jump('reload')
    assert.deepEqual((await save()).safeAnchor,before.safeAnchor)
    assert.deepEqual(errors,[])
    if (capture) await p.screenshot({path:dir+'/reload.png'})
    report.success = true
    await record()
    t.diagnostic(JSON.stringify({rounds,acceleratedClock:'84ms',resources:Object.fromEntries(refs)}))
  } catch (error) {
    if (capture) {
      report.failure = String(error)
      await record()
      await p.screenshot({path:dir+'/failure.png'}).catch(()=>{})
    }
    throw error
  }
})
