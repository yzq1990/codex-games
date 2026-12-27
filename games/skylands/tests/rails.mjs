import { islands } from '../data/layers/index.ts'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const east = islands[2][0]
const url = process.argv[2] ?? 'http://localhost:5179/?trial'
const dir = 'reports/rails'
await mkdir(dir,{recursive:true})
const browser = await chromium.launch({channel:'chrome'})
const page = await browser.newPage({viewport:{width:1440,height:900}})
const errors = []
page.on('pageerror',e=>errors.push(e.message))

// Observe the HUD after every accelerated render frame. Synthetic key presses
// share a frame so diagonal movement never starts before the lateral input.
async function move(keys,goal) {
  const result = await page.evaluate(async ({keys,goal,east})=>{
    const hint = document.querySelector('#hint')
    const read = ()=>({x:+hint.dataset.x,z:+hint.dataset.z,state:hint.dataset.state})
    const start = read()
    const side = keys.includes('W') ? -1 : 1
    const direction = keys.includes('A') ? -1 : 1
    const send = (type,code)=>window.dispatchEvent(new KeyboardEvent(type,{
      code,key:code==='Space'?' ':code.slice(-1).toLowerCase(),bubbles:true,cancelable:true
    }))
    const codes = [...keys].map(key=>'Key'+key)
    let maxZ=0, jumped=false, landed=false
    codes.forEach(code=>send('keydown',code))
    try {
      for (let i=0;i<900;i++) {
        if (goal==='push' && i===8) {
          send('keydown','Space')
          send('keyup','Space')
        }
        await new Promise(resolve=>requestAnimationFrame(resolve))
        const p = read()
        maxZ = Math.max(maxZ,Math.abs(p.z))
        if (!(maxZ<1.5) || hint.dataset.layer!=='sky' || p.state==='坠落' || Math.abs(p.x-start.x)>east+1)
          throw Error(JSON.stringify({keys,goal,start,p,maxZ}))
        if (p.state==='起跳') jumped=true
        if (jumped && p.state==='接地') landed=true
        if (goal==='push') {
          if (i<27) continue
          if (!landed || side*p.z<0.4 || Math.abs(p.x-start.x)>0.5)
            throw Error('未完成栏边跳跃 '+JSON.stringify({keys,start,p,jumped,landed}))
        } else if (goal==='center') {
          if (Math.abs(p.z)>0.26) continue
        } else {
          if (goal==='edge' && side*p.z<0.4) throw Error('未沿围栏移动')
          const target = goal==='edge' ? start.x+direction*2 : goal
          if ((p.x-target)*direction<0) continue
          if (Math.abs(p.x-target)>0.6) throw Error('偏离目标 '+JSON.stringify(p))
        }
        return {keys,goal,start,p,maxZ,jumped,landed}
      }
      throw Error('移动超时 '+JSON.stringify({keys,goal,start,end:read()}))
    } finally {
      codes.forEach(code=>send('keyup',code))
    }
  },{keys,goal,east})
  console.log(JSON.stringify(result))
}

async function bridge(x,forward) {
  await move(forward,x)
  for (const side of ['W','S']) {
    await move(side,'push')
    await page.screenshot({path:dir+'/'+forward+'-'+x+'-'+side+'.png'})
    await move(side+forward,'edge')
    await move(side==='W'?'S':'W','center')
  }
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
  await page.locator('#hint[data-layer="sky"][data-state="接地"]').waitFor()
  const start = await page.locator('#hint').evaluate(el=>({...el.dataset}))
  assert.ok(Math.hypot(+start.x+east,+start.z)<0.2)
  await bridge(-east/2,'D')
  await bridge(east/2,'D')
  await move('D',east)
  await bridge(east/2,'A')
  await bridge(-east/2,'A')
  await move('A',-east)
  assert.deepEqual(errors,[])
} catch (error) {
  console.error(error)
  await page.screenshot({path:dir+'/failure.png'})
  throw error
} finally {
  await browser.close()
}
