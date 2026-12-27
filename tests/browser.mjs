import { chromium } from '../games/cubetrail/node_modules/playwright-core/index.mjs'
import ts from '../games/cubetrail/node_modules/typescript/lib/typescript.js'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = createServer(async(req,res)=>{
  if(!/^\/(examples\/trial|shared)\/[a-zA-Z0-9/]+\.(mjs|mts|html)$/.test(req.url)){
    res.writeHead(404).end(); return
  }
  try {
    const bytes=await readFile('.'+req.url)
    res.setHeader('Content-Type',!req.url.endsWith('.html')?'text/javascript':'text/html; charset=utf-8')
    res.end(req.url.endsWith('.mts') ? ts.transpile(bytes.toString(),{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}) : bytes)
  } catch {res.writeHead(404).end()}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try {
  browser=await chromium.launch({channel:'chrome',headless:true})
  const page=await browser.newPage({viewport:{width:800,height:500}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(4000)
  await page.goto('http://127.0.0.1:'+server.address().port+'/examples/trial/index.html')
  const catalog=await page.evaluate(async()=> (await import('/examples/trial/src/heroes/catalog.mjs')).heroes)
  const click=name=>page.getByText(name,{exact:true}).click()
  const out=page.locator('output')
  for(const [i,id] of ['ember','frost','moss','moss'].entries()){
    await page.evaluate(n=>{Math.random=()=>n},Math.min(i,2)/3)
    await click('抽取')
    assert.equal(await out.getAttribute('data-id'),id)
    assert.ok(await page.getByText('抽取').isDisabled(),'抽取后必须禁用按钮')
    if(!i && !process.argv.includes('--no-screenshot')) await page.screenshot({path:'reports/trial.png'})
    await click('释放')
    assert.equal(await out.innerText(),catalog.find(hero=>hero.id===id).skillId)
    await click('释放')
    assert.equal(await out.innerText(),'冷却中')
    await click('重开')
    assert.equal(await out.getAttribute('data-id'),null)
  }
  assert.deepEqual(errors,[])
  console.log('Chrome',browser.version(),'通过：三角色、重复抽取保护、冷却与重开')
} finally {
  await browser?.close()
  server.close()
}
