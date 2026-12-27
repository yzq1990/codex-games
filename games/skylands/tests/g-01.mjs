import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Box3 } from 'three'
import { grove, monster } from '../src/art/grove.ts'
test('黑风寨可移除，首领高旗显著高于普通山贼', () => {
  const scene = new Scene()
  const dispose = grove(scene)
  assert.ok(scene.getObjectByName('黑风寨'))
  const height = ['bud', 'wolf', 'elder'].map(
    (kind) => new Box3().setFromObject(monster(kind)).max.y,
  )
  assert.ok(height[2] > 3.5 && height[0] < 2 && height[1] < 2)
  dispose()
  assert.equal(scene.children.length, 0)
  assert.equal(scene.fog, null)
})
