---
name: layer-lighting
description: Skylands 昼夜晴雨、光照与视听反馈时使用。涉及天色、曝光、雨效、环境音、交互音效和粒子、洞内明暗的任何改动都适用。
---

# 昼夜晴雨、光照与视听反馈

## 先读
`src/effects/weather.ts`（climate、worldMinutes）、`src/effects/atmosphere.ts`、`src/effects/score.ts`。

## 约定
- 天气由世界时钟和区域确定性推导：同一分钟结果相同，刷新不能重抽。
- 时段之间用渐变过渡，跨午夜不跳变；地下不下雨。
- 表现层只读天气和事件，不修改价格、库存和存档。价格的天气加成归 `src/systems/market.ts`。

## 步骤
1. 写出时段 × 天气的对照表：天色、主光强度、雾、环境音。
2. 一次性反馈用事件驱动，持续效果按区域挂载、离开时释放。

```ts
export type Feedback =
  | { kind: 'trade'; coins: number }
  | { kind: 'harvest'; amount: number }
  | { kind: 'weather'; rain: boolean }
export type Play = (event: Feedback) => void
```

3. 音频在首次用户操作后启动，遵守静音和音量设置。
4. 颜色之外再给文字或形状提示，雨天和夜晚仍能看清可交互物。

## 验收
抽查清晨、正午、黄昏、夜晚、雨中和矿道；重复进出 10 次对象数不增长。运行 `node --test tests/w-01.mjs tests/v-03.mjs`。
