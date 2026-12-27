import test from 'node:test'
import assert from 'node:assert/strict'
import { river, valley, villageReserve } from '../data/layers/valley.ts'
test('河岸连续，桥头在岸上，山道衔接观前平台', () => {
  const { axis, stairs, summit } = valley
  assert.ok(Math.abs(river(axis).z + 66) < 0.01 && river(axis).half < 5)
  assert.ok(river(56).half > 18)
  for (let x = -107; x < 112; x++) {
    const { z, half } = river(x)
    assert.ok(half > 0 && villageReserve(x, z))
    assert.ok(Math.abs(z - river(x - 1).z) < 1)
  }
  assert.equal(
    stairs.start - stairs.tread * stairs.count,
    summit.z + summit.depth / 2,
  )
})
