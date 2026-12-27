---
name: livelihood
description: 农事、摆摊、经营平衡、跨日与交易回滚。改价格、产量、库存、限额、花钱目标，新增作物或货品，或怀疑能刷钱、经济太快太慢时使用。
---

# 生计与账目

## 先读
结算只看相关函数：`life.ts` act、`folk.ts` trade、`yard.ts` quote/work、`market.ts` prices/supply，以及 `main.ts` 的 exchange、manageYard、commitDay（均在 `src/`）。

## 分工
策划定数值与边界 → systems 实现 → save 核兼容 → QA 独立验算。

## 不变量
1. 钱、货、次数要么全部生效，要么全部不变；写档失败回滚内存。
2. 任何“只买只卖、不生产”的策略不得盈利。
3. 余额和库存不为负，不超上限；重复提交只结算一次。
4. 自然跨日与主动休息结果一致（差异需写明）。

## 步骤
1. 列出每个动作的钱、货、限额、熟客度前后值。
2. 覆盖边界：差 1 文、刚好够、库存空、库存满、闭市、当日最后一单。
3. 模拟三种策略（只倒卖、只种养、混合）各 30 天，记录每日收益、达成各花钱目标的天数。
4. 产出结论时区分实测和推断，不擅自改设计数值。

## 守门测试
保存为 `tests/economy.test.ts`。当前代码下应当失败（已知套利），修复后转绿，并在 `studio.json` 登记。

```ts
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
```

运行：`node --experimental-strip-types --test tests/economy.test.ts`。另按影响范围跑 life-01、folk-01、yard-01、qa-market。
