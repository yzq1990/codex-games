import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readLife} from '../../src/systems/life.ts'
import {readYard,quote} from '../../src/systems/yard.ts'
import {cpus} from 'node:os'
console.log(cpus()[0].model)

const root = 'reports/p1/'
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
  await page.addInitScript(()=>{
    const native=requestAnimationFrame.bind(window)
    let t=performance.now(),last=-1
    window.requestAnimationFrame=fn=>native(stamp=>{
      if(stamp!==last){last=stamp;t+=84}
      fn(t)
    })
  })
  const open=async()=>{
    await page.keyboard.press('e')
    await page.locator('#yard[open]').waitFor()
    await frame()
  }
  const close=async()=>{
    await page.keyboard.press('Escape')
    await page.locator('#yard[open]').waitFor({state:'hidden'})
    await frame()
  }
  const click=async action=>{
    await page.locator('#yard [data-act="'+action+'"]').click()
    await frame()
  }
  const save=async(slot=1)=>page.evaluate(n=>localStorage.getItem(n===1?'skylands.save':'skylands.save.'+n),slot)
  const verify=async(expected,slot=1)=>{
    const data=JSON.parse(await save(slot))
    const history=data.campaign
    const actual={...readYard(history),day:readLife(history).day}
    console.log('slot',slot,JSON.stringify(actual))
    for(const k of Object.keys(expected))assert.deepEqual(actual[k],expected[k],k)
    return actual
  }
  const fail=async(slot=1)=>{
    await page.evaluate(n=>{
      const original=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){
        if(k===(n===1?'skylands.save':'skylands.save.'+n)){
          Storage.prototype.setItem=original
          throw new DOMException('isolated QA failure','QuotaExceededError')
        }
        return original.call(this,k,v)
      }
    },slot)
  }
  try {
    const url=server.resolvedUrls.local[0]+'?trial'
    await page.goto(url)
    await ready()
    const seed=async minute=>{
      await page.evaluate(m=>localStorage.setItem('skylands.save.2',JSON.stringify({
        version:1,safeAnchor:{layer:'surface',id:'meadow'},position:[-34,0,0],yaw:0,
        campaign:['clock:'+m,'life1:1:2:30:0:1:0:0:none','folk1:4:1:0:0:0'],
        openedChests:[],visitedRegions:['pine-clearing'],events:[]
      })),minute)
      await page.goto(url+'&slot=2')
      await ready()
    }
    const rows=async()=>JSON.parse(await save(2)).campaign
    const stock=async()=> (await rows()).filter(s=>s.startsWith('market1:'))
    await seed(820)
    await move(-49)
    await page.keyboard.press('e')
    const btn=k=>page.locator('#folk [data-act='+k+']')
    await btn('sell').waitFor()
    await both('rain')
    assert.match(await btn('soup').innerText(),/30 文/)
    const old=await save(2)
    await fail(2)
    await btn('soup').click()
    assert.equal(await save(2),old)
    await btn('soup').click()
    assert.equal(readLife(await rows()).coins,60)
    for(const n of [11,10,9]){
      assert.match(await btn('sell').innerText(),new RegExp(n+' 文'))
      await btn('sell').click()
    }
    assert.ok(await btn('sell').isDisabled())
    await btn('vegetables').click()
    assert.equal(readLife(await rows()).coins,120)
    assert.deepEqual(await stock(),['market1:1:3:1:1:3:1:0'])
    await snap('full')
    await close()
    await move(-18)
    await open()
    await click('sow')
    await click('water')
    await click('rest')
    await page.reload()
    await ready()
    await move(-18)
    await open()
    await click('reap')
    await verify({day:2,grain:8},2)
    assert.deepEqual(await stock(),['market1:0:1:0:1:3:1:0'])
    await close()
    await page.keyboard.press('c')
    await page.setViewportSize({width:390,height:844})
    await frame()
    console.log('scroll',await page.evaluate(()=>Array.from(document.querySelectorAll('dialog[open],dialog[open] *')).filter(e=>e.scrollHeight>e.clientHeight&&['auto','scroll'].includes(getComputedStyle(e).overflowY)).map(e=>{e.scrollTop=e.scrollHeight;return [e.className,e.scrollTop]})))
    await snap('book-end')
    await close()
    await page.goto(url)
    await ready()
    await seed(1435)
    await page.evaluate(()=>{
      const write=Storage.prototype.setItem
      window.blocked=0
      Storage.prototype.setItem=function(k,v){
        if(k==='skylands.save.2' && v.includes('life1:2:')){
          window.blocked++
          throw new DOMException('QA','QuotaExceededError')
        }
        return write.call(this,k,v)
      }
      window.resumeWrites=()=>Storage.prototype.setItem=write
    })
    await page.waitForFunction(()=>window.blocked>2)
    assert.equal(readLife(await rows()).day,1)
    await page.evaluate(()=>window.resumeWrites())
    await page.waitForFunction(()=>localStorage.getItem('skylands.save.2').includes('life1:2:'))
    assert.deepEqual(await stock(),['market1:1:0:0:1:3:1:0'])
    await page.reload()
    await ready()
    assert.equal(readLife(await rows()).day,2)
    assert.deepEqual(errors,[])
    console.log('OK',await rows())
  } catch(e) {
    await snap('weather-error')
    console.log(errors,await page.locator('body').innerText())
    throw e
  }
} finally {await browser?.close();await server.close()}
