import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {world} from '../data/layers/index.ts'

const url = process.argv[2] ?? 'http://localhost:5179/'
const dir = 'reports/classical'
await mkdir(dir,{recursive:true})
const browser = await chromium.launch({channel:'chrome'})
const failures = []
console.log(browser.version(),url)

function checkText() {
  const issues = []
  const visible = []
  const walker = document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    const text = node.textContent.trim()
    if (!text || !node.parentElement.checkVisibility({visibilityProperty:true,opacityProperty:true})) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    for (const rect of range.getClientRects()) {
      if (!rect.width || !rect.height) continue
      if (rect.left < -1 || rect.top < -1 || rect.right > innerWidth+1 || rect.bottom > innerHeight+1)
        issues.push('超出窗口 '+text)
      for (let el=node.parentElement;el;el=el.parentElement) {
        const style = getComputedStyle(el)
        const box = el.getBoundingClientRect()
        if ((style.overflowX!=='visible' && (rect.left<box.left-1 || rect.right>box.right+1)) ||
            (style.overflowY!=='visible' && (rect.top<box.top-1 || rect.bottom>box.bottom+1))) {
          issues.push('文字被裁切 '+text)
          break
        }
      }
      for (const other of visible) {
        if (other.node===node) continue
        const r = other.rect
        if (Math.min(rect.right,r.right)-Math.max(rect.left,r.left)>2 &&
            Math.min(rect.bottom,r.bottom)-Math.max(rect.top,r.top)>2)
          issues.push('文字重叠 '+text+' / '+other.text)
      }
      visible.push({node,text,rect})
    }
  }
  if (!visible.length) issues.push('缺少可见界面文字')
  return [...new Set(issues)]
}

async function capture(width,height,layer,id) {
  const name = width+'x'+height+'-'+(id ?? 'preview')
  const context = await browser.newContext({viewport:{width,height},deviceScaleFactor:1})
  const page = await context.newPage()
  const problem = message => failures.push(name+' '+message)
  page.setDefaultTimeout(15000)
  page.on('pageerror',e=>problem(e.message))
  page.on('console',msg=>{if (msg.type()==='error') problem(msg.text())})
  try {
    if (layer && layer!=='sky') {
      await page.addInitScript(snapshot=>localStorage.setItem('skylands.save',JSON.stringify(snapshot)),{
        version:1,safeAnchor:{layer,id},position:world.layers[layer].anchors[id],yaw:0,
        openedChests:[],visitedRegions:[world.layers[layer].regions[0]]
      })
    }
    await page.goto(new URL(layer?'?trial':'/',url).href)
    await page.locator('#view canvas').waitFor()
    if (layer) {
      await page.locator(`#hint[data-layer="${layer}"][data-state="接地"]`).waitFor()
    } else {
      await page.locator('#levels button').first().waitFor()
    }
    await page.evaluate(async ()=>{
      await document.fonts.ready
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    })
    const state = await page.locator('#hint').evaluate(el=>({...el.dataset}))
    console.log(name,state)
    if (layer) {
      const [x,,z] = world.layers[layer].anchors[id]
      if (state.state!=='接地' || state.layer!==layer || !(Math.hypot(state.x-x,state.z-z)<0.3))
        problem('未在指定锚点接地')
    }
    for (const issue of await page.evaluate(checkText)) problem(issue)
  } catch (error) {
    problem(error.message)
  } finally {
    await page.screenshot({path:dir+'/'+name+'.png'})
    await context.close()
  }
}

try {
  for (const [width,height] of [[1440,900],[820,640]]) {
    await capture(width,height)
    await capture(width,height,'sky','camp')
    await capture(width,height,'surface','meadow')
    await capture(width,height,'depths','grotto')
  }
  assert.deepEqual(failures,[])
} finally {
  await browser.close()
}
