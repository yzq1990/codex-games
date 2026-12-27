import test from 'node:test'
import assert from 'node:assert/strict'
import { InstancedMesh } from 'three'
import { mountains } from '../src/art/mountains.ts'
test('山脉留出东西大道与登山通道', () => {
  const root = new InstancedMesh(),
    rocks = []
  mountains(root, (...args) => rocks.push(args))
  assert.ok(rocks.length > 100)
  for (const [x, , z, w, , d] of rocks) {
    assert.ok(Math.abs(z) - d / 2 >= 5)
    assert.ok(Math.abs(x + 34) - w / 2 >= 15)
  }
  root.getObjectByName('青崖').geometry.computeBoundingBox()
  assert.ok(root.getObjectByName('青崖').geometry.boundingBox.max.y > 30)
  root.dispose()
})
