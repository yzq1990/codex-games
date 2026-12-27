import { chromium } from 'playwright-core'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  p.on('pageerror', console.error)
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await p.goto('http://localhost:5196/?trial=grove')
  await p.waitForSelector('#grove', { timeout: 12000 })
  const shot = (name) =>
    p.screenshot({ path: 'reports/grove/' + name + '.png' })
  await shot('intro')
  await p.keyboard.press('Enter')
  await p.waitForTimeout(2750)
  await shot('field')
  await p.keyboard.down('j')
  await p.keyboard.press('1')
  await p.waitForTimeout(260)
  await shot('slash')
  await p.keyboard.press('Escape')
  await shot('pause')
} finally {
  await browser.close()
}
