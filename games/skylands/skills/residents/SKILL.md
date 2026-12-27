---
name: residents
description: 居民作息、市场需求、邻里关系和场景状态交接。新增顾客或邻居、写台词、做订单和关系事件、调整日程，或居民行为与账目对不上时使用。
---

# 居民与市集

## 先读
`docs/STATE.md#residents`；`src/systems/life.ts`、`folk.ts`、`yard.ts`（customers）、`src/art/delivery.ts`。

## 写一个居民要回答
- 靠什么过活，缺什么，什么时候在哪儿，下雨去哪儿。
- 玩家帮了会怎样，玩家没来又怎样（生活照常继续）。
- 关系变深后解锁什么：台词、订单、菜谱或地点。
- 说话像他自己：称呼、行当用语，单句不超过 30 字。

```ts
export interface ResidentEvent {
  residentId: string
  minTie: 0 | 1 | 2 | 3
  served: string // 玩家已供货时的台词
  absent: string // 玩家缺席时的台词
}
```

## 硬约束
- `customers` 的顺序对应旧档熟悉度和场景造型，不能重排或插队。
- 存档中的关系是固定 6 位（`[0-3]{6}`）。增加顾客前必须先做存档迁移，否则整条小院记录会回到初值。
- 交易结果由游戏时钟和账目决定，不能由渲染时钟决定。
- 读档、离场、重入不能多发货物。

## 验收
已供货与缺席两条路线的提示、动作、库存、关系一致。运行 folk-01、folk-art、yard-01、yard-art；场景变更留两种尺寸截图并记录时间点。
