import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage()
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
console.log(browser.version(),'D from meadow then W up stairs, S down, no jump. Accelerated RAF.')
await page.addInitScript(()=>{
 localStorage.setItem('skylands.save',JSON.stringify({version:1,safeAnchor:{layer:'surface',id:'meadow'},position:[-34,0,0],yaw:0,openedChests:[],visitedRegions:[]}))
 const raf=requestAnimationFrame.bind(window)
 let t=performance.now(),last=-1
 window.requestAnimationFrame=f=>raf(now=>{if(last!==now){last=now;t+=50}f(t)})
})
async function walk(k,target){
 await page.evaluate(async([k,target])=>{
 const key=type=>window.dispatchEvent(new KeyboardEvent(type,{code:'Key'+k,key:k.toLowerCase(),bubbles:true}))
 key('keydown')
 try{for(let i=0;i<270;i++){
 await new Promise(requestAnimationFrame)
 const data=document.querySelector('#hint').dataset
 if ((+data[k==='D'?'x':'z']-target)*(k==='W'?-1:1)>=0)return
 }throw Error('stuck')}finally{key('keyup')}
 },[k,target])
}
async function shot(name){
 await page.waitForTimeout(150)
 console.log(name,await page.locator('#hint').evaluate(el=>({...el.dataset})))
 await page.screenshot({path:name+'.png'})
}
try{
for(const [width,height] of [[1440,900],[960,640]]){
 await page.setViewportSize({width,height})
 await page.goto('http://localhost:5297/?trial')
 await page.locator('#hint[data-layer="surface"][data-state="接地"]').waitFor({timeout:6000})
 await walk('D',-24.1)
 await shot(width+'-view')
 await walk('W',-6)
 await shot(width+'-stairs')
 await walk('W',-12)
 await shot(width+'-landing')
 await walk('W',-17.9)
 await shot(width+'-top')
 await walk('S',-.2)
 await shot(width+'-back')
 await walk('D',23.9)
 await walk('W',-6)
 await shot(width+'-hall')
 await walk('W',-16)
 await shot(width+'-gallery')
 await walk('W',-21.9)
 await shot(width+'-inside')
}
assert.deepEqual(errors,[])
} catch(e){await shot('failure');throw e} finally{await browser.close()}
