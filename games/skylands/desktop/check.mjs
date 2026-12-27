// Launch the staged application itself, using throwaway storage, then relaunch it.
import { _electron as electron } from 'playwright-core'
import { mkdtemp, rm, mkdir, readFile, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const profiles = await mkdtemp(join(tmpdir(), 'skylands-package-'))
const folder = 'reports/release/shell'
const exe = resolve('release', process.platform === 'win32'
  ? 'windows-x64/Skylands.exe' : 'macos-arm64/Skylands.app/Contents/MacOS/Skylands')
const errors = []
await mkdir(folder,{recursive:true})
async function verify(platform) {
  const root = resolve('release',platform)
  const data = JSON.parse(await readFile(root+'.json','utf8'))
  let total = 0
  for(const [file, hash] of Object.entries(data.files)) {
    const bytes = await readFile(join(root,file))
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,file)
    total += bytes.length
  }
  assert.equal(total,data.bytes)
  assert.ok(total < 1_500_000_000)
  console.log(platform,data.version,total,'verified')
}
async function run(round) {
  const game = await electron.launch({ executablePath:exe,
    args:['--user-data-dir='+profiles], timeout:20000 })
  try {
    const win = await game.firstWindow({timeout:15000})
    win.setDefaultTimeout(16000)
    const info = await game.evaluate(({app,BrowserWindow})=>({
      path:app.getPath('userData'), version:app.getVersion(),
      windows:BrowserWindow.getAllWindows().length, electron:process.versions.electron
    }))
    assert.equal(await realpath(info.path),await realpath(profiles))
    assert.equal(info.windows,1)
    console.log('isolated',round,info.version,info.electron)
    win.on('pageerror',e=>errors.push(e.message))
    win.on('console',m=>{ if(m.type()==='error') console.log('renderer',m.text().slice(0,250)) })
    await win.waitForLoadState('domcontentloaded')
    assert.ok(win.url().startsWith('skylands://game/'))
    const env = await win.evaluate(()=>[typeof window.require,typeof window.process,
      typeof window.skylandsDesktop?.quit,location.protocol])
    assert.deepEqual(env,['undefined','undefined','function','skylands:'])
    const play = win.locator('#title-screen [data-menu=play]')
    if (process.env.SKY_SHELL_BASELINE) await win.locator('#trial').click()
    else {
      await play.waitFor()
      await win.screenshot({path:folder+'/desktop-home.png'})
      await play.click()
    }
    await win.locator('#hint[data-state="接地"]').waitFor()
    const quest = win.locator('#quest')
    if (round===1) {
      await quest.filter({hasText:'初入江湖'}).waitFor()
      await win.keyboard.press('e')
      await win.locator('#journal[open]').waitFor()
      await win.keyboard.press('Enter')
    }
    await quest.filter({hasText:'失踪的商队'}).waitFor()
    assert.deepEqual(await win.evaluate(()=>JSON.parse(localStorage.getItem('skylands.save')).events),['elder'])
    assert.ok(await win.evaluate(()=>performance.getEntriesByType('resource')
      .every(r=>r.name.startsWith('skylands://game/') || /^(data|blob):/.test(r.name))))
    if (round===2) {
      await win.screenshot({path:folder+'/desktop-resume.png'})
      const finished = game.waitForEvent('close', {timeout:12000})
      await win.evaluate(()=>window.skylandsDesktop.quit()).catch(()=>{})
      await finished
    }
    assert.deepEqual(errors,[])
  } finally {
    await game.close().catch(()=>{})
  }
}
try {
  for(const key of ['macos-arm64','windows-x64']) await verify(key)
  await run(1)
  await run(2)
  console.log('Cold start, chapter save, cross-process resume and exit passed on',process.platform,process.arch)
} finally {
  await rm(profiles,{recursive:true,force:true,maxRetries:3})
}
