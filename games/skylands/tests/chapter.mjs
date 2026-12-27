import { targets } from '../src/systems/story.ts'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const x = id => targets.find(t=>t.id===id).x
const url = process.argv[2] ?? 'http://localhost:5179/?trial'
const dir = 'reports/human/qa/chapter'
await mkdir(dir,{recursive:true})
const browser = await chromium.launch({channel:'chrome'})
const page = await browser.newPage({viewport:{width:1440,height:900}})
const errors = []
page.on('pageerror', e=>errors.push(e.message))
page.setDefaultTimeout(15000)

// Dispatch both keys in the same event-loop turn and stop on the first
// crossing. Only read public HUD values, never modify player coordinates.
async function walk(keys,target) {
  await page.evaluate(async ({keys,target})=>{
    const hint = document.querySelector('#hint')
    const axis = keys==='W' ? 'z' : 'x'
    const direction = keys==='W' || keys.includes('A') ? -1 : 1
    function send(type) {
      for (const letter of keys) {
        window.dispatchEvent(new KeyboardEvent(type,{code:'Key'+letter,key:letter.toLowerCase(),bubbles:true,cancelable:true}))
      }
    }
    send('keydown')
    try {
      for (let frame=0; frame<900; frame++) {
        await new Promise(resolve=>requestAnimationFrame(resolve))
        if ((+hint.dataset[axis]-target)*direction>=0) return
      }
      throw Error(`未到达 ${axis}=${target}: ${JSON.stringify(hint.dataset)}`)
    } finally {
      send('keyup')
    }
  },{keys,target})
}

const journal = page.locator('#journal[open]')
const quest = page.locator('#quest')
const expected = []
const read = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('skylands.save'))?.events ?? [])
const grounded = layer=>page.locator(`#hint[data-layer="${layer}"][data-state="接地"]`).waitFor()
const frames = ()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))

async function capture(name) {
  await frames()
  const state = await page.locator('#hint').evaluate(el=>({...el.dataset}))
  console.log(name,state.layer,state.x,state.z,await quest.innerText(),await read())
  await page.screenshot({path:`${dir}/${name}.png`})
}

async function complete(id) {
  const name = String(expected.length+1).padStart(2,'0')+'-'+id
  await page.keyboard.press('e')
  if (['elder','villager','tablet','seal'].includes(id)) {
    await journal.waitFor()
    await capture(name+'-dialog')
    await page.keyboard.press('Enter')
  }
  if (id==='altar') {
    await journal.waitFor()
    await journal.locator('.actions button').first().click()
    await capture(name+'-wrong')
    assert.deepEqual(await read(),expected,'错误选项不能完成任务')
    if (!await journal.isVisible()) await page.keyboard.press('e')
    await journal.getByRole('button',{name:/先拨左扣/}).click()
  }
  await journal.waitFor({state:'hidden'})
  await page.waitForFunction(id=>JSON.parse(localStorage.getItem('skylands.save'))?.events?.includes(id),id)
  expected.push(id)
  assert.deepEqual(await read(),expected)
  await capture(name)
}

async function travel(keys,x,layer) {
  await walk(keys,x)
  await page.keyboard.press('e')
  await grounded(layer)
  await frames()
  assert.deepEqual(await read(),expected)
}
try {
  console.log(browser.version(),url,'1440x900, accelerated RAF, 5 physics steps/frame')
  await page.addInitScript(()=>{
    const raf = window.requestAnimationFrame.bind(window)
    let time = performance.now(), previous = -1
    window.requestAnimationFrame = callback=>raf(timestamp=>{
      if (timestamp!==previous) {
        previous = timestamp
        time += 84
      }
      callback(time)
    })
  })
  await page.goto(url)
  await grounded('surface')
  await quest.filter({hasText:'初入江湖'}).waitFor()
  await capture('00-camp')
  await complete('elder')
  await walk('D',x('jade1'))
  await complete('jade1')
  await walk('D',-0.2)
  await complete('jade2')
  await walk('D',x('jade3'))
  await complete('jade3')
  await walk('D',x('villager'))
  await complete('villager')
  await walk('A',x('herb1'))
  await complete('herb1')
  await walk(x('herb2')<x('herb1')?'A':'D',x('herb2'))
  await complete('herb2')
  await travel('D',39,'depths')
  await complete('tablet')
  await walk('D',-15)
  await complete('ore1')
  await walk('D',0)
  await complete('ore2')
  await walk('D',16)
  await complete('altar')
  await travel('D',29,'surface')
  await travel('A',-39,'sky')
  await complete('seal')
  await quest.filter({hasText:'义士'}).waitFor()
  await page.reload()
  await grounded('sky')
  await quest.filter({hasText:'义士'}).waitFor()
  assert.deepEqual(await read(),expected)
  await capture('13-restored')
  assert.deepEqual(errors,[])
} catch (error) {
  console.error(errors,await page.evaluate(()=>({
    state:{...document.querySelector('#hint')?.dataset},
    prompt:document.querySelector('#prompt')?.textContent,
    quest:document.querySelector('#quest')?.textContent,
    save:localStorage.getItem('skylands.save')
  })))
  await page.screenshot({path:dir+'/failure.png'})
  throw error
} finally {
  await browser.close()
}
