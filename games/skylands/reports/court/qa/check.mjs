import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const base = process.argv[2] || 'http://localhost:5300/?trial'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
console.log(browser.version(), base,'accelerated RAF, no jump. W to rear, D to eastern row, S back.')
async function run(layer,width,height) {
  const page = await browser.newPage({viewport:{width,height}})
  const prefix = layer+'-'+width+'-'
  let x = -244
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(layer=>{
    const raf=requestAnimationFrame.bind(window)
    let t=performance.now(),last=-1
    window.requestAnimationFrame=f=>raf(now=>{if(last!==now){last=now;t+=84}f(t)})
  },layer)
  async function walk(key,target) {
    await page.evaluate(async([k,target])=>{
      const send=type=>window.dispatchEvent(new KeyboardEvent(type,{code:'Key'+k,key:k.toLowerCase(),bubbles:true}))
      send('keydown')
      try {
        for(let i=0;i<180;i++) {
          await new Promise(requestAnimationFrame)
          const data=document.querySelector('#hint').dataset
          if ((+data[k==='D'?'x':'z']-target)*(k==='W'?-1:1)>=0) return
        }
        throw Error('stuck '+k+' '+target)
      } finally {send('keyup')}
    },[key,target])
  }
  async function shot(name,z) {
    await page.waitForTimeout(170)
    const data = await page.locator('#hint').evaluate(el=>({...el.dataset}))
    console.log(prefix+name,JSON.stringify(data))
    await page.screenshot({path:fileURLToPath(new URL(prefix+name+'.png',import.meta.url))})
    if(z===undefined)return
    assert.equal(data.layer,layer)
    assert.equal(data.state,'接地')
    assert.ok(Math.abs(data.x-x)<0.6 && Math.abs(data.z-z)<0.6,prefix+name)
  }
  try {
    await page.goto(base)
    await page.locator('#hint[data-layer="'+layer+'"][data-state="接地"]').waitFor({timeout:8000})
    await shot('camp',0)
    for (const [name,z] of [['entry',-7],['court',-15],['gate',-23],['main',-35],['exit',-47],['yard',-55],['approach',-63],['rear',-73]]) {
      await walk('W',z+0.2)
      await shot(name,z)
    }
    for (const [name,tx] of [['rear-side',-230],['east-hall',-210]]) {
      x=tx
      await walk('D',x-0.2)
      await shot(name,-73)
    }
    for (const [name,z] of [['east-path',-64],['east-3',-54],['east-mid',-44],['east-2',-35],['east-front',-25],['east-1',-16],['east-exit',-7],['road',0]]) {
      await walk('S',z-0.2)
      await shot(name,z)
    }
  } catch(e) {
    await shot('failure')
    throw e
  } finally {await page.close()}
}
try {
  const results=await Promise.allSettled([[1440,900],[960,640]].map(([width,height])=>run('sky',width,height)))
  for(const r of results)if(r.status==='rejected')errors.push(String(r.reason))
  assert.deepEqual(errors,[])
} finally {await browser.close()}
