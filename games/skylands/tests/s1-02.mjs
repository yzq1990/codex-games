import test from 'node:test'
import assert from 'node:assert/strict'
import { world, islands, radii } from '../data/layers/index.ts'

test('三岛、林地、洞穴与锚点完整', () => {
  assert.equal(world.start.layer,'surface')
  assert.deepEqual(Object.keys(world.layers).sort(),['depths','sky','surface'])
  for (const [id, layer] of Object.entries(world.layers)) {
    assert.equal(layer.id,id)
    assert.ok(new Set(layer.regions).size >= (id === 'sky' ? 3 : 1))
    assert.ok(Object.keys(layer.anchors).length)
    for (const [key,vec] of Object.entries(layer.anchors)) {
      assert.ok(key.trim())
      assert.equal(vec.length,3)
      assert.ok(vec.every(Number.isFinite))
    }
  }
})

test('层内互通假设下，每个有向通道都有有效落点，各层可达并能返程', () => {
  const valid = a => assert.ok(Object.hasOwn(world.layers[a.layer].anchors,a.id))
  valid(world.start)
  assert.equal(new Set(world.portals.map(p=>p.id)).size,world.portals.length)
  for (const p of world.portals) {
    valid(p.from)
    valid(p.to)
    assert.ok(p.id.trim())
    for (const q of world.portals.filter(q=>q.from.layer === p.to.layer)) {
      const anchors = world.layers[p.to.layer].anchors
      assert.notDeepEqual(anchors[p.to.id],anchors[q.from.id])
    }
  }
  for (const origin of Object.keys(world.layers)) {
    const seen = new Set([origin])
    for (const layer of seen) {
      for (const p of world.portals) if (p.from.layer === layer) seen.add(p.to.layer)
    }
    assert.equal(seen.size,3)
  }
})

test('扩大后的三层半径、桥间距和锚点边界余量', () => {
  for (const [layer, old] of Object.entries({sky:36, surface:55, depths:45})) {
    assert.ok(Math.abs((radii[layer]/old)**2-10)<1e-10)
  }
  assert.deepEqual(islands, [[-244,0,0],[0,0,0],[244,0,0]])
  const {camp,drop,updraftLanding} = world.layers.sky.anchors
  assert.deepEqual(camp,islands[0])
  assert.deepEqual(drop,islands[2])
  assert.deepEqual(updraftLanding,[238,0,0])
  const distance = ([x,,z], [u,,v]) => Math.hypot(x-u, z-v)
  for (let i=1; i<islands.length; i++) {
    assert.ok(distance(islands[i-1], islands[i]) > 2*radii.sky, `第 ${i} 座桥两端岛屿重叠或相切`)
  }
  for (const [id, layer] of Object.entries(world.layers)) {
    const centers = id === 'sky' ? islands : [[0,0,0]]
    for (const [name, point] of Object.entries(layer.anchors)) {
      const nearest = Math.min(...centers.map(center => distance(point, center)))
      assert.ok(radii[id]-nearest >= 2, `${id}/${name} 距边界不足 2 米`)
    }
  }
})
