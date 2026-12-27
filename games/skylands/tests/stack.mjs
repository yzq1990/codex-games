import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const url = process.argv[2] ?? 'http://localhost:5179/'
const dir = 'reports/stack'
await mkdir(dir,{recursive:true})
const browser = await chromium.launch({channel:'chrome'})
const failures = []
console.log(browser.version(),url)

function inspect(overview) {
  const issues = []
  const inside = ({left,top,right,bottom},box) =>
    left>=box.left-1 && top>=box.top-1 && right<=box.right+1 && bottom<=box.bottom+1
  const viewport = {left:0,top:0,right:innerWidth,bottom:innerHeight}
  const canvas = document.querySelector('#view canvas').getBoundingClientRect()
  if (!inside(canvas,viewport) || !inside(viewport,canvas)) issues.push('画布尺寸异常')
  const controls = [...document.querySelectorAll('button,#trial')].filter(el=>el.checkVisibility())
  for (const el of controls) {
    const box = el.getBoundingClientRect()
    if (!inside(box,viewport) || box.width<1 || box.height<1) issues.push('按钮越界 '+el.textContent)
    const hit = document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)
    if (!el.contains(hit)) issues.push('按钮被遮挡 '+el.textContent)
  }
  const levels = [...document.querySelectorAll('#levels button[data-layer]')].filter(el=>el.checkVisibility())
  if (overview) {
    const expected = [['sky','+100'],['surface','0'],['depths','−40']]
    if (levels.length!==3) issues.push('层数错误')
    let bottom = 0
    for (const [i,el] of levels.entries()) {
      const rect = el.getBoundingClientRect()
      if (rect.top<=bottom || el.dataset.layer!==expected[i]?.[0] ||
          el.textContent.match(/[+−-]?\d+/)?.[0]!==expected[i]?.[1]) issues.push('层序或高度错误 '+el.textContent)
      bottom = rect.bottom
    }
  } else if (levels.length || !document.querySelector('h1').textContent.includes('地面')) {
    issues.push('未切换到地面单层')
  }
  const walker = document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT)
  const previous = []
  while (walker.nextNode()) {
    const node = walker.currentNode
    const text = node.textContent.trim()
    if (!text || !node.parentElement.checkVisibility({visibilityProperty:true,opacityProperty:true})) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    for (const r of range.getClientRects()) {
      if (!r.width || !r.height) continue
      if (!inside(r,viewport)) issues.push('文字越界 '+text)
      for (let el=node.parentElement;el;el=el.parentElement) {
        const css = getComputedStyle(el)
        if ((css.overflow!=='visible' || el.matches('button,a')) && !inside(r,el.getBoundingClientRect()))
          issues.push('文字裁切 '+text)
      }
      for (const {box,label} of previous) {
        if (Math.min(r.right,box.right)-Math.max(r.left,box.left)>2 &&
            Math.min(r.bottom,box.bottom)-Math.max(r.top,box.top)>2) issues.push('文字重叠 '+label+' / '+text)
      }
      previous.push({box:r,label:text})
    }
  }
  return {issues,levels:levels.map(el=>[el.dataset.layer,el.innerText,el.offsetWidth,el.offsetHeight])}
}

try {
  for (const [width,height] of [[1440,900],[820,640],[390,844]]) {
    const page = await browser.newPage({viewport:{width,height}})
    const size = width+'x'+height
    page.setDefaultTimeout(12000)
    page.on('console',msg=>{if (msg.type()==='error') failures.push(size+' '+msg.text())})
    page.on('pageerror',e=>failures.push(size+' '+e.message))
    const surface = page.locator('#levels button[data-layer="surface"]')
    const overview = page.locator('#overview')
    async function check(name,stack) {
      await (stack?surface:overview).waitFor()
      await page.evaluate(async ()=>{
        await document.fonts.ready
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      })
      await page.screenshot({path:dir+'/'+size+'-'+name+'.png'})
      const result = await page.evaluate(inspect,stack)
      console.log(size,name,result)
      failures.push(...result.issues.map(issue=>size+' '+name+' '+issue))
    }
    try {
      await page.goto(url)
      await check('default',true)
      await surface.click()
      await check('surface',false)
      await overview.click()
      await check('restored',true)
    } catch (e) {
      failures.push(size+' '+e.message)
      await page.screenshot({path:dir+'/'+size+'-failure.png'})
    } finally {
      await page.close()
    }
  }
  assert.deepEqual(failures,[])
} finally {
  await browser.close()
}
