import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import R from '@dimforge/rapier3d-compat'
import {Vector3} from 'three'
import {world} from '../data/layers/index.ts'

test('实际相机距离随遮挡缩短，移除墙后恢复', async t=>{
  const {cameraDistance} = await import('../src/main.ts')
  await R.init()
  const physics = new R.World({x:0,y:-9.81,z:0})
  t.after(()=>physics.free())
  const distance = ()=>cameraDistance(physics,new Vector3(3,2,1),new Vector3(0,0,16))
  physics.step()
  assert.equal(distance(),16)
  const wall = physics.createCollider(R.ColliderDesc.cuboid(2,2,0.5).setTranslation(3,2,5.5))
  physics.step()
  const blocked = distance()
  console.log({blocked})
  assert.ok(blocked>0 && blocked<4)
  physics.removeCollider(wall,true)
  physics.step()
  assert.equal(distance(),16)
})

test('实机转向、前进、失焦与刷新恢复', async t=>{
  const server = await createServer({server:{host:'127.0.0.1',port:0}})
  t.after(()=>server.close())
  await server.listen()
  const browser = await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  console.log(browser.version(),'1440x900')
  page.setDefaultTimeout(10000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0]+'?trial')
  const read = ()=>page.locator('#hint').evaluate(el=>({...el.dataset}))
  async function checkSpawn(layer,[x,,z]) {
    await page.locator('#hint[data-state="接地"]').waitFor()
    const state = await read()
    console.log(state)
    assert.equal(state.layer,layer)
    assert.ok(Math.hypot(state.x-x,state.z-z)<0.2)
    assert.ok(+state.distance>0 && +state.distance<=16.01)
  }
  await checkSpawn('surface',world.layers.surface.anchors.meadow)
  const original = await read()
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(()=>+document.querySelector('#hint').dataset.yaw >= Math.PI/2-0.07)
  await page.keyboard.up('ArrowRight')
  const rotated = await read()
  assert.ok(+rotated.yaw>+original.yaw && Math.abs(rotated.yaw-Math.PI/2)<0.25)
  await page.keyboard.down('w')
  await page.waitForFunction(x=>+document.querySelector('#hint').dataset.x>x+1,+rotated.x)
  const stopped = await page.evaluate(async ()=>{
    window.dispatchEvent(new Event('blur'))
    const pos = ()=>({...document.querySelector('#hint').dataset})
    const before = pos()
    const start = performance.now()
    do { await new Promise(resolve=>requestAnimationFrame(resolve)) } while (performance.now()-start<350)
    return [before,pos()]
  })
  await page.keyboard.up('w')
  const [before,after] = stopped
  console.log({rotated,before,after})
  assert.ok(+before.x>+rotated.x+1 && Math.abs(before.z-rotated.z)<0.5)
  assert.ok(Math.hypot(after.x-before.x,after.z-before.z)<0.1)
  const position = world.layers.sky.anchors.camp
  await page.evaluate(data=>localStorage.setItem('skylands.save',JSON.stringify(data)),{
    version:1,safeAnchor:{layer:'sky',id:'camp'},position,yaw:0,
    openedChests:[],visitedRegions:['pine-clearing']
  })
  await page.reload()
  await checkSpawn('sky',position)
  assert.deepEqual(errors,[])
})
