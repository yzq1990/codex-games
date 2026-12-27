import test from 'node:test'
import assert from 'node:assert/strict'
import { canopy } from '../src/core/canopy.ts'
import { landmarks } from '../src/core/landmarks.ts'
import { createHoist, axle, chainInset } from '../src/core/hoist.ts'
import { world } from '../data/layers/index.ts'
test('四个铁链悬点对齐不动的顶棚，出口留空', () => {
  const boxes = [],
    colliders = []
  const box = (...args) => boxes.push(args)
  canopy(0, 0, box, landmarks(box), (...args) => colliders.push(args))
  assert.equal(colliders.length, 5)
  const hoist = createHoist()
  for (const height of [100, 80, 30, 0, 100]) {
    hoist.setHeight(height)
    const anchors = boxes.filter(
      ([x, y, z]) =>
        Math.abs(x) === chainInset &&
        Math.abs(z) === chainInset &&
        y + world.layers.sky.originY === axle,
    )
    assert.equal(anchors.length, 4)
  }
  assert.ok(
    colliders.every(
      ([x, y, z]) => y > 5 || Math.min(Math.abs(x), Math.abs(z)) > 3,
    ),
  )
  hoist.dispose()
})
