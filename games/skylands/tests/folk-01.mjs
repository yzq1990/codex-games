import test from 'node:test'
import assert from 'node:assert/strict'
import { act, readLife, encodeLife } from '../src/systems/life.ts'
import { trade, readFolk, encodeFolk, stallAt } from '../src/systems/folk.ts'
import { parseSave } from '../src/save/index.ts'

const initial=()=>({life:readLife([]),folk:readFolk([])})
function step({life,folk},action){
  const result=trade(Object.freeze(life),Object.freeze(folk),action)
  const campaign=['clock:480',encodeLife(result.life),encodeFolk(result.folk),'smith']
  const parsed=parseSave(JSON.stringify({version:1,safeAnchor:{layer:'surface',id:'meadow'},position:[-34,0,0],yaw:0,
    visitedRegions:[],openedChests:[],campaign}))
  assert.equal(parsed.status,'ok')
  const events=parsed.data.campaign
  const saved={life:readLife(events),folk:readFolk(events)}
  assert.deepEqual(saved,result)
  return saved
}
function refused(state,action){
  const result=trade(Object.freeze(state.life),Object.freeze(state.folk),action)
  assert.equal(result.life,state.life)
  assert.equal(result.folk,state.folk)
}
test('旧档无渔获，空手不能煮汤、送礼、卖鱼或售汤',()=>{
  const s=initial()
  assert.deepEqual(readFolk(['smith','clock:480']),s.folk)
  const {fish,soup,favor,caught}=s.folk
  assert.deepEqual([fish,soup,favor,caught],[0,0,0,0])
  for(const action of ['cook','gift','sell','soup'])refused(s,action)
})
test('每日三尾上限，卖鱼不返还次数，跨日重置且保留余鱼',()=>{
  let s=initial()
  for(let i=1;i<=3;i++){
    s=step(s,'fish')
    assert.deepEqual([s.folk.fish,s.folk.caught],[i,i])
  }
  refused(s,'fish')
  refused(s,'cook')
  s=step(s,'sell')
  assert.equal(s.life.coins,12)
  assert.equal(s.folk.fish,2)
  refused(s,'fish')
  s=step(s,'rest')
  assert.deepEqual([s.life.day,s.folk.caught,s.folk.fish],[2,0,2])
  assert.equal(step(s,'fish').folk.fish,3)
})
test('两菜一鱼煮两碗，赠一售一，次晨桂婶回赠菜种',()=>{
  let s=initial()
  s.life=act(s.life,'harvest')
  refused(s,'cook')
  s=step(step(s,'fish'),'cook')
  assert.deepEqual([s.life.veg,s.folk.fish,s.folk.soup],[0,0,2])
  refused(s,'cook')
  s=step(s,'gift')
  assert.deepEqual([s.folk.soup,s.folk.favor],[1,1])
  refused(s,'gift')
  s=step(s,'soup')
  assert.deepEqual([s.folk.soup,s.life.coins,s.life.seed],[0,26,false])
  refused(s,'soup')
  s=step(s,'rest')
  assert.deepEqual([s.life.day,s.life.seed,s.folk.favor,s.folk.caught],[2,true,1,0])
  s.life=act(s.life,'harvest')
  assert.equal(s.life.veg,2)
  assert.equal(step(step(step(s,'fish'),'cook'),'gift').folk.favor,2)
})
test('村道交互分区，只有带鱼汤且在营业时间才改用多货交易',()=>{
  const {folk}=initial()
  assert.equal(stallAt(-34,-7,480,folk),undefined)
  assert.equal(stallAt(-34,-12,480,folk),'kitchen')
  assert.equal(stallAt(-34,-60,480,folk),'river')
  assert.equal(stallAt(-34,-49,480,folk),undefined)
  for(const items of [{...folk,fish:1},{...folk,soup:1}]){
    assert.equal(stallAt(-34,-49,359,items),undefined)
    assert.equal(stallAt(-34,-49,360,items),'market')
    assert.equal(stallAt(-34,-49,1079,items),'market')
    assert.equal(stallAt(-34,-49,1080,items),undefined)
  }
})
