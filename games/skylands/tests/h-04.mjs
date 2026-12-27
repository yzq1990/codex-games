import test from 'node:test'
import assert from 'node:assert/strict'
import { validCollection } from '../contracts/collection.ts'
import { fresh } from '../src/systems/collection.ts'
test('不可装备未获得或所属卡池错误的藏品，校验保底顺序', () => {
  const c = fresh()
  assert.ok(validCollection(c))
  c.slots[0] = 13
  assert.ok(!validCollection(c))
  c.levels[13] = 1
  assert.ok(!validCollection(c))
  c.slots = [-1, 13, -1]
  assert.ok(validCollection(c))
  c.pity[1] = [1, 0, 0]
  assert.ok(!validCollection(c))
})
