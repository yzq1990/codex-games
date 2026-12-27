import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'

const server = await createServer({ server: { port: 5329 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const temp = mkdtempSync(tmpdir() + '/skylands-')
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + '?trial')
  await page.waitForSelector('#hint[data-layer]')
  const layouts = await page.evaluate(async () => {
    const { relief } = await import('/src/core/relief.ts')
    return [
      ['sky', -244, -35],
      ['surface', -54, -35],
      ['surface', 0, -36],
      ['surface', 24, -22],
      ['surface', -24, -18],
    ].map(([id, x, z], i) => {
      const root = relief(id, () => {})
      root.userData.refresh({ position: { x, z } })
      const parts = []
      for (const mesh of [root, ...root.children]) {
        for (let j = 0; j < mesh.count; j++) {
          const m = Array.from(
            mesh.instanceMatrix.array.subarray(16 * j, 16 * j + 16),
          )
          m[12] -= x
          m[14] -= z
          if (
            Math.abs(m[12]) > (i < 2 ? 21 : 11) ||
            Math.abs(m[14]) > (i < 2 ? 16 : 12)
          )
            continue
          if (mesh === root && m[13] < -0.15) continue
          const color =
            mesh === root
              ? Array.from(mesh.instanceColor.array.subarray(j * 3, j * 3 + 3))
              : null
          parts.push([mesh.name, m, color])
        }
      }
      return parts
    })
  })
  const input = temp + '/layout.json'
  writeFileSync(input, JSON.stringify(layouts))
  execFileSync(
    '/Applications/Blender.app/Contents/MacOS/Blender',
    [
      '-b',
      '-t',
      '2',
      '--python-exit-code',
      '1',
      '-P',
      'assets/models/estate.py',
      '--',
      input,
    ],
    { stdio: 'inherit' },
  )
} finally {
  await browser.close()
  await server.close()
  rmSync(temp, { recursive: true })
}
