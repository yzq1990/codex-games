import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3 } from 'three'
import { spirit } from '../src/art/spirit.ts'
test('猎犬和信鸽各六档，几何范围有限', () => {
  for (const fox of [true, false])
    for (let r = 0; r < 6; r++) {
      const pet = spirit(fox, r)
      pet.traverse((o) => o.userData.animate?.(2))
      const box = new Box3().setFromObject(pet)
      assert.ok(!box.isEmpty() && box.max.length() < 4 && box.min.length() < 4)
    }
})
