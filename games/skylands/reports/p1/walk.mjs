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
  const market=async(raw,slot=1)=>{
    const history=JSON.parse(await save(slot)).campaign
    const entries=history.filter(x=>x.startsWith('market1:'))
    assert.deepEqual(entries,['market1:'+raw])
    console.log('market',slot,entries[0])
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
    const track=async(label,re)=>{
      const b=page.locator('#quest nav').getByRole('button',{name:label})
      await b.click()
      await frame()
      assert.equal(await b.getAttribute('aria-pressed'),'true')
      assert.match(await page.locator('#quest h2').innerText(),re)
    }
    await track('小院',/小院/)
    await move(-15)
    await both('approach')
    await move(-18)
    await both('farm')
    await open()
    await both('yard')
    await click('sow')
    await verify({day:1,crop:1,grain:2})
    await market('0:0:0:1:3:1:0')
    await click('water')
    await click('feed')
    await verify({crop:2,grain:1,fed:true})
    await snap('fed')
    const evening=await save()
    await fail()
    await click('rest')
    assert.equal(await save(),evening)
    await snap('failed-rest')
    await click('rest')
    await verify({day:2,crop:3,nest:1,grain:1,fed:false})
    await market('1:0:0:1:3:1:0')
    await close()
    await snap('ripe')
    await open()
    await click('reap')
    await click('collect')
    await verify({day:2,crop:0,grain:6,nest:0,eggs:1})
    await close()
    await track('摆摊',/摊位/)
    await move(-37)
    await both('approach-stall')
    await move(-39)
    await both('stall')
    await open()
    await both('business')
    const before=await save()
    await fail()
    await click('egg')
    assert.equal(await save(),before)
    await snap('sale-failure')
    await click('egg')
    let y=await verify({net:15,eggs:0,sales:1,orders:1})
    await market('1:0:0:2:3:1:0')
    for(let i=2;i<=3;i++){
      const price=quote(y,2,0)
      await click('grain')
      y=await verify({sales:i,grain:y.grain-2,net:y.net+price.grain})
    }
    await snap('closed')
    assert.equal(await page.locator('#yard [data-act=grain]:enabled').count(),0)
    await close()
    await page.reload()
    await ready()
    await verify(y)
    await market('1:0:0:2:5:1:0')
    assert.match(await page.locator('#quest small').innerText(),new RegExp(y.net+'文'))
    await snap('reload')
    assert.deepEqual(y.ties,[0,1,1,0,0,0])
    // The second customer of day two returns first on day three.
    await move(-18)
    await open()
    await click('rest')
    await close()
    await page.reload()
    await ready()
    const next=await verify({day:3,net:31,sales:0,orders:2,ties:[0,1,1,0,0,0]})
    await market('2:0:0:1:5:1:0')
    await page.keyboard.press('c')
    const book=page.locator('#journal[open]')
    await book.waitFor()
    assert.ok((await book.innerText()).includes('南市往来簿'))
    const rows=book.locator('.line')
    assert.deepEqual(await rows.locator('span').allTextContents(),['未相识','相识','相识','未相识','未相识','未相识'])
    await rows.nth(3).scrollIntoViewIfNeeded()
    await both('contacts')
    await page.keyboard.press('Escape')
    await book.waitFor({state:'hidden'})
    const returning=quote(next,3,0)
    assert.equal(returning.customer,'船家老许')
    assert.equal(returning.visits,1)
    assert.notEqual(returning.line,quote(readYard([]),3,0).line)
    await move(-39)
    await open()
    const stallText=await page.locator('#yard').innerText()
    assert.ok(stallText.includes(returning.customer) && stallText.includes(returning.line),stallText)
    console.log('returning customer',returning.customer,returning.line)
    await both('returning')
    await close()
    const first=await save()
    await page.evaluate(()=>{
      localStorage.setItem('skylands.save.2',JSON.stringify({
        version:1,safeAnchor:{layer:'surface',id:'meadow'},position:[-34,0,0],yaw:0,
        campaign:['clock:480','smith'],openedChests:['grove.elder.seal'],visitedRegions:['pine-clearing'],events:['elder']
      }))
    })
    await page.goto(url+'&slot=2')
    await ready()
    assert.match(await page.locator('#quest small').innerText(),/140文/)
    await move(-18)
    await open()
    await click('house')
    await both('confirm')
    const old=await save(2)
    await click('cancel')
    assert.equal(await save(2),old)
    await click('house')
    await fail(2)
    await click('confirm')
    assert.equal(await save(2),old)
    await snap('house-failure')
    if(!(await page.locator('#yard [data-act=confirm]').count()))await click('house')
    await click('confirm')
    await verify({house:true,net:-100},2)
    await click('duck')
    await verify({duck:true,house:true,net:-124},2)
    await market('0:0:0:1:3:1:0',2)
    await both('owned')
    await close()
    await both('homestead')
    await page.reload()
    await ready()
    await verify({duck:true,house:true,net:-124},2)
    await market('0:0:0:1:3:1:0',2)
    assert.match(await page.locator('#quest small').innerText(),/16文/)
    const restored=JSON.parse(await save(2))
    assert.ok(restored.campaign.includes('smith') && restored.events.includes('elder') && restored.openedChests.includes('grove.elder.seal'))
    assert.equal(first,await save())
    await snap('legacy')
    // Slot 3 simulates existing players who spent the day's greens on soup.
    await page.evaluate(()=>{
      localStorage.setItem('skylands.save.3',JSON.stringify({
        version:1,safeAnchor:{layer:'surface',id:'meadow'},position:[-34,0,0],yaw:0,
        campaign:['clock:480','life1:1:0:0:0:1:0:0:none','folk1:0:2:0:1:0'],
        openedChests:[],visitedRegions:['pine-clearing'],events:[]
      }))
    })
    await page.goto(url+'&slot=3')
    await ready()
    await move(-39)
    await open()
    await click('grain')
    await verify({net:10,grain:1,sales:1},3)
    await market('0:0:0:1:4:1:0',3)
    await close()
    await move(-49)
    await page.keyboard.press('e')
    await page.locator('#folk [data-act=seeds]').click()
    await frame()
    await verify({net:0,grain:1,sales:1},3)
    await market('0:0:0:1:4:0:0',3)
    assert.equal(readLife(JSON.parse(await save(3)).campaign).seed,true)
    await snap('buy-seeds')
    await close()
    await page.reload()
    await ready()
    assert.match(await page.locator('#quest small').innerText(),/· 0文/)
    await market('0:0:0:1:4:0:0',3)
    await move(-7)
    await page.keyboard.press('e')
    await frame()
    await verify({day:2,sales:0},3)
    await market('1:0:0:1:4:1:0',3)
    await page.keyboard.press('e')
    await frame()
    assert.equal(readLife(JSON.parse(await save(3)).campaign).veg,2)
    assert.equal(first,await save())
    assert.deepEqual(errors,[])
    console.log('OK')
  } catch(error) {
    console.error(errors,await page.locator('body').innerText())
    await page.screenshot({path:root+'error.png'})
    throw error
  }
} finally {
  await browser?.close()
  await server.close()
}
