import assert from 'node:assert/strict'
import test from 'node:test'
import { readSave, writeSave, clearSave } from '../src/save.ts'

const sample = { layer: 'depths', x: -1.25, z: 2.5, stars: ['sky', 'surface'] }

function mockStorage(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const data = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: k => data.get(k) ?? null,
      setItem: (k, value) => data.set(k, value),
      removeItem: k => data.delete(k)
    }
  })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  return data
}

test('three layers round-trip, stars deduplicate, restart preserves unrelated data', t => {
  const data = mockStorage(t)
  data.set('other', 'keep')
  assert.equal(readSave(), null)
  for (const layer of ['sky', 'surface', 'depths']) {
    writeSave({ ...sample, layer, stars: [...sample.stars, 'sky'] })
    assert.deepEqual(readSave(), { ...sample, layer })
  }
  clearSave()
  assert.equal(readSave(), null)
  assert.deepEqual([...data], [['other', 'keep']])
})

test('corrupt saves fail closed and invalid updates preserve the last valid save', t => {
  const data = mockStorage(t)
  writeSave(sample)
  const [key] = data.keys()
  for (const patch of [{layer:'moon'}, {stars:['moon']}, {stars:null}, {x:'1'}, {z:NaN}, {x:Infinity}]) {
    writeSave({...sample, ...patch})
    assert.deepEqual(readSave(), sample)
    data.set(key, JSON.stringify({...sample, ...patch}))
    assert.equal(readSave(), null)
    writeSave(sample)
  }
  data.set(key, '{')
  assert.equal(readSave(), null)
  data.set(key, JSON.stringify({...sample, stars:['surface', 'surface']}))
  assert.deepEqual(readSave().stars, ['surface'])
})

test('blocked localStorage does not prevent playing or restarting', t => {
  mockStorage(t)
  Object.defineProperty(globalThis, 'localStorage', {get() { throw new Error('denied') }})
  assert.equal(readSave(), null)
  writeSave(sample)
  clearSave()
})
