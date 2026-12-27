import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = name => readFileSync(new URL('../'+name,import.meta.url),'utf8')
test('浏览器标题和开场界面明确《山河行》，不以悬案或修行为主题',()=>{
  assert.match(source('index.html'),/<title>山河行[^<]*<\/title>/)
  assert.match(source('src/core/title.ts'),/山河行/)
  for(const path of ['index.html','src/core/title.ts'])
    assert.doesNotMatch(source(path),/驿路疑云|三界初醒|修仙|灵石|抽卡/)
})
test('舆图允许地点追踪，不显示或处理瞬移入口',()=>{
  const field=source('src/systems/field.ts')
  assert.match(field,/追踪/)
  assert.doesNotMatch(field,/data-warp|data\.warp|api\.warp\s*\(|传送|瞬移/)
})
