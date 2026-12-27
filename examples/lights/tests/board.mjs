import { toggle, solved } from '../src/board/index.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
const off = Array(9).fill(false)
test('角落不跨行',()=>assert.deepEqual(toggle(off,2),[false,true,true,false,false,true,false,false,false]))
test('中心及相邻四灯翻转，两次通关',()=>{
  const start = toggle(off,4)
  assert.equal(start.filter(Boolean).length,5)
  assert.equal(solved(start),false)
  assert.deepEqual(toggle(start,4),off)
  assert.equal(solved(toggle(start,4)),true)
})
