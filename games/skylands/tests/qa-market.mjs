import assert from 'node:assert/strict'
import {readMarket, encodeMarket, prices, room, supply} from '../src/systems/market.ts'
import {readLife, act, encodeLife} from '../src/systems/life.ts'
import {readFolk, trade} from '../src/systems/folk.ts'
import {readYard, work, quote, isOpen} from '../src/systems/yard.ts'

const dry = 480, rain = 840
const start = Object.freeze({vegetables:0,sell:0,soup:0,egg:1,grain:3,seeds:1,bonus:0})
const full = {vegetables:3,sell:3,soup:3,egg:6,grain:8,seeds:1,bonus:1}
assert.deepEqual(readMarket([]),start)
assert.deepEqual(readMarket(['smith',encodeLife(readLife([]))]),start)
assert.equal(encodeMarket(full),'market1:3:3:3:6:8:1:1')
assert.deepEqual(readMarket(['smith',encodeMarket(full)]),full)
for(const k of Object.keys(full))
  assert.deepEqual(readMarket([encodeMarket({...full,[k]:full[k]+1})]),start)
for(const bad of ['','0:0:0','1:2:0:3:3:1:0:0','1:0:0:-1:2:1:0'])
  assert.deepEqual(readMarket(['market1:'+bad]),start)
assert.deepEqual([359,360,1079,1080].map(isOpen),[false,true,true,false])
assert.deepEqual(prices(start,dry),{rain:false,vegetables:30,sell:12,soup:26,egg:0,grain:0})
assert.deepEqual(prices(start,rain),{rain:true,vegetables:30,sell:11,soup:30,egg:-1,grain:1})
assert.deepEqual(prices(full,dry),{rain:false,vegetables:24,sell:9,soup:20,egg:-2,grain:-2})
assert.deepEqual(prices({...start,egg:0,grain:2},rain),{rain:true,vegetables:30,sell:11,soup:30,egg:1,grain:3})
for(const item of ['vegetables','sell','soup','egg','grain']){
  let m = start
  for(let i=start[item]; i<full[item]; i++){
    assert.equal(room(m,item),full[item]-i)
    m = supply(Object.freeze(m),item,dry,false)
    assert.deepEqual(m,{...start,[item]:i+1})
  }
  assert.equal(room(m,item),0)
  assert.equal(supply(m,item,dry,false),undefined)
}
let empty=start
for(let i=2;i>=0;i--){
  empty=supply(empty,'buy',dry,false)
  assert.equal(empty.grain,i)
}
assert.equal(supply(empty,'buy',dry,false),undefined)
for(const action of ['seed','seeds']){
  const sold=supply(empty,action,dry,false)
  assert.equal(sold.seeds,0)
  for(const retry of ['seed','seeds'])assert.equal(supply(sold,retry,dry,false),undefined)
  assert.deepEqual(supply(sold,'sleep',dry,false),{...start,vegetables:1,grain:2})
}
assert.deepEqual(supply(full,'rest',dry,true),{vegetables:2,sell:1,soup:1,egg:5,grain:8,seeds:1,bonus:1})
console.log('OK old saves, malformed entries, stock limits, replenishment, opening hours and price table')

const life=act(readLife([]),'harvest'), folk=readFolk([])
for(const delivered of [true,false]){
  let m=start, l=life
  for(let day=1;day<=2;day++){
    const player=day===1 && delivered
    if(player){
      l=trade(l,folk,'vegetables',prices(m,dry)).life
      m=supply(m,'vegetables',dry,false)
      assert.equal(l.coins,30)
      assert.equal(trade(l,folk,'vegetables',prices(m,dry)).life,l)
    }
    assert.equal(l.delivered,player)
    m=supply(m,'rest',dry,l.delivered)
    l=trade(l,folk,'rest').life
    const history=[encodeLife(l),encodeMarket(m)]
    l=readLife(history)
    m=readMarket(history)
    assert.equal(l.day,day+1)
    assert.equal(l.yesterday,player?'player':'neighbor')
    assert.equal(l.coins,delivered?30:0)
    assert.equal(m.vegetables,day-Number(delivered))
    assert.equal(prices(m,dry).vegetables,30-2*(day-Number(delivered)))
  }
}
console.log('OK player and neighbor supply over two nights with reload')
for(const [minute,fish,soup,egg,grain,bonus] of [[dry,12,26,15,10,0],[rain,11,30,14,11,1]]){
  const rate=prices(start,minute)
  const goods={...folk,fish:1,soup:1}
  for(const [item,amount] of [['sell',fish],['soup',soup]]){
    const sale=trade(life,goods,item,rate)
    assert.equal(sale.life.coins,amount)
    assert.equal(sale.folk[item==='sell'?'fish':'soup'],0)
  }
  const yard={...readYard([]),eggs:1}
  for(const [item,day,amount] of [['egg',2,egg],['grain',1,grain]]){
    assert.equal(quote(yard,day,0,rate)[item],amount)
    assert.equal(work(yard,item,0,day,0,rate).yard.net,amount)
  }
  let y=work(yard,'sow',0,1,0).yard
  y=work(y,'water',0,1,0).yard
  let m=supply(start,'water',minute,false)
  for(let day=1;day<=2;day++){
    y=work(y,'rest',0,day,0).yard
    m=readMarket([encodeMarket(supply(m,'rest',dry,false))])
    assert.equal(m.bonus,bonus)
  }
  const harvest=work(y,'reap',0,3,0,prices(m,dry),m.bonus).yard
  assert.equal(harvest.grain,yard.grain-1+5+bonus)
  assert.equal(work(harvest,'reap',0,3,0).yard,harvest)
  assert.equal(supply(m,'reap',dry,false).bonus,0)
}
console.log('OK fair and rainy trades, delayed harvest bonus and repeat protection')
