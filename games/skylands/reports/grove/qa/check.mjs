import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome'})
const p=await browser.newPage({viewport:{width:1280,height:800}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
const shot=name=>p.screenshot({path:name+'.png'})
const info=()=>p.locator('#hint').evaluate(o=>({...o.dataset}))
const phase=s=>p.waitForSelector('#grove[data-phase="'+s+'"]')
const press=k=>p.keyboard.press(k)
async function walk(code,axis,to){
 await p.evaluate(async([code,axis,to])=>{
 const hint=document.querySelector('#hint')
 const key=t=>window.dispatchEvent(new KeyboardEvent(t,{code,key:code.slice(-1).toLowerCase(),bubbles:true}))
 key('keydown')
 try{for(let i=0;i<100;i++){
 await new Promise(requestAnimationFrame)
 if(+hint.dataset[axis]<=to)return
 }
 throw Error(JSON.stringify(hint.dataset))
 }finally{key('keyup')}
 },[code,axis,to])
}
try{
 console.log('Apple M1',browser.version(),'1280x800 simulated 84ms RAF')
 await p.addInitScript(()=>{
 let stamp=-1,t=performance.now()
 const raf=requestAnimationFrame.bind(window)
 window.requestAnimationFrame=f=>raf(s=>{if(s!==stamp){t+=84;stamp=s}f(t)})
 })
 await p.goto('http://localhost:5726/?trial')
 await p.waitForSelector('#hint[data-state="接地"]')
 await walk('KeyA','x',-277.9)
 await walk('KeyW','z',-15.9)
 await shot('entry')
 const start=await info()
 console.log('entrance',start,await p.locator('#prompt').innerText())
 assert.ok((await p.locator('#prompt').innerText()).includes('听风殿'))
 for(let i=0;i<10;i++){
 await press('e')
 await phase('ready')
 if(!i)await shot('ready')
 await p.getByText(/开始试炼/).click()
 await phase('fight')
 if(!i){
 await p.waitForFunction(()=>+document.querySelector('#grove').dataset.hp<150)
 await shot('damaged')
 await phase('lost')
 await shot('lost')
 console.log('lost',await p.locator('#grove').evaluate(o=>({...o.dataset})))
 await p.getByText('再次挑战').click()
 await phase('fight')
 assert.equal(await p.locator('#grove').getAttribute('data-hp'),'150')
 console.log('retry OK')
 }
 await press('Escape');await phase('pause')
 if(!i){
 await shot('pause')
 await press('Escape');await phase('fight')
 await press('Escape');await phase('pause')
 }
 await p.getByText('返回探索').click()
 await p.waitForSelector('#grove',{state:'detached'})
 await p.evaluate(async()=>{for(let j=0;j<5;j++)await new Promise(requestAnimationFrame)})
 const end=await info()
 console.log(i+1,JSON.stringify(end))
 for(const field of ['colliders','geometries','textures','yaw','state']) assert.equal(end[field],start[field],field)
 assert.ok(Math.hypot(end.x-start.x,end.z-start.z)<.02)
 }
 await shot('back')
 await walk('KeyW','z',-18)
 assert.deepEqual(errors,[])
 console.log('all OK')
}catch(e){console.log(errors,await info(),e);await shot('failure');process.exitCode=1}finally{await browser.close()}
