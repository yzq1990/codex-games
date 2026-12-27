import test from 'node:test'
import assert from 'node:assert/strict'
import { names } from '../src/core/map.ts'
import { world } from '../data/layers/index.ts'
import { routes } from '../data/entities/field.ts'

test('溪水县开局，三地通过关道和矿道双向连接，驿站锚点保持兼容', () => {
  assert.deepEqual(world.start, { layer: 'surface', id: 'meadow' })
  assert.deepEqual(names, { sky: '皇城山道', surface: '溪水县', depths: '东山矿场' })
  assert.deepEqual(world.portals.map(p => [p.from.layer,p.to.layer].join('/')).sort(),
    ['depths/surface','sky/surface','surface/depths','surface/sky'])
  assert.deepEqual(routes.map(r=>r.id).sort(),
    ['camp','grotto','market','meadow','ridge','summit','trail','updraftLanding'])
  for(const r of routes) {
    assert.deepEqual([r.x,r.y,r.z], world.layers[r.layer].anchors[r.id])
    assert.doesNotMatch(r.name,/升降台|天空|浮岛|天宫|云桥岛/)
  }
})
