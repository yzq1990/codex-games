import test from 'node:test'
import assert from 'node:assert/strict'
import { profile } from '../src/save/profiles.ts'
import { fresh } from '../src/systems/collection.ts'

const original = {
  version: 1,
  safeAnchor: { layer: 'sky', id: 'camp' },
  position: [-244, 0, 0],
  yaw: 0,
  visitedRegions: ['windward'],
  openedChests: [],
  events: ['elder'],
}
const current = {
  ...original,
  played: 300,
  savedAt: 1797848362000,
  collection: fresh(270),
  campaign: [],
}
const ok = data => ({status: 'ok', data})
function fixture() {
  const values = new Map([['skylands.save', JSON.stringify(original)]])
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, text) => values.set(key, text),
    removeItem: key => values.delete(key),
  }
  return { values, storage, slot: n => profile(n, storage) }
}

test('旧主档不搬迁，三个槽位及上一次成功快照互不影响', () => {
  const {slot, values} = fixture()
  assert.deepEqual(slot(1).load(), ok(original))
  assert.deepEqual(slot(2).load(), {status:'empty'})
  assert.deepEqual(slot(3).load(), {status:'empty'})
  assert.equal(slot(1).write(current), 'saved')
  assert.deepEqual(JSON.parse(values.get('skylands.save')), current)
  assert.deepEqual(slot(1).backup(), ok(original))
  assert.equal(slot(2).write({...current, played: 888}), 'saved')
  assert.equal(slot(3).write({...current, played: 900}), 'saved')
  assert.equal(slot(1).restart(), true)
  assert.equal(slot(1).load().status, 'empty')
  assert.deepEqual(slot(1).backup(), ok(current))
  assert.equal(slot(1).restore(), true)
  assert.deepEqual(slot(1).load(), ok(current))
  assert.equal(slot(2).load().data.played, 888)
  assert.equal(slot(3).load().data.played, 900)
})

test('备份能恢复损坏的快照，未来版本即便有备份也不自动覆盖', () => {
  const {slot, values} = fixture()
  const first = slot(1)
  assert.equal(first.write(current), 'saved')
  values.set('skylands.save', '{')
  assert.equal(first.load().status, 'invalid')
  assert.equal(first.write(current), 'unavailable')
  assert.equal(values.get('skylands.save'), '{')
  assert.equal(first.restore(), true)
  assert.deepEqual(first.load(), ok(original))
  assert.equal(first.write(current), 'saved')
  const future = JSON.stringify({...current, version:27})
  values.set('skylands.save', future)
  assert.equal(first.load().status, 'unsupported')
  assert.equal(first.write(original), 'unavailable')
  assert.equal(first.restore(), false)
  assert.equal(first.importText(JSON.stringify(original)), false)
  assert.equal(values.get('skylands.save'), future)
})

test('导出后可跨槽导入，损坏、未知版本与非法数值均不污染原档', () => {
  const {slot} = fixture()
  assert.equal(slot(2).exportText(), null)
  assert.equal(slot(2).write(current), 'saved')
  const payload = slot(2).exportText()
  assert.equal(typeof payload, 'string')
  assert.equal(slot(3).importText(payload), true)
  assert.deepEqual(slot(3).load(), ok(current))
  const invalid = [
    {version: 7}, {campaign: [null]}, {played: -2}, {savedAt:'today'},
    {collection: fresh(-1)}, {position:[2,4]}, {safeAnchor:{layer:'sea',id:'bay'}},
  ]
  for (const bad of ['{','null', ...invalid.map(x => JSON.stringify({...original, ...x}))]) {
    assert.equal(slot(3).importText(bad), false)
    assert.deepEqual(slot(3).load(), ok(current))
  }
})

test('存储不可用或容量不足时不报告成功、不丢主档', () => {
  const {slot, storage} = fixture()
  const denied = () => {throw Error('storage denied')}
  storage.setItem = denied
  assert.equal(slot(1).write(current), 'unavailable')
  assert.equal(slot(1).importText(JSON.stringify(current)), false)
  assert.equal(slot(1).restart(), false)
  assert.deepEqual(slot(1).load(), ok(original))
  storage.removeItem = storage.getItem = denied
  assert.equal(slot(1).load().status, 'unavailable')
  assert.equal(slot(1).write(current), 'unavailable')
  assert.equal(slot(1).restore(), false)
  assert.equal(slot(1).restart(), false)
  assert.equal(slot(1).importText(JSON.stringify(current)), false)
})

test('同槽的过期会话不可覆盖进度，导入、重开及恢复需以当前文件为准', () => {
  const {slot} = fixture()
  const old = slot(1)
  assert.deepEqual(old.load(), ok(original))
  assert.equal(slot(1).write(current), 'saved')
  assert.equal(old.write(original), 'unavailable')
  assert.equal(old.importText(JSON.stringify(original)), false)
  assert.equal(old.restore(), false)
  assert.equal(old.restart(), false)
  assert.deepEqual(slot(1).load(), ok(current))
  assert.deepEqual(slot(1).backup(), ok(original))
})

test('备份写入后主档写入失败，上一份可恢复记录和当前档均保留', () => {
  const {slot, storage} = fixture()
  assert.equal(slot(1).write(current), 'saved')
  const commit = storage.setItem
  storage.setItem = (key, text) => {
    if (key === 'skylands.save') throw Error('quota')
    commit(key, text)
  }
  const journey = {...current, campaign:['village.1','village.2'],played:350}
  assert.equal(slot(1).write(journey), 'unavailable')
  assert.deepEqual(slot(1).load(), ok(current))
  assert.deepEqual(slot(1).backup(), ok(original))
  storage.setItem = commit
  assert.equal(slot(1).write(journey), 'saved')
  assert.deepEqual(slot(1).load(), ok(journey))
  assert.equal(slot(1).write({...journey,campaign:['village.1','village.1']}), 'unavailable')
  assert.deepEqual(slot(1).load(), ok(journey))
})
