import test from 'node:test'
import assert from 'node:assert/strict'
import { readYard, work } from '../src/systems/yard.ts'
import { readMarket, prices, supply } from '../src/systems/market.ts'

test('只倒卖谷子不应盈利', () => {
  let yard = readYard([])
  let market = readMarket([])
  let coins = 4
  for (let day = 1; day <= 30; day++) {
    for (let n = 0; n < 8; n++) {
      const bought = work(yard, 'buy', coins, day, 0)
      const stocked = supply(market, 'buy', 480, false)
      if (bought.cost <= 0 || !stocked) break
      const sold = work(bought.yard, 'grain', coins - bought.cost, day, 0, prices(stocked, 480))
      if (sold.cost >= 0) break
      coins -= bought.cost + sold.cost
      yard = sold.yard
      market = supply(stocked, 'grain', 480, false) ?? stocked
    }
    yard = work(yard, 'rest', coins, day, 0).yard
    market = supply(market, 'rest', 480, false) ?? market
  }
  assert.ok(coins <= 4, `倒卖 30 天后有 ${coins} 文`)
})

test('本金充足，熟客、引荐、晴雨和缺粮时最高报价也不能套利', () => {
  const y = {...readYard([]), grain:0, orders:3}
  assert.equal(work(y,'buy',15,1,2).yard,y)
  const bought = work(y,'buy',16,1,2)
  assert.equal(bought.cost,16)
  for (const minute of [480,840]) for(let grain=0;grain<8;grain++) {
    const sale = work(bought.yard,'grain',0,1,2,prices({...readMarket([]),grain},minute))
    assert.equal(sale.yard.grain,0)
    assert.ok(sale.cost < 0 && sale.yard.net <= 0)
  }
})

for(const strategy of ['倒卖','种养','混合']) test(strategy+'三十日',()=>{
  let y=readYard([]), m=readMarket([]), duck, house
  const history=[]
  for(let day=1;day<=30;day++){
    function run(action){
      const next=supply(m,action,480,false)
      if(!next)return false
      const r=work(y,action,64+y.net,day,0,prices(m,480),m.bonus)
      if(r.yard===y)return false
      y=r.yard
      m=next
      return true
    }
    const before=y.net
    if(strategy==='倒卖'){
      for(let n=0;n<3 && run('buy');n++)assert.ok(run('grain'))
      assert.ok(y.net<=before)
    }else{
      run('reap');run('collect');run('sow');run('water');run('feed')
      if(strategy==='混合' && y.grain>=3){run('bake');run('deliver')}
      while(run('egg')){}
      while(y.grain>=4 && run('grain')){}
    }
    run('rest')
    if(strategy!=='倒卖'){
      if(run('duck'))duck=day
      if(run('house'))house=day
    }
    history.push(y.net-before)
    assert.ok(64+y.net>=0)
  }
  console.log({strategy,history,duck,house})
})
