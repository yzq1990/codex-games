import test from 'node:test'
import assert from 'node:assert/strict'
import { InstancedMesh } from 'three'
import { landmarks } from '../src/core/landmarks.ts'
import { village } from '../src/art/village.ts'
test('水车转动，街道和桥梁留空', () => {
  const root = new InstancedMesh(),
    box = () => {},
    place = () => false
  const solids = []
  village(box, place, landmarks(box, undefined, place), (...values) =>
    solids.push(values),
  )(root)
  assert.ok(solids.length >= 20)
  for (const [x, , z, w, , d] of solids) {
    assert.ok(Math.abs(x + 34) > w / 2 + 2)
    for (const lane of [-51, -81]) assert.ok(Math.abs(z - lane) > d / 2 + 1)
  }
  const wheel = root.getObjectByName('village-wheel')
  const start = wheel.rotation.z
  root.userData.animate(2)
  assert.notEqual(wheel.rotation.z, start)
  root.dispose()
  assert.equal(root.userData.animate, undefined)
})
