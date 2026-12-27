import { chromium } from 'playwright-core'
import { createServer } from 'vite'
export async function pageFor(t) {
  const server = await createServer({ server: { port: 0 } })
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(async () => {
    await browser.close()
    await server.close()
  })
  const p = await browser.newPage({ viewport: { width: 960, height: 640 } })
  await p.goto(server.resolvedUrls.local[0] + '?trial=grove')
  await p.waitForSelector('#grove[data-phase="ready"]')
  return p
}
