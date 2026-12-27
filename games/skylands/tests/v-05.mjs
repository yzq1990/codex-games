import { Scene } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { prepareRegion } from '../src/world/region.ts'
import { relief } from '../src/core/relief.ts'
import { createCharacter } from '../src/physics/index.ts'

test('林地过桥上山并原路返回', async (t) => {
  await R.init()
  const physics = new R.World({ x: 0, y: -9.81, z: 0 })
  const region = prepareRegion({ physics, scene: new Scene() }, relief, {
    layer: 'surface',
    id: 'meadow',
  })
  const hero = createCharacter(physics, region.spawn)
  const pending = new Set()
  region.terrain.traverse((obj) => {
    for (const item of [
      obj.geometry,
      obj.material,
      obj.isInstancedMesh ? obj : null,
    ]) {
      if (!item) continue
      pending.add(item)
      item.addEventListener('dispose', () => pending.delete(item))
    }
  })
  t.after(() => {
    hero.dispose()
    region.dispose()
    physics.free()
    assert.deepEqual(
      [...pending].map((o) => o.name),
      [],
    )
  })
  function walk(axis, to, dir, height) {
    for (let i = 0; i < 1800; i++) {
      const pose = hero.step(
        { move: axis === 0 ? [dir, 0] : [0, -dir], jumpPressed: false },
        1 / 60,
      )
      physics.step()
      if ((pose.position[axis] - to) * dir >= 0) {
        assert.ok(
          Math.abs(pose.position[1] - height) < 0.06,
          String(pose.position),
        )
        return
      }
      if (i === 1799) assert.fail('受阻 ' + pose.position + ' 目标 ' + to)
    }
  }
  for (const dir of [-1, 1]) {
    if (dir < 0) walk(2, -145, dir, 24)
    else {
      walk(2, -66, dir, 1.2)
      walk(2, 0, dir, 0)
    }
  }
  for (const [to, dir] of [
    [39.4, 1],
    [-39.5, -1],
  ]) {
    walk(0, to, dir, 0)
    let grounded = 0
    for (let i = 0; i < 60; i++) {
      const pose = hero.step({ move: [0, 0], jumpPressed: false }, 1 / 60)
      physics.step()
      if (pose.grounded) grounded++
    }
    assert.ok(grounded > 50, '通道停步后应稳定接地 ' + grounded)
  }
})
