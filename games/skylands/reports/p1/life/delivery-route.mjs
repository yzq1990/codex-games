import assert from 'node:assert/strict'
import { readLife, act, encodeLife } from '../../../src/systems/life.ts'

export async function deliveryRoute({page,server,ready,snap,move,frame}){
  const url=server.resolvedUrls.local[0]
  await page.goto(url)
  await page.locator('[data-menu=play]').waitFor()
  const styleStatus=await page.evaluate(()=>Array.from(document.querySelectorAll('link[rel=stylesheet]')).map(l=>[l.href,!!l.sheet]))
  console.log('stylesheets',styleStatus)
  for(const css of ['chapter.css','folkSheet.css']){
    assert.ok(styleStatus.some(([href,ok])=>href.endsWith(css)&&ok))
  }
  const sale=encodeLife(act(act(readLife([]),'harvest'),'sell'))
  for(const [label,minute,sold] of [['outbound',1050,false],['supplied',1050,true],['returning',1110,false]]){
    await page.evaluate(({minute,sold,sale})=>{
      localStorage.setItem('skylands.save',JSON.stringify({
        version:1,safeAnchor:{layer:'surface',id:'meadow'},position:[-34,0,0],yaw:0,
        visitedRegions:['pine-clearing'],openedChests:[],events:[],
        campaign:['clock:'+minute,...(sold?[sale]:[])],
      }))
    },{minute,sold,sale})
    await page.goto(url)
    await page.locator('[data-menu=play]').click()
    await ready()
    assert.equal(await page.locator('#quest').evaluate(e=>getComputedStyle(e).position),'absolute')
    await move(-22)
    await snap(label)
    if(!sold){
      await page.evaluate(async()=>{
        const send=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}))
        send('keydown','KeyW')
        try {
          for(let i=0;i<90;i++){
            await new Promise(requestAnimationFrame)
            if(document.querySelector('#prompt').textContent.includes('阿满')){
              send('keydown','KeyE')
              send('keyup','KeyE')
              return
            }
          }
          throw Error('no porter')
        }finally{send('keyup','KeyW')}
      })
      await frame()
      assert.match(await page.locator('#gain').innerText(),label==='outbound'?/下锅/:/回家/)
      await snap(label+'-chat')
    }
    const history=await page.evaluate(()=>JSON.parse(localStorage.getItem('skylands.save')).campaign)
    assert.equal(readLife(history).delivered,sold)
  }
  await move(-12)
  await page.keyboard.press('e')
  const choices=page.locator('#folk[open] .choices')
  await choices.waitFor()
  assert.equal(await choices.evaluate(e=>getComputedStyle(e).display),'flex')
  await snap('kitchen-css')
}
