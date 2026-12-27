import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const root='reports/atlas/qa/'
const browser=await chromium.launch({channel:'chrome'})
console.log(browser.version())
try {
const page=await browser.newPage({viewport:{width:1440,height:900}})
page.setDefaultTimeout(10000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const ready=()=>page.locator('#hint[data-layer=surface][data-state=接地]').waitFor({state:'attached'})
const snap=async name=>{
  for(const [width,height] of [[1440,900],[390,844]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(250)
    await page.screenshot({path:root+name+'-'+width+'.png'})
    console.log(name,width,await page.locator('#field-path').textContent())
    if(await page.locator('#atlas svg').isVisible()){
      const boxes=await page.locator('#atlas svg text').evaluateAll(nodes=>nodes.map(n=>({label:n.textContent,...n.getBoundingClientRect().toJSON()})))
      for(const [i,a] of boxes.entries()){
        assert.ok(a.left>=0&&a.right<=width&&a.top>=0&&a.bottom<=height,JSON.stringify(a))
        for(const b of boxes.slice(i+1))assert.ok(a.right<=b.left||a.left>=b.right||a.top>=b.bottom||a.bottom<=b.top,JSON.stringify([a,b]))
      }
    }
  }
  await page.setViewportSize({width:1440,height:900})
}
const open=async()=>{await page.keyboard.press('m');await page.locator('#atlas svg').waitFor()}
const click=async sel=>page.locator('#atlas '+sel).click()
const track=async id=>{
 await click('svg [data-track='+id+'] text')
 await page.locator('#atlas svg').waitFor({state:'hidden'})
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('skylands.save')).campaign.filter(f=>f.startsWith('pin:'))),['pin:'+id])
}
await page.goto('http://127.0.0.1:5192/?trial')
await ready()
await snap('village')
await open()
await snap('surface')
await click('[data-tab=sky]')
await snap('sky')
await click('[data-zoom]')
await snap('overview')
await click('[data-zoom]')
await click('[data-tab=depths]')
assert.equal(await page.locator('#atlas [data-track=cave]').count(),0)
await snap('depths')
await track('ruin')
await page.waitForFunction(()=>document.querySelector('#field-path').textContent.includes('前往东山矿场'))
assert.match(await page.locator('#field-path').textContent(),/→ 前往东山矿场 74 米/)
await snap('east')
await open()
await track('mill')
await page.reload()
await ready()
await page.waitForFunction(()=>document.querySelector('#field-path').textContent.includes('石磨坊'))
assert.match(await page.locator('#field-path').textContent(),/↑ .*石磨坊 28 米/)
await snap('reload')
const walk=async z=>{
await page.keyboard.down('w')
try{await page.waitForFunction(target=>+document.querySelector('#hint').dataset.z<=target,z,{timeout:45000})}
finally{await page.keyboard.up('w')}
await ready()
console.log('walked',await page.locator('#hint').getAttribute('data-z'))
}
await walk(-26)
assert.match(await page.locator('#field-path').textContent(),/石磨坊 [012] 米/)
await snap('mill')
await open()
await click('[data-stop]')
assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('skylands.save')).campaign.some(f=>f.startsWith('pin:'))),false)
await walk(-49)
await snap('market')
assert.deepEqual(errors,[])
console.log('PASS')
}finally{await browser.close()}
