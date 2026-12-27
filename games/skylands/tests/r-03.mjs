import {tmpdir} from 'node:os'
import {mkdtemp, rm} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'

test('分层配乐与探索音效经交互启动、可暂停和静音、离场清理及无 Web Audio 降级', async t => {
  // Concurrent Vite servers must not publish optimised dependencies to one directory.
  const cacheDir = await mkdtemp(join(tmpdir(),'skylands-vite-'))
  const server = await createServer({cacheDir,server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
  t.after(async () => {
    await server.close()
    await rm(cacheDir, {recursive:true,force:true})
  })
  await server.listen()
  const browser = await chromium.launch({channel:'chrome'})
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const url = server.resolvedUrls.local[0]
  await page.route(url, route => route.fulfill({ contentType:'text/html', body:'<button>play</button>' }))
  await page.goto(url)
  // Measure actual Web Audio samples at the output bus. The test tab routes them
  // through a zero gain node so its own mix is not played to the desktop.
  const count = await page.evaluate(async () => {
    const contexts = [], outputs = new Map()
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (target, ...args) {
      if (!(target instanceof AudioDestinationNode)) return connect.call(this,target,...args)
      if (!outputs.has(target)) {
        const meter = this.context.createAnalyser()
        const silent = this.context.createGain()
        silent.gain.value = 0
        connect.call(meter, silent)
        connect.call(silent, target)
        outputs.set(target, meter)
      }
      connect.call(this,outputs.get(target),...args)
      return target
    }
    const NativeContext = window.AudioContext
    window.AudioContext = class extends NativeContext {
      constructor(...args) {
        super(...args)
        contexts.push(this)
      }
    }
    const audio = await import('/src/effects/score.ts')
    const score = audio.createScore()
    score.volume(.8,.8,false)
    score.scene('title')
    score.cue('select')
    const peak = ms => new Promise(resolve => {
      const start = performance.now(), buf = new Float32Array(2048)
      let max = 0
      const timer = setInterval(() => {
        for (const analyser of outputs.values()) {
          if (analyser.context.state !== 'running') continue
          analyser.getFloatTimeDomainData(buf)
          for (const v of buf) max = Math.max(max, Math.abs(v))
        }
        if (performance.now() - start >= ms) {
          clearInterval(timer)
          resolve(max)
        }
      }, 10)
    })
    document.querySelector('button').onclick = () => score.unlock()
    window.qa = { audio, score, peak, contexts }
    return contexts.length
  })
  assert.equal(count,0,'启动前不创建音频上下文')
  await page.getByRole('button').click()
  const out = await page.evaluate(async () => {
    const {audio, score, peak, contexts} = window.qa
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
    const active = await peak(1700)
    score.pause(true)
    await wait(650)
    const paused = await peak(200)
    score.pause(false)
    for (const id of ['sky','surface','depths','battle','ending']) score.scene(id)
    score.volume(0,1,false)
    await wait(600)
    for (const id of ['select','pickup','quest','step','jump','land','portal','shop','breakthrough','victory'])
      score.cue(id)
    const effects = await peak(600)
    score.volume(1,1,true)
    await wait(850)
    score.cue('select')
    const muted = await peak(300)
    audio.setEffectsVolume(.5)
    score.dispose()
    score.dispose()
    await wait(150)
    window.AudioContext = undefined
    window.webkitAudioContext = undefined
    const silent = audio.createScore()
    await silent.unlock()
    silent.scene('sky')
    silent.cue('pickup')
    silent.dispose()
    return {active,paused,effects,muted,contexts:contexts.map(c => c.state)}
  })
  t.diagnostic(JSON.stringify(out))
  assert.ok(out.active > 1e-5, '交互后应有配乐')
  assert.ok(out.paused < 1e-5, '暂停后应静音')
  assert.ok(out.effects > 1e-5, '关闭配乐后仍有事件音效')
  assert.ok(out.muted < 1e-5, '静音后事件和背景音乐不得发声')
  assert.ok(out.contexts.length > 0 && out.contexts.every(state => state === 'closed'))
  assert.deepEqual(errors,[])
})
