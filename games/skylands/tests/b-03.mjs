import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, PerspectiveCamera } from 'three'
import { atmosphere } from '../src/effects/atmosphere.ts'
test('三层气氛十轮释放', () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera(),
    initial = scene.onBeforeRender
  for (let i = 0; i < 10; i++)
    for (const id of ['sky', 'surface', 'depths']) {
      const stop = atmosphere(scene, camera, id)
      assert.ok(scene.fog)
      assert.ok(
        scene.children.find((obj) => obj.isDirectionalLight && obj.castShadow),
      )
      stop()
      assert.equal(scene.children.length, 0)
      assert.equal(scene.onBeforeRender, initial)
      assert.equal(scene.fog, null)
    }
})
