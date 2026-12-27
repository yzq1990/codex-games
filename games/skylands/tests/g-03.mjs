import { pageFor } from './grove-browser.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
test('剑气与飘字按时消退，音效可静音', async (t) => {
  const p = await pageFor(t)
  await p.keyboard.press('m')
  assert.equal(
    await p.evaluate(() => localStorage.getItem('skylands.mute')),
    '1',
  )
  assert.deepEqual(
    await p.evaluate(async () => {
      const { strikes } = await import('/src/effects/strikes.ts')
      const T = await import('/node_modules/three/build/three.module.js')
      const host = document.createElement('section'),
        s = new T.Scene()
      const f = strikes(s, new T.PerspectiveCamera(), host)
      f.step(0.01, [
        { type: 'hit', x: 0, z: -3, value: 44 },
        { type: 'slash', x: 0, z: -2, r: 3, yaw: 0 },
      ])
      const has = host.textContent.includes('44')
      f.step(1, [])
      f.step(0.01, [])
      const gone = !host.textContent.includes('44')
      f.dispose()
      return [has, gone, host.children.length, s.children.length]
    }),
    [true, true, 0, 0],
  )
})
