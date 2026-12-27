import test from 'node:test'
import assert from 'node:assert/strict'
import { court } from '../data/layers/court.ts'
import { radii } from '../data/layers/index.ts'

test('宫城宽100米深80米，十殿不越界且不重叠', () => {
  const { width, depth, z, main, wings } = court
  assert.deepEqual([width, depth, wings.length], [100, 80, 9])
  assert.ok(Math.hypot(width / 2, Math.abs(z) + depth / 2) < radii.sky)
  const all = [main, ...wings]
  assert.equal(new Set(all.map((a) => a.name)).size, 10)
  for (const a of all) {
    assert.ok(
      Math.abs(a.x) + a.width / 2 < width / 2 &&
        Math.abs(a.z - z) + a.depth / 2 < depth / 2,
    )
    for (const b of all)
      if (a !== b)
        assert.ok(
          Math.abs(a.x - b.x) > (a.width + b.width) / 2 ||
            Math.abs(a.z - b.z) > (a.depth + b.depth) / 2,
        )
  }
})
