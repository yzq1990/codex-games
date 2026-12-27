import { islands } from '../data/layers/index.ts'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const east = islands[2][0]
const url = process.argv[2] ?? 'http://localhost:5179/?trial'
const rounds = Number(process.env.ROUNDS ?? 1)
assert.ok(Number.isSafeInteger(rounds) && rounds > 0)
let round = 1
const baseline = new Map()
const dir = 'reports/journey'
await mkdir(dir,{recursive:true})
const browser = await chromium.launch({channel:'chrome'})
const page = await browser.newPage({viewport:{width:1440,height:900}})
const errors = []
page.on('pageerror', e=>errors.push(e.message))
page.setDefaultTimeout(15000)

async function capture(name,layer,x,z,tolerance=0.3) {
  await page.locator(`#hint[data-layer="${layer}"][data-state="接地"]`).waitFor()
  // Allow the renderer to publish resource counts after scene replacement.
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  const state = await page.locator('#hint').evaluate(el=>({...el.dataset}))
  console.log(round,name,JSON.stringify(state))
  if (round===1) await page.screenshot({path:`${dir}/${name}.png`})
  assert.equal(state.layer,layer)
  assert.ok(Math.hypot(state.x-x,state.z-z)<tolerance,`${name} 未到达 (${x},${z})`)
  const counts = {}
  for (const field of ['colliders','geometries','textures']) {
    assert.ok(Number.isInteger(+state[field]) && +state[field]>=0,field)
    counts[field] = +state[field]
  }
  if (!baseline.has(layer)) baseline.set(layer,counts)
  const reference = baseline.get(layer)
  // A fresh renderer at the return gate may not yet have uploaded offscreen meshes.
  if (name==='reload') {
    assert.ok(counts.geometries<=reference.geometries,'刷新后几何体计数增加')
    assert.equal(counts.colliders,reference.colliders)
    assert.equal(counts.textures,reference.textures)
  } else {
    assert.deepEqual(counts,reference,layer+' 资源计数变化')
  }
}

// Dispatch both keys in the same event-loop turn and stop on the first
// crossing. Only read public HUD values, never modify player coordinates.
async function walk(keys,target) {
  await page.evaluate(async ({keys,target})=>{
    const hint = document.querySelector('#hint')
    const axis = keys==='W' ? 'z' : 'x'
    const direction = keys==='W' || keys.includes('A') ? -1 : 1
    function send(type) {
      for (const letter of keys) {
        window.dispatchEvent(new KeyboardEvent(type,{code:'Key'+letter,key:letter.toLowerCase(),bubbles:true,cancelable:true}))
      }
    }
    send('keydown')
    try {
      for (let frame=0; frame<900; frame++) {
        await new Promise(resolve=>requestAnimationFrame(resolve))
        if ((+hint.dataset[axis]-target)*direction>=0) return
      }
      throw Error(`未到达 ${axis}=${target}: ${JSON.stringify(hint.dataset)}`)
    } finally {
      send('keyup')
    }
  },{keys,target})
}

try {
  console.log(browser.version(),url,'1440x900, accelerated RAF, 5 physics steps/frame')
  await page.addInitScript(()=>{
    const raf = window.requestAnimationFrame.bind(window)
    let time = performance.now(), previous = -1
    window.requestAnimationFrame = callback=>raf(timestamp=>{
      if (timestamp!==previous) {
        previous = timestamp
        time += 84
      }
      callback(time)
    })
  })
  await page.goto(url)
  await capture('01-camp','sky',-east,0)
  await walk('D',-0.2)
  await capture('02-ridge','sky',0,0,1.5)
  await walk('D',east-1)
  for (;round<=rounds;round++) {
    if (round>1) await walk('D',east-1)
    await capture('03-drop','sky',east,0,2.8)
    await page.keyboard.press('e')
    await capture('04-meadow','surface',-34,0)
    await walk('D',39)
    await capture('05-cave-mouth','surface',40,0,2.8)
    await page.keyboard.press('e')
    await capture('06-grotto','depths',-30,0)
    await walk('D',29)
    await capture('07-exit','depths',30,0,2.8)
    await page.keyboard.press('e')
    await capture('08-trail','surface',34,0)
    await walk('A',-39)
    await capture('09-updraft','surface',-40,0,2.8)
    await page.keyboard.press('e')
    await capture('10-return','sky',east-6,0)
    console.log('round',round,'ok')
  }
  await page.reload()
  await capture('reload','sky',east-6,0)
  assert.deepEqual(errors,[])
} catch (error) {
  console.error(errors,await page.evaluate(()=>({...document.querySelector('#hint')?.dataset})))
  await page.screenshot({path:dir+'/failure.png'})
  throw error
} finally {
  await browser.close()
}
