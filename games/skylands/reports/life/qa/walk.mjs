import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readLife} from '../../../src/systems/life.ts'

const root = 'reports/life/qa/'
const server = await createServer({ server:{host:'127.0.0.1',hmr:false,watch:null,port:0} })
await server.listen()
let browser
try {
  browser = await chromium.launch({channel:'chrome'})
  console.log('Chrome',browser.version(),'isolated new context, accelerated RAF 84 ms')
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  const errors = []
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',msg=>{if(msg.type()==='error'&&/shader|GLSL|WebGL/i.test(msg.text()))errors.push(msg.text())})
  page.setDefaultTimeout(10000)
  const ready=()=>page.locator('#hint[data-layer=surface][data-state=接地]').waitFor({state:'attached'})
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const snap=async(label)=>{
    await frame()
    await page.screenshot({path:root+label+'.png'})
    console.log(label, await page.locator('#prompt').innerText(),await page.locator('#hint').getAttribute('data-z'))
  }
  const both=async label=>{
    await snap(label+'-1440')
    await page.setViewportSize({width:390,height:844})
    await snap(label+'-390')
    await page.setViewportSize({width:1440,height:900})
    await frame()
  }
  const move=async z=>{
    await page.evaluate(async target=>{
      const hint=document.querySelector('#hint')
      const d=Math.sign(target-Number(hint.dataset.z))
      const key=type=>window.dispatchEvent(new KeyboardEvent(type,{code:d===1?'KeyS':'KeyW',bubbles:true,cancelable:true}))
      key('keydown')
      try {
        for(let i=0;i<240;i++){
          await new Promise(requestAnimationFrame)
          if((Number(hint.dataset.z)-target)*d>=-.25)return
        }
        throw new Error('blocked at '+JSON.stringify(hint.dataset))
      }finally {key('keyup')}
    },z)
    await ready()
  }
  const verify=async expected=>{
    const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('skylands.save')))
    const life=readLife(save?.campaign??[])
    console.log('life',life)
    assert.deepEqual([life.day,life.veg,life.coins,life.seed,life.sold],expected)
  }
  const act=async expected=>{
    await page.keyboard.press('e')
    await frame()
    await verify(expected)
  }
  await page.addInitScript(()=>{
    const native=requestAnimationFrame.bind(window)
    let t=performance.now(),last=-1
    window.requestAnimationFrame=fn=>native(stamp=>{
      if(stamp!==last){last=stamp;t+=84}
      fn(t)
    })
  })
  try {
    if(process.argv.includes('--delivery')){
      const {deliveryRoute}=await import('./delivery-route.mjs')
      await deliveryRoute({page,server,ready,snap,move,frame})
    }else if(process.argv.includes('--folk')){
      const {folkRoute}=await import('./folk-route.mjs')
      await folkRoute({page,server,ready,snap,both,move,frame,act})
    }else{
    await page.goto(server.resolvedUrls.local[0])
    await page.locator('[data-menu=play]').waitFor()
    assert.equal(await page.locator('h1').innerText(),'山河行')
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:root+'title.png'})
    await page.goto(server.resolvedUrls.local[0]+'?trial')
    await ready()
    await verify([1,0,0,true,0])
    await both('start')
    await page.keyboard.press('m')
    await page.locator('#atlas[open]').waitFor()
    assert.equal(await page.locator('[data-warp]').count(),0)
    await snap('map')
    await page.locator('button[data-track=market]').click()
    if(await page.locator('#atlas[open]').count()) await page.keyboard.press('Escape')
    await frame()
    assert.ok(Math.abs(Number(await page.locator('#hint').getAttribute('data-z')))<1,'tracking must not warp')
    await page.keyboard.press('Space')
    await page.locator('#hint[data-state=起跳]').waitFor({state:'attached'})
    await ready()
    console.log('track only, first jump and landing OK')
    await move(-7)
    await both('farm')
    await act([1,2,0,false,0])
    await snap('harvest')
    await move(-49)
    await both('market')
    const before = await page.evaluate(()=>{
      const original=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){
        if(k==='skylands.save'){
          Storage.prototype.setItem=original
          throw new DOMException('simulated full storage','QuotaExceededError')
        }
        return original.call(this,k,v)
      }
      return localStorage.getItem('skylands.save')
    })
    await act([1,2,0,false,0])
    await snap('rollback')
    assert.equal(await page.evaluate(()=>localStorage.getItem('skylands.save')),before)
    assert.match(await page.locator('#prompt').innerText(),/交两筐青菜/)
    await act([1,0,30,false,1])
    await snap('sold')
    await act([1,0,20,true,1])
    await snap('seed')
    await move(-7)
    await snap('return')
    await act([2,0,20,true,1])
    await snap('morning')
    await page.reload()
    await ready()
    await verify([2,0,20,true,1])
    await snap('reload')
    await move(-7)
    await act([2,2,20,false,1])
    await move(-49)
    await snap('second-day')
    await page.keyboard.press('m')
    await page.locator('button[data-hour="14"]').click()
    await snap('rain')
    await page.keyboard.press('m')
    await page.locator('button[data-hour="20"]').click()
    await snap('night')
    assert.doesNotMatch(await page.locator('#prompt').innerText(),/交两筐青菜/)
    await move(-7)
    await act([3,2,20,false,1])
    await snap('neighbor')
    await page.keyboard.press('j')
    await frame()
    assert.match(await page.locator('body').innerText(),/昨日桂婶/)
    await snap('diary')
    await page.keyboard.press('Escape')
    const original=await page.evaluate(()=>{
      localStorage.setItem('skylands.save.2', JSON.stringify({
        version:1,safeAnchor:{layer:'surface',id:'meadow'},position:[-34,0,0],yaw:0,
        campaign:['smith','clock:480'],openedChests:['grove.elder.seal'],visitedRegions:['pine-clearing'],events:['elder']
      }))
      return localStorage.getItem('skylands.save')
    })
    await page.goto(server.resolvedUrls.local[0]+'?trial&slot=2')
    await ready()
    await move(-7)
    await page.keyboard.press('e')
    await frame()
    const old=await page.evaluate(()=>JSON.parse(localStorage.getItem('skylands.save.2')))
    console.log('slot 2 migrated',old.campaign)
    assert.ok(old.campaign.includes('smith'))
    assert.ok(old.openedChests.includes('grove.elder.seal'))
    assert.ok(old.events.includes('elder'))
    assert.equal(readLife(old.campaign).veg,2)
    assert.equal(await page.evaluate(()=>localStorage.getItem('skylands.save')),original)
    }
    assert.deepEqual(errors,[])
    console.log('OK')
  }catch(e){
    console.error(errors,await page.locator('body').innerText())
    await page.screenshot({path:root+'error.png'})
    throw e
  }
} finally {
  await browser?.close()
  await server.close()
}
