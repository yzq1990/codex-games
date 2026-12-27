import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const base=process.argv[2] || 'http://localhost:5305/?trial=lift'
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
console.log(browser.version(),base,'real time, isolated profiles, keyboard + mouse joystick')
async function run(width,height){
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>errors.push(e.message))
  const stick=page.locator('#lift-stick')
  const read=()=>page.evaluate(()=>({hud:{...document.querySelector('#hint').dataset},anchor:JSON.parse(sessionStorage.getItem('skylands.save'))?.safeAnchor}))
  async function shot(name){
    const info=await read()
    console.log(width,name,JSON.stringify(info))
    await page.screenshot({path:fileURLToPath(new URL(width+'-'+name+'.png',import.meta.url))})
    return info
  }
  async function ride(down){
    const label=down?'down':'up', state=down?'下降中':'上升中', dest=down?'surface':'sky', key=down?'d':'a'
    const target=down?244:-40
    assert.ok(await stick.isHidden())
    if(!down){
    await page.keyboard.down(key)
    try{await page.waitForFunction(({target,down})=>(+document.querySelector('#hint').dataset.x-target)*(down?1:-1)>=-.18,{target,down})}
    finally{await page.keyboard.up(key)}
    }
    const start=await shot(label+'-start')
    assert.ok(Math.abs(start.hud.x-target)<1)
    await page.evaluate(state=>{
      const element=document.querySelector('#hint')
      const saved=sessionStorage.getItem('skylands.save')
      const log=window.rideLog=[]
      const observer=new MutationObserver(()=>{
        const data=element.dataset
        if(data.state===state&&data.altitude!==undefined)log.push({alt:+data.altitude,t:performance.now(),same:sessionStorage.getItem('skylands.save')===saved})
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
      assert.ok(await stick.isVisible())
      if(h===50){
        const rect=await stick.boundingBox()
        const x=rect.x+rect.width/2, y=rect.y+rect.height/2
        await page.mouse.move(x,y)
        await page.mouse.down()
        await page.mouse.move(x+(down?32:-32),y-8,{steps:3})
        await page.waitForTimeout(520)
        const rotated=await shot(label+'-turn')
        await page.mouse.up()
        assert.equal(rotated.hud.state,state)
        assert.ok(Math.abs(+rotated.hud.lookYaw- +mid.hud.lookYaw)>.3)
        await page.waitForFunction(()=>!document.querySelector('#lift-stick span').style.transform)
        for(const key of ['e','e','e','r','Space','w'])await page.keyboard.press(key)
      }
    }
    await page.locator('#hint[data-layer="'+dest+'"][data-state="接地"]').waitFor({timeout:30000})
    const seconds=(Date.now()-begin)/1000
    const arrival=await shot(label+'-land')
    assert.ok(await stick.isHidden())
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
