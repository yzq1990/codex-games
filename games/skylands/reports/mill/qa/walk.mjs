import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readLife} from '../../../src/systems/life.ts'
import {readYard,quote} from '../../../src/systems/yard.ts'
import {cpus} from 'node:os'
console.log(cpus()[0].model)

const root = 'reports/mill/qa/'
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
    const btn=a=>page.locator('#yard [data-act='+a+']')
    const disabled=async a=>assert.ok(await btn(a).count()===0 || await btn(a).isDisabled(),a)
    const visit=async (z,label)=>{await move(z);if(label) await both(label);await open();if(label)await both(label+'-panel')}
    const again=async()=>{await page.reload();await ready()}
    const retry=async(a,n)=>{const before=await save(n);await fail(n);await click(a);assert.equal(await save(n),before);await click(a)}
    const seed=async(n,m)=>page.evaluate(([n,m])=>localStorage.setItem('skylands.save.'+n,JSON.stringify({
        version:1,safeAnchor:{layer:'surface',id:'meadow'},position:[-34,0,0],yaw:0,
        campaign:['clock:'+m,'life1:1:2:30:0:1:0:0:none','folk1:4:1:0:0:0','yard1:4:0:0:0:0:0:2:0:0:10:200000'],
        openedChests:[],visitedRegions:['pine-clearing'],events:[]
      })),[n,m])
    await seed(2,820);await seed(3,1160)
    let second=await save(2),third=await save(3)
    await page.keyboard.press('t')
    await visit(-18,'yard')
    await click('feed');await click('rest');await click('collect')
    await verify({day:2,grain:2,eggs:1,meal:0,net:0})
    await close();await visit(-28,'mill')
    await retry('bake',1);await verify({grain:0,eggs:0,meal:1})
    await disabled('bake');await close();await visit(-39,'stall')
    await retry('deliver',1);await verify({sales:1,orders:0,meal:2,net:30,ties:[0,1,0,0,0,0]})
    await both('paid');await again();await visit(-39);await disabled('deliver')
    await verify({sales:1,meal:2,net:30})
    await close();await visit(-18);await click('rest');await verify({sales:0,meal:0,net:30,day:3})
    assert.equal(await save(2),second);assert.equal(await save(3),third)
    await page.goto(url+'&slot=2');await ready()
    const first=await save(1)
    await visit(-28);await click('bake');await verify({meal:1,grain:2,eggs:1,net:10},2)
    await again();await visit(-39);await both('rain');await click('deliver')
    await verify({sales:1,orders:0,meal:2,net:48,ties:[3,0,0,0,0,0]},2)
    await close();await visit(-28);await disabled('bake')
    await page.goto(url+'&slot=3');await ready();second=await save(2)
    await visit(-28);await click('bake');await close();await visit(-39);await disabled('deliver');await snap('closed')
    await close();await visit(-18);await click('rest');await again();await verify({meal:1,day:2,sales:0,net:10},3)
    await visit(-39);await click('deliver');await verify({sales:1,meal:2,net:40},3)
    assert.equal(await save(1),first);assert.equal(await save(2),second)
    assert.deepEqual(errors,[]);console.log('OK')
  } catch(e) {
    await snap('error')
    console.log(errors,await page.locator('body').innerText())
    throw e
  }
} finally {await browser?.close();await server.close()}
