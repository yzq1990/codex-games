import { Scene } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { garden, rise } from '../data/layers/garden.ts'
import { prepareRegion } from '../src/world/region.ts'
import { relief } from '../src/core/relief.ts'
import { createCharacter } from '../src/physics/index.ts'

test('六条支路步行上下、主路及药箱可达', async (t) => {
  await R.init()
  const physics = new R.World({ x: 0, y: -9.81, z: 0 })
  const region = prepareRegion({ physics, scene: new Scene() }, relief, {
    layer: 'surface',
    id: 'meadow',
  })
  const hero = createCharacter(physics, region.spawn)
  t.after(() => {
    hero.dispose()
    region.dispose()
    physics.free()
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
  for (const { x, z, steps } of garden) {
    hero.warp([x, 0, 0])
    walk(2, z, Math.sign(z), steps * rise)
    walk(2, 0, -Math.sign(z), 0)
  }
  hero.warp([-70, 0, 0])
  walk(0, 70, 1, 0)
  hero.warp([0, 0, 0])
  walk(2, -10, -1, 0)
})
