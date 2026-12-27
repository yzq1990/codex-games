---
name: layer-streaming
description: Skylands 村县、道路与区域加载时使用。涉及区域切换、通道、锚点、prepareRegion、createJourney、加载取消、掉出地图或切换后资源残留时使用。
---

# 村县、道路与区域加载

## 先读
`contracts/world.ts`、`data/layers/`、`src/world/index.ts`、`src/world/region.ts`。`sky/surface/depths` 只是兼容 ID，不代表恢复悬浮岛设定。

## 切换事务
1. `prepare` 候选区域，期间旧区域保持可用。
2. 校验层标识和落点可站立。
3. 同步 `commit`；抛错时旧场景必须完好。
4. 释放落选或旧区域。迟到的结果只释放，不提交。

加载中拒绝第二次触发。`dispose` 要幂等。

## 新增区域清单
- 在 `WorldDef` 登记锚点和双向通道。
- 用图遍历确认每处都能返回起点：

```ts
export function reachable(start: LayerId, portals: readonly Portal[]): Set<LayerId> {
  const seen = new Set<LayerId>([start])
  for (const id of seen)
    for (const p of portals) if (p.from.layer === id) seen.add(p.to.layer)
  return seen
}
```

- 网格坐标用层内局部值，碰撞体加 `originY`，两者不要混用。

## 验收
十轮往返，碰撞体和几何体数量回到基线；覆盖取消、失败、重复触发。运行 `node --test tests/s1-02.mjs tests/s1-05.mjs`。
