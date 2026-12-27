---
name: landmark-data
description: 村县地标、居民、摊位与交互数据。新增或移动地点、调整交互半径、营业时段、地名、舆图标记，或按 E 提示错乱、点位重叠时使用。
---

# 村县交互数据

## 先读
`docs/STATE.md#village`；现有点位在 `src/systems/yard.ts`（yardPlaces、yardAt）、`src/systems/folk.ts`（destinations、stallAt）、`data/entities/`。

## 步骤
1. 复用已发行的 ID。地名可以改显示文字，ID 含义不能变。
2. 新点位按数据描述，判定范围和展示名放在一起：

```ts
export interface Spot {
  id: string
  name: string
  label: string
  x: number // 米
  z: number
  radius: number
  open?: { from: number; to: number } // 当日分钟
}
export const overlaps = (a: Spot, b: Spot): boolean =>
  Math.hypot(a.x - b.x, a.z - b.z) < a.radius + b.radius
```

3. 核对营业边界：359、360、1079、1080 分钟。
4. 从村口步行到点位，确认可达、能返回、提示只出现一个。

## 不变量
- 两个交互圈重叠时必须有明确的优先级。
- 数据层不创建渲染器、网格或物理对象。
- 往返不依赖剧情进度。

## 验收
刷新、离场重入、跨日后奖励不重复。运行 `node --test tests/life-town.mjs tests/w-02.mjs`。
