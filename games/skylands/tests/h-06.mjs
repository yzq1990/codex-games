import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/systems/collection.ts'
import { createSaveStore } from '../src/save/index.ts'
test('旧档延续、升级后保留并拒绝无效扣款', () => {
  const data = {
    version: 1,
    safeAnchor: { layer: 'sky', id: 'camp' },
    position: [-244, 0, 0],
    yaw: 0,
    visitedRegions: [],
    events: ['elder'],
    openedChests: ['grove.elder.seal'],
  }
  let raw = JSON.stringify(data)
  const store = createSaveStore({
    getItem: () => raw,
    setItem: (_, v) => (raw = v),
  })
  assert.deepEqual(store.load().data, data)
  const next = { ...data, collection: fresh(100) }
  assert.equal(store.write(next), 'saved')
  assert.equal(store.write({ ...next, collection: fresh(-1) }), 'unavailable')
  assert.deepEqual(store.load().data, next)
})
