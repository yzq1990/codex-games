import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const base=process.argv[2] || 'http://localhost:5301/?trial'
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
console.log(browser.version(),base,'real time, isolated profiles, keyboard only')
async function run(width,height){
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    if(!localStorage.getItem('skylands.save'))localStorage.setItem('skylands.save',JSON.stringify({version:1,safeAnchor:{layer:'sky',id:'updraftLanding'},position:[238,0,0],yaw:0,openedChests:[],visitedRegions:[]}))
  })
  const read=()=>page.evaluate(()=>({hud:{...document.querySelector('#hint').dataset},anchor:JSON.parse(localStorage.getItem('skylands.save')).safeAnchor}))
  async function shot(name){
    const info=await read()
    console.log(width,name,JSON.stringify(info))
    await page.screenshot({path:fileURLToPath(new URL(width+'-'+name+'.png',import.meta.url))})
    return info
  }
  async function ride(down){
    const label=down?'down':'up', state=down?'下降中':'上升中', dest=down?'surface':'sky', key=down?'d':'a'
    const target=down?244:-40
    await page.keyboard.down(key)
    try{await page.waitForFunction(({target,down})=>(+document.querySelector('#hint').dataset.x-target)*(down?1:-1)>=-.18,{target,down})}
    finally{await page.keyboard.up(key)}
    const start=await shot(label+'-start')
    assert.ok(Math.abs(start.hud.x-target)<1)
    await page.evaluate(state=>{
      const element=document.querySelector('#hint')
      const saved=localStorage.getItem('skylands.save')
      const log=window.rideLog=[]
      const observer=new MutationObserver(()=>{
        const data=element.dataset
        if(data.state===state&&data.altitude!==undefined)log.push({alt:+data.altitude,t:performance.now(),same:localStorage.getItem('skylands.save')===saved})
        else if(log.length)observer.disconnect()
      })
      observer.observe(element,{attributes:true})
    },state)
    const begin=Date.now()
    await page.keyboard.press('e')
    await page.waitForFunction(s=>document.querySelector('#hint').dataset.state===s,state)
    for(const h of (down?[95,75,50,25,5]:[5,25,50,75,95])){
      await page.waitForFunction(({h,down})=>(+document.querySelector('#hint').dataset.altitude-h)*(down?-1:1)>=0,{h,down},{timeout:25000})
      const mid=await shot(label+'-'+h)
      assert.equal(mid.hud.state,state)
      assert.deepEqual(mid.anchor,start.anchor)
      if(h===75||h===25){
        for(const key of ['e','e','e','r','Space','w','ArrowLeft'])await page.keyboard.press(key)
        console.log(width,label,h,'attempted E E E R Space W Left')
      }
    }
    await page.locator('#hint[data-layer="'+dest+'"][data-state="接地"]').waitFor({timeout:30000})
    const seconds=(Date.now()-begin)/1000
    const arrival=await shot(label+'-land')
    const log=await page.evaluate(()=>window.rideLog)
    const heights=log.map(p=>p.alt)
    const early=log.filter(p=>!p.same)
    console.log(width,label,{seconds,samples:log.length,early:early.length,low:Math.min(...heights),high:Math.max(...heights)})
    assert.ok(log.length>10)
    assert.equal(early.length,0)
    assert.ok(heights.every((v,i)=>v>=0&&v<=100&&(!i||(v-heights[i-1])*(down?-1:1)>=0)))
    assert.deepEqual(arrival.anchor,{layer:dest,id:down?'meadow':'updraftLanding'})
    assert.ok(Math.abs(+arrival.hud.x-(down?-34:238))<.4&&Math.abs(+arrival.hud.z)<.4)
    assert.ok(Math.abs(+arrival.hud.yaw)<.01)
    await page.reload()
    await page.locator('#hint[data-layer="'+dest+'"][data-state="接地"]').waitFor()
    const restored=await read()
    assert.deepEqual(restored.anchor,arrival.anchor)
    assert.equal(restored.hud.x,arrival.hud.x)
    console.log(width,label,'reload',JSON.stringify(restored))
  }
  try{
    await page.goto(base)
    await page.locator('#hint[data-layer="sky"][data-state="接地"]').waitFor()
    await ride(true)
    await ride(false)
  }catch(e){await shot('failure');throw e}finally{await page.close()}
}
try{
  const results=await Promise.allSettled([[1440,900],[960,640]].map(([w,h])=>run(w,h)))
  for(const result of results)if(result.status==='rejected')errors.push(String(result.reason))
  assert.deepEqual(errors,[])
}finally{await browser.close()}
