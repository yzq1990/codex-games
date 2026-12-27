import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:1280,height:800}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto('http://localhost:5196/?trial=cards')
const op=name=>p.locator('#pavilion [data-op="'+name+'"]').last().click()
const shot=name=>p.screenshot({path:'reports/cards/'+name+'.png'})
await op('2')
await shot('collection')
await op('ten')
await p.waitForTimeout(1950)
await shot('result')
await op('bag')
await op('equip')
await shot('bag')
await p.setViewportSize({width:390,height:844})
await shot('small')
await op('return')
await op('rules')
assert.ok(await p.locator('#pavilion').evaluate(e=>e.scrollWidth<=e.clientWidth))
assert.deepEqual(errors,[])
console.log('direct draw, equip, phone-width rules OK')
}finally{await browser.close()}
