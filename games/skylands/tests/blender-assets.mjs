import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
export function validate(file, names) {
  const data = readFileSync('assets/models/' + file + '.glb')
  const doc = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)))
  assert.equal(data.toString('ascii', 0, 4), 'glTF')
  assert.equal(data.length, data.readUInt32LE(8))
  for (const name of names.split(' ')) {
    const node = doc.nodes.find((n) => n.name === name)
    assert.ok(node, name)
    const parts = doc.meshes[node.mesh].primitives
    assert.equal(parts.length, 1)
    const { attributes, indices } = parts[0]
    const pos = doc.accessors[attributes.POSITION]
    assert.equal(pos.count, doc.accessors[attributes.COLOR_0].count)
    assert.equal(pos.count, doc.accessors[attributes.NORMAL].count)
    assert.ok(pos.max[1] > pos.min[1])
    console.log(name, doc.accessors[indices].count / 3, 'triangles')
  }
}
