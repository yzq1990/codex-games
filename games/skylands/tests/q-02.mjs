import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import {createMarker} from '../src/art/quest.ts'

test('九类目标可见、脚底在原点，模型形状或配色不同',()=>{
  const looks = new Set()
  for (const kind of ['elder','villager','jade','herb','tablet','ore','altar','seal','chest']) {
    const group = createMarker(kind)
    assert.ok(group.isGroup,kind)
    assert.deepEqual(group.position.toArray(),[0,0,0])
    group.updateMatrixWorld(true)
    const bounds = new Box3()
    const parts = []
    group.traverseVisible(node=>{
      if (!node.isMesh) return
      const materials = [node.material].flat().filter(m=>m.visible && m.opacity>0)
      if (!materials.length) return
      const box = new Box3().setFromObject(node)
      bounds.union(box)
      parts.push([box.min.toArray(),box.max.toArray(),materials.map(m=>m.color?.getHex()),node.geometry.type])
    })
    assert.ok(parts.length,kind)
    assert.ok(Math.abs(bounds.min.y)<0.001,kind+' 下沿 '+bounds.min.y)
    assert.ok(bounds.getSize(new Vector3()).toArray().every(n=>Number.isFinite(n)&&n>0),kind)
    looks.add(JSON.stringify(parts))
  }
  assert.equal(looks.size,9)
})
