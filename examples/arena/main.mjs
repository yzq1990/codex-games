// A second consumer of the same modules with a different pool and clock.
import { pick } from '../../shared/draw.mjs'
import { ready } from '../../shared/skills.mjs'
import assert from 'node:assert/strict'
const pool = [{id:'archer',cd:2},{id:'guard',cd:5}]
const ally = pick(pool,0.5)
assert.equal(ally.id,'guard')
assert.equal(ready(4,8,ally.cd),false)
assert.equal(ready(4,9,ally.cd),true)
console.log('双人竞技场复用抽卡与冷却模块通过')
