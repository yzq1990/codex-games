import test from 'node:test'
import assert from 'node:assert/strict'
import { InstancedMesh } from 'three'
import { water } from '../src/effects/water.ts'
test('河湖、瀑布和雾滴覆盖范围与资源回收', () => {
  const root = new InstancedMesh()
  water(root)
  const stream = root.getObjectByName('river')
  const g = stream.geometry
  g.computeBoundingBox()
  assert.ok(
    g.boundingBox.max.y >= 21 &&
      g.boundingBox.min.x <= -108 &&
      g.boundingBox.max.x >= 112,
  )
  let n = 0
  for (const part of [stream, root.getObjectByName('mist')])
    for (const obj of [part, part.geometry, part.material])
      obj.addEventListener('dispose', () => n++)
  root.dispose()
  assert.equal(n, 6)
})
