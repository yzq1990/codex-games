import test from 'node:test'
import assert from 'node:assert/strict'
import {readYard,encodeYard,work,quote,isOpen,yardAt} from '../src/systems/yard.ts'
import {parseSave} from '../src/save/index.ts'

const initial=()=>readYard([])
function step(state,action,coins=0,day=1,favor=0) {
  const result=work(Object.freeze(state),action,coins,day,favor)
  assert.notEqual(result.yard,state,action+' should be accepted')
  const value=encodeYard(result.yard)
  const parsed=parseSave(JSON.stringify({
    version:1,safeAnchor:{layer:'surface',id:'meadow'},position:[-34,0,0],yaw:0,visitedRegions:[],
    openedChests:[],campaign:['clock:480','smith',value]
  }))
  assert.equal(parsed.status,'ok')
  const restored=readYard(parsed.data.campaign)
  assert.deepEqual(restored,result.yard)
  assert.ok(Number.isSafeInteger(result.cost) && coins>=result.cost)
  assert.equal(restored.net,state.net-result.cost)
  return {...result,yard:restored}
}
function rejected(state,action,coins=0) {
  const result=work(Object.freeze(state),action,coins,1,0)
  assert.equal(result.yard,state,action+' should be refused')
  assert.equal(result.cost,0)
}

test('旧档和坏记录按借住初值恢复，空仓不可超支或凭空领取',()=>{
  const y=initial()
  assert.deepEqual([y.grain,y.crop,y.fed,y.duck,y.house,y.nest,y.eggs,y.sales],[3,0,false,false,false,0,0,0])
  assert.deepEqual(readYard(['clock:480','smith']),y)
  assert.deepEqual(readYard([encodeYard(y)+':bad']),y)
  for(const action of ['reap','water','collect','egg']) rejected(y,action)
  rejected(y,'duck',23)
  rejected(y,'house',99)
  const empty={...y,grain:0}
  for(const action of ['sow','feed','grain']) rejected(empty,action)
})

test('播种、浇水、喂鸡、过夜收割；每一步通过真实存档读写，禁止重复结算',()=>{
  let y=step(initial(),'sow').yard
  assert.deepEqual([y.crop,y.grain],[1,2])
  rejected(y,'sow')
  rejected(y,'reap')
  assert.notEqual(step(y,'rest').yard.crop,3,'未浇水不能成熟')
  y=step(y,'water').yard
  assert.equal(y.crop,2)
  rejected(y,'water')
  rejected(y,'reap')
  y=step(y,'feed').yard
  assert.deepEqual([y.fed,y.grain,y.nest],[true,1,0])
  rejected(y,'feed')
  y=step(y,'rest').yard
  assert.deepEqual([y.crop,y.nest,y.fed],[3,1,false])
  y=step(y,'reap',0,2).yard
  assert.deepEqual([y.grain,y.crop],[6,0])
  rejected(y,'reap')
  y=step(y,'collect',0,2).yard
  assert.deepEqual([y.nest,y.eggs],[0,1])
  rejected(y,'collect')
  assert.equal(step(y,'rest',0,2).yard.nest,0)
})

test('置屋添鸭按标价扣钱一次，鸡鸭须喂两份谷方能收三蛋',()=>{
  const house=step(initial(),'house',100)
  assert.equal(house.cost,100)
  assert.equal(house.yard.house,true)
  rejected(house.yard,'house',200)
  const duck=step(house.yard,'duck',24)
  assert.equal(duck.cost,24)
  assert.equal(duck.yard.duck,true)
  rejected(duck.yard,'duck',200)
  rejected({...duck.yard,grain:1},'feed')
  const fed=step(duck.yard,'feed').yard
  assert.equal(fed.grain,1)
  assert.equal(step(fed,'rest').yard.nest,3)
})

test('早市售货消耗货物，熟客加价，三笔与五笔上限分别跨日重置',()=>{
  for(const [house,limit] of [[false,3],[true,5]]){
    let y={...initial(),house,eggs:9,grain:14}
    for(let i=0;i<limit;i++){
      const action=i%2?'grain':'egg'
      const plain=step(y,action,0,2,0)
      const withFavor=step(y,action,0,2,2)
      assert.ok(plain.cost<0)
      const prices=quote(y,2,0)
      assert.equal(prices.limit,limit)
      assert.equal(plain.cost,-prices[action])
      assert.equal(withFavor.cost,plain.cost-2)
      assert.equal(plain.yard.orders,y.orders+Number(action===prices.wants))
      assert.equal(plain.yard.eggs,y.eggs-(action==='egg'?1:0))
      assert.equal(plain.yard.grain,y.grain-(action==='grain'?2:0))
      y=plain.yard
      assert.equal(y.sales,i+1)
    }
    rejected(y,'grain')
    rejected(y,'egg')
    y=step(y,'rest',0,2).yard
    assert.equal(y.sales,0)
    assert.equal(step(y,'egg',0,3).yard.sales,1)
  }
})

test('谷价和顾客偏好；购粮、喂养与有房收成',()=>{
  const y=initial()
  const prices=quote(y,2,0)
  assert.deepEqual([prices.egg,prices.grain,prices.wants],[15,6,'egg'])
  rejected(y,'buy',3)
  rejected(y,'buy',4)
  rejected(y,'buy',15)
  const bought=step(y,'buy',16)
  assert.equal(bought.cost,16)
  assert.equal(bought.yard.grain,5)
  const fed=step(y,'feed').yard
  rejected(fed,'duck',100)
  const ripe={...y,house:true,crop:3}
  assert.equal(step(ripe,'reap').yard.grain,10)
})

test('出摊仅六点到十八点，路上交互区域与菜畦、厨房、县集不重叠',()=>{
  for(const [minute,want] of [[359,false],[360,true],[1079,true],[1080,false]])assert.equal(isOpen(minute),want)
  for(const z of [-7,-12,-49,-60])assert.equal(yardAt(-34,z),undefined)
  assert.equal(yardAt(-34,-18),'yard')
  assert.equal(yardAt(-34,-39),'stall')
})

test('重载不改顾客，卖给三位对口顾客后次日保留口碑加价，邻里加价独立',()=>{
  let y={...initial(),grain:10,eggs:10}
  for(let i=0;i<3;i++){
    const q=quote(y,1,0)
    assert.deepEqual(quote(readYard([encodeYard(y)]),1,0),q)
    const order=step(y,q.wants,0,1,0)
    assert.equal(order.yard.orders,i+1)
    assert.equal(order.cost,q.wants==='egg'?-15:-10)
    y=order.yard
  }
  y=step(y,'rest',0,1).yard
  assert.equal(y.orders,3)
  assert.deepEqual([quote(y,2,0).egg,quote(y,2,1).egg,quote(y,2,2).egg],[16,16,18])
  const goods=step(y,'grain',0,2,2)
  assert.equal(goods.cost,-9)
  assert.equal(goods.yard.orders,3)
})

test('旧版 yard1 保留家产、库存与净收支，顾客关系从零开始',()=>{
  const old = readYard(['smith','yard1:9:3:1:1:1:6:5:2:8:-93'])
  assert.deepEqual(old,{
    ...initial(),grain:9,crop:3,fed:true,duck:true,house:true,nest:6,
    eggs:5,sales:2,orders:8,net:-93,ties:[0,0,0,0,0,0],
  })
  assert.deepEqual(readYard([encodeYard(old)]),old)
})

test('六位顾客分别记得按需成交，跨日征询有新台词，单人熟悉度上限三次',()=>{
  const people = new Set()
  for(let day=1;day<=6;day++){
    let y={...initial(),eggs:10,grain:20}
    const first=quote(y,day,0)
    assert.equal(first.visits,0)
    assert.ok(first.line.length>0)
    assert.equal(first.index,day-1)
    people.add(first.customer)
    const other=step(y,first.wants==='egg'?'grain':'egg',0,day).yard
    assert.deepEqual(other.ties,[0,0,0,0,0,0])
    for(let count=1;count<=4;count++){
      const before=y.ties.slice()
      y=step(y,first.wants,0,day).yard
      assert.deepEqual(y.ties,before.map((v,i)=>i===first.index?Math.min(3,v+1):v))
      assert.equal(quote(y,day,0).visits,0)
      for(let d=0;d<6;d++)y=step(y,'rest',0,day+d).yard
      const back=quote(y,day+6,0)
      assert.equal(back.customer,first.customer)
      assert.equal(back.visits,Math.min(count,3))
      assert.notEqual(back.line,first.line)
    }
  }
  assert.equal(people.size,6)
})
