import { Scene } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { palaces } from '../src/core/palaces.ts'
import { prepareRegion } from '../src/world/region.ts'
import { relief } from '../src/core/relief.ts'
import { createCharacter } from '../src/physics/index.ts'

for (const [layer, { x, z, halfWidth, name }] of Object.entries(palaces))
  test(name + ' 四门双向通行，墙面阻挡', async (t) => {
    await R.init()
    const physics = new R.World({ x: 0, y: -9.81, z: 0 })
    const region = prepareRegion({ physics, scene: new Scene() }, relief, {
      layer,
      id: layer === 'sky' ? 'camp' : 'meadow',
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
    const height = region.spawn[1]
    hero.warp([x, height, 0])
    walk(2, z - 16, -1, height)
    walk(2, 0, 1, height)
    hero.warp([x - halfWidth - 3, height, z])
    walk(0, x + halfWidth + 3, 1, height)
    walk(0, x - halfWidth - 3, -1, height)
    hero.warp([x + 8, height, z + 14])
    for (let i = 0; i < 75; i++) {
      const pose = hero.step({ move: [0, 1], jumpPressed: false }, 1 / 60)
      physics.step()
      assert.ok(pose.position[2] > z + 10)
    }
  })
