import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4 } from 'three'
import { cloudBanks } from '../src/systems/lift.ts'
test('穿云时中心留空，结束释放材质和网格', () => {
  const veil = cloudBanks(),
    m = new Matrix4()
  for (let i = 0; i < veil.count; i++) {
    veil.getMatrixAt(i, m)
    const [x, y, z] = m.elements.slice(12)
    assert.ok(y >= 55 && y <= 69 && Math.hypot(x, z) > 12)
  }
  let n = 0
  for (const obj of [veil.geometry, veil.material])
    obj.addEventListener('dispose', () => n++)
  veil.dispose()
  assert.equal(n, 2)
})
