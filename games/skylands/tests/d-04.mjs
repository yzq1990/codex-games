import test from 'node:test'
import assert from 'node:assert/strict'
import {progress, quests, targets, dialogue, inscription} from '../src/systems/story.ts'

test('商队案七段目标与旧事件兼容，关卡凭证、药材、账页仅按进度结算',()=>{
  assert.equal(quests.length,7)
  assert.deepEqual(quests.slice(0,2).map(q=>q.title),['初入江湖','失踪的商队'])
  assert.doesNotMatch(JSON.stringify([quests,targets,dialogue,inscription]), /灵玉|修仙|炼气|云灵草|阵眼|灵石|天宫|三界/)
  assert.equal(dialogue.altar[1],'先拨左扣')
  const path=['elder','jade1','jade2','jade3','villager','herb1','herb2','tablet','ore1','ore2','altar','seal']
  assert.deepEqual(quests.flatMap(q=>q.ids),path)
  let events=[]
  for (const [i,id] of path.entries()) {
    const state=progress(events)
    const marker=state.active.find(p=>p.id===id)
    assert.equal(marker?.layer,i<7?'surface':i<11?'depths':'sky',id)
    if(i===0) assert.match(marker.name,/周伯/)
    if(i===4) assert.match(marker.name,/阿芷/)
    events.push(id)
    assert.deepEqual(progress([...events,id]).events,events)
  }
  const end=progress(events)
  assert.equal(end.realm,'义士')
  assert.equal(end.xp,1000)
  assert.equal(end.bag.铜钱,560)
  for(const item of ['货签','账页','止血草'])assert.equal(end.bag[item]??0,0)
})
