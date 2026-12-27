import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const dir = 'reports/journey/trial'
await mkdir(dir,{recursive:true})
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  const errors = []
  page.on('pageerror', e=>errors.push(e.message))
  const url = process.argv[2] ?? 'http://localhost:5179/?trial'
  console.log(browser.version(),url,'1440x900')
  await page.goto(url)
  async function state(name,timeout=10000) {
    await page.locator(`#hint[data-state="${name}"]`).waitFor({timeout})
    console.log(name)
  }
  await state('接地')
  await page.keyboard.press('Space')
  await state('起跳')
  await page.keyboard.press('r')
  await state('接地')
  await page.keyboard.press('Space')
  await state('起跳')
  await page.screenshot({path:dir+'/jump.png'})
  await state('接地')
  await page.keyboard.down('s')
  await state('坠落',30000)
  await page.screenshot({path:dir+'/fall.png'})
  await state('接地')
  await page.keyboard.up('s')
  await page.screenshot({path:dir+'/recovery.png'})
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
