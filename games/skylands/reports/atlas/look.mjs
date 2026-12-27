import {chromium} from 'playwright-core'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1440,height:900}})
p.on('pageerror',console.error)
await p.goto('http://127.0.0.1:5192/?trial')
await p.waitForSelector('#hint[data-layer=surface]')
const snap=async (n,s='aside')=>p.locator(s).screenshot({path:'reports/atlas/'+n+'.png'})
await snap('start')
await p.keyboard.press('m')
await snap('atlas','#atlas')
for(const id of ['depths','sky','zoom']){
 await p.click(id==='zoom'?'[data-zoom]':'[data-tab='+id+']')
 await snap(id,'#atlas svg')
}
await p.click('[data-tab=surface]')
await p.setViewportSize({width:390,height:844})
await snap('mobile','#atlas svg')
await p.click('#atlas svg [data-track=mill] text')
await p.waitForTimeout(300)
await snap('track')
}finally{await b.close()}
