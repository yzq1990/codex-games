---
name: traversal
description: Skylands 角色碰撞与落点验证时使用。涉及移动、疾行、跳跃、斜坡、台阶、卡墙、穿地、出生点、复位和新建筑碰撞体时使用。
---

# 角色碰撞与落点验证

## 先读
`contracts/runtime.ts`（Character、Pose）、`src/physics/index.ts`。单位为米、秒，Y 轴向上。

## 现有参数
步速 6，疾行 10.5，起跳 8，重力 24，最大坡度 45°，贴地吸附 0.18；低于最后支撑面 8 米复位。传感器不算实体。改任何一项都要重走全部路线。

## 步骤
1. 出生点、传送点、新锚点先过 `canStand`。
2. 用固定 1/60 步长逐帧记录 grounded、最高点和落点。
3. 覆盖：正面与斜向撞墙、墙角、15° 缓坡上下、走出平台、复位后首跳。

```ts
export function settle(character: Character, world: { step(): void }, limit = 120): number {
  const idle = { move: [0, 0] as const, look: [0, 0] as const, jumpPressed: false, interactPressed: false }
  for (let tick = 0; tick < limit; tick++) {
    if (character.step(idle, 1 / 60).grounded) return tick
    world.step()
  }
  throw new Error('角色未着地')
}
```

4. 禁止用固定等待时间判断是否着地。

## 验收
30、60、144 帧下结果一致。运行 `node --test tests/s1-04.mjs tests/r-09.mjs`。
