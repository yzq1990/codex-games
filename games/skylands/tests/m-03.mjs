import test from 'node:test'
import assert from 'node:assert/strict'
import { garden, rise, tread, depth, reserved } from '../data/layers/garden.ts'

test('石阶与主路之间有铺路空间，两侧支路各自独立', () => {
  assert.equal(garden.length, 6)
  for (const a of garden) {
    assert.ok(Math.abs(a.z) > depth / 2 + a.steps * tread + 1.6)
    assert.ok(reserved(a.x, a.z))
    assert.ok(reserved(a.x, Math.sign(a.z) * 2))
    for (const b of garden)
      if (a !== b && a.z * b.z > 0)
        assert.ok(Math.abs(a.x - b.x) > (a.width + b.width) / 2)
  }
  assert.ok(rise < tread)
})

test('连续坡面两端与林地和台面齐平', async () => {
  const { landmarks } = await import('../src/core/landmarks.ts')
  for (const site of garden) {
    const blocks = []
    landmarks(
      () => {},
      (...args) => blocks.push(args),
    ).terrace(site)
    const [, y, z, , , d, , pitch] = blocks.find((b) => b[7])
    for (const side of [-1, 1]) {
      const endY =
        y + 0.1 * Math.cos(pitch) - ((side * d) / 2) * Math.sin(pitch)
      const endZ =
        z + 0.1 * Math.sin(pitch) + ((side * d) / 2) * Math.cos(pitch)
      const high = side === Math.sign(site.z)
      assert.ok(Math.abs(endY - (high ? site.steps * rise : 0)) < 1e-6)
      assert.ok(
        Math.abs(
          Math.abs(site.z - endZ) - depth / 2 - (high ? 0 : site.steps * tread),
        ) < 1e-6,
      )
    }
  }
})
