import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const base = process.argv[2] || 'http://localhost:5298/?trial'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
console.log(browser.version(), base,'accelerated RAF, no jump. W across, S back. Surface first A to x=-54.')
async function run(layer,width,height) {
  const page = await browser.newPage({viewport:{width,height}})
  const prefix = layer+'-'+width+'-'
  const x = layer==='sky' ? -244 : -54
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(layer=>{
    if (layer==='surface') localStorage.setItem('skylands.save',JSON.stringify({
      version:1,safeAnchor:{layer,id:'meadow'},position:[-34,0,0],yaw:0,openedChests:[],visitedRegions:[]
    }))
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
          if ((+data[k==='A'?'x':'z']-target)*(k==='S'?1:-1)>=0) return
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
    if(layer==='surface') await walk('A',-53.8)
    for(const [name,z] of [['view',-15],['stairs',-22],['gate',-25],['center',-35],['beyond',-37],['exit',-45],['far',-51],['back',0]]) {
      await walk(name==='back'?'S':'W',z)
      await shot(name,z)
    }
  } catch(e) {
    await shot('failure')
    throw e
  } finally {await page.close()}
}
try {
  for(const [width,height] of [[1440,900],[960,640]]) {
    const results=await Promise.allSettled(['sky','surface'].map(layer=>run(layer,width,height)))
    for(const r of results)if(r.status==='rejected')errors.push(String(r.reason))
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}
