import assert from 'node:assert/strict'
import test from 'node:test'
import { cpus, tmpdir } from 'node:os'
import { mkdtemp, rm, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { world } from '../data/layers/index.ts'
import { fresh } from '../src/systems/collection.ts'
import { progress } from '../src/systems/story.ts'

const dir='reports/field/qa'
const events=['elder','jade1','jade2','jade3','villager','herb1','herb2','tablet','ore1','ore2','altar','seal']
const save={version:1,safeAnchor:{layer:'surface',id:'meadow'},position:world.layers.surface.anchors.meadow,
  yaw:0,openedChests:[],visitedRegions:['pine-clearing'],events,collection:fresh(10)}

test('舆图选择商人、溪市实走、交易与读档',async t=>{
  const cacheDir=await mkdtemp(join(tmpdir(),'skylands-w04-'))
  const server=await createServer({cacheDir,server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
  t.after(async()=>{await server.close();await rm(cacheDir,{recursive:true,force:true})})
  await server.listen()
  const browser=await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  const viewport={width:1440,height:900}
  const page=await browser.newPage({viewport})
  t.diagnostic(JSON.stringify({browser:browser.version(),cpu:cpus()[0]?.model,viewport}))
  page.setDefaultTimeout(13000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('skylands.save')))
  const capture=async label=>{
    if(process.env.SKY_FIELD_QA==='1') {
      await mkdir(dir,{recursive:true})
      await page.screenshot({path:dir+'/'+label+'.png'})
    }
  }
  const ready=layer=>page.locator('#hint[data-layer="'+layer+'"][data-state="接地"]').waitFor({state:'attached'})
  const atlas=page.locator('#atlas')
  const dialog=page.locator('#field-dialog')
  const prompt=page.locator('#prompt')
  try {
    await page.goto(server.resolvedUrls.local[0]+'?trial')
    await ready('surface')
    await page.evaluate(s=>localStorage.setItem('skylands.save',JSON.stringify(s)),{
    version:1,safeAnchor:{layer:'sky',id:'camp'},position:world.layers.sky.anchors.camp,
    yaw:0,openedChests:[],visitedRegions:['windward']
  })
    await page.reload()
    await ready('sky')
    await page.keyboard.press('m')
    await atlas.waitFor()
    assert.ok(await atlas.locator('[data-warp=market]').isDisabled())
    await capture('atlas')
    await atlas.locator('[data-track=trader]').click()
    if(await atlas.isVisible())await page.keyboard.press('Escape')
    await atlas.waitFor({state:'hidden'})
    await page.locator('#field-path').filter({hasText:/前往溪水县/}).waitFor()
    await page.evaluate(snapshot=>localStorage.setItem('skylands.save',JSON.stringify(snapshot)),save)
    await page.reload()
    await ready('surface')
    await page.keyboard.down('w')
    try {
      await page.waitForFunction(()=>Number(document.querySelector('#hint').dataset.z)<=-50.8)
    }finally{await page.keyboard.up('w')}
    await prompt.filter({hasText:/钱婆婆|杂货商/}).waitFor()
    await capture('street')
    await page.keyboard.press('e')
    await dialog.waitFor()
    await capture('shop')
    const goods=dialog.locator('button').filter({hasText:/50.*碎银|碎银.*50/}).first()
    await goods.click()
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('skylands.save')).collection.stones===60)
    const purchase=await read()
    assert.deepEqual(purchase.events,events)
    assert.deepEqual(purchase.collection,fresh(60))
    assert.ok(purchase.campaign.length>0)
    t.diagnostic(JSON.stringify({campaign:purchase.campaign,coinsBefore:progress(events).bag.铜钱,stonesAfter:purchase.collection.stones}))
    await capture('bought')
    await page.reload()
    await ready('surface')
    const after=await read()
    assert.deepEqual(after.collection,purchase.collection)
    assert.deepEqual(after.campaign,purchase.campaign)
    await page.keyboard.press('b')
    const bag=page.locator('#journal[open]')
    await bag.waitFor()
    await capture('bag')
    assert.match(await bag.innerText(),/碎银\s*×\s*60/)
    assert.match(await bag.innerText(),/铜钱\s*×\s*460/)
    await page.keyboard.press('Escape')
    await bag.waitFor({state:'hidden'})
    for (const [hour,phenomenon] of [[14,'雨'],[20,'夜晚']]){
      await page.keyboard.press('m')
      await atlas.locator('[data-hour="'+hour+'"]').click()
      await page.locator('#field-path').filter({hasText:phenomenon}).waitFor()
      await capture('time-'+hour)
    }
    for (const [id,layer] of [['camp','sky'],['market','surface']]) {
      await page.keyboard.press('m')
      await atlas.locator('[data-warp="'+id+'"]').click()
      await ready(layer)
      await page.waitForFunction(id=>JSON.parse(localStorage.getItem('skylands.save')).safeAnchor.id===id,id)
      assert.deepEqual((await read()).collection,purchase.collection)
    }
    await page.reload()
    await ready('surface')
    assert.ok(Math.abs(+(await page.locator('#hint').getAttribute('data-z'))+49)<.3)
    await capture('market-restored')
    await page.keyboard.press('e')
    await dialog.waitFor()
    for(let i=0;i<4;i++) await goods.click()
    const afterSpending=await read()
    assert.equal(afterSpending.collection.stones,260)
    await goods.click()
    assert.match(await dialog.innerText(),/铜钱不足/)
    assert.deepEqual(await read(),afterSpending)
    assert.deepEqual(errors,[])
  }catch(error){
    t.diagnostic(JSON.stringify({errors,hud:await page.locator('body').innerText()}))
    await capture('failure')
    throw error
  }
})
