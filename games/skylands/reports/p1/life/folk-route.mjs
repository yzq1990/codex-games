import assert from 'node:assert/strict'
import {readLife} from '../../../src/systems/life.ts'
import {readFolk} from '../../../src/systems/folk.ts'

export async function folkRoute({page,server,ready,snap,both,move,frame,act}){
  const open=async()=>{
    await page.keyboard.press('e')
    await page.locator('#folk[open]').waitFor()
  }
  const close=async()=>{
    if(await page.locator('#folk[open]').count())await page.keyboard.press('Escape')
    await page.locator('#folk[open]').waitFor({state:'hidden'})
  }
  const click=async action=>{
    await page.locator('#folk [data-act='+action+']').click()
    await frame()
  }
  const check=async expected=>{
    const history=await page.evaluate(()=>JSON.parse(localStorage.getItem('skylands.save')).campaign)
    const life=readLife(history)
    const folk=readFolk(history)
    const actual=[life.day,life.veg,life.coins,life.seed,folk.fish,folk.soup,folk.favor,folk.caught]
    console.log('day veg coins seed fish soup favor caught',JSON.stringify(actual))
    assert.deepEqual(actual,expected)
  }
  const track=async(name,title)=>{
    const button=page.getByRole('button',{name,exact:true})
    await button.click()
    await frame()
    assert.equal(await button.getAttribute('aria-pressed'),'true')
    assert.match(await page.locator('#chapter h2').first().innerText(),title)
  }
  await page.goto(server.resolvedUrls.local[0]+'?trial')
  await ready()
  await move(-7)
  await act([1,2,0,false,0])
  await track('钓鱼',/垂钓/)
  await move(-60)
  await both('pier')
  await open()
  await both('fishing')
  await click('cast')
  assert.ok(await page.locator('#folk [data-act=pull]').isDisabled())
  await close()
  await open()
  await click('cast')
  await page.locator('#folk[data-stage=bite]').waitFor()
  await snap('bite')
  await page.locator('#folk [data-act=cast]').waitFor()
  await check([1,2,0,false,0,0,0,0])
  await click('cast')
  await click('pull')
  await check([1,2,0,false,1,0,0,1])
  await snap('catch')
  await close()
  await track('煮汤',/灶台/)
  await move(-12)
  await both('stove')
  await open()
  await both('kitchen')
  await click('cook')
  await check([1,0,0,false,0,2,0,1])
  await page.evaluate(()=>{
    const original=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k==='skylands.save'){
        Storage.prototype.setItem=original
        throw new DOMException('simulated full storage','QuotaExceededError')
      }
      return original.call(this,k,v)
    }
  })
  await click('gift')
  await check([1,0,0,false,0,2,0,1])
  assert.match(await page.locator('#folk').innerText(),/撤销/)
  await snap('gift-rollback')
  await click('gift')
  await check([1,0,0,false,0,1,1,1])
  await snap('gift')
  await close()
  await track('赶集',/沈掌柜/)
  await move(-49)
  await open()
  await both('soup-menu')
  await click('soup')
  await check([1,0,26,false,0,0,1,1])
  await snap('soup-sale')
  await close()
  await page.reload()
  await ready()
  await check([1,0,26,false,0,0,1,1])
  await move(-7)
  await page.keyboard.press('j')
  await page.getByRole('button',{name:'在家歇到明早'}).click()
  await frame()
  await check([2,0,26,true,0,0,1,0])
  await snap('folk-morning')
}
