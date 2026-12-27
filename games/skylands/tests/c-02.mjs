import { Scene } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { court } from '../data/layers/court.ts'
import { prepareRegion } from '../src/world/region.ts'
import { relief } from '../src/core/relief.ts'
import { createCharacter } from '../src/physics/index.ts'

test('十殿三纵四横双向步行穿越', async (t) => {
  const layer = 'sky'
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
  for (const dx of [-34, 0, 34]) {
    hero.warp([court.x + dx, height, 0])
    walk(2, -86, -1, height)
    walk(2, 0, 1, height)
  }
  for (const z of new Set(court.wings.map((h) => h.z))) {
    hero.warp([court.x - 51, height, z])
    walk(0, court.x + 51, 1, height)
    walk(0, court.x - 51, -1, height)
  }
})
