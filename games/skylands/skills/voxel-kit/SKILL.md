---
name: voxel-kit
description: Skylands 村县建筑、人物与生产状态表现时使用。新增房屋、树木、摊位、人物、作物或牲畜造型，调整比例与配色，或画面遮挡、掉帧时使用。
---

# 建筑、人物与生产状态表现

## 先读
`docs/STATE.md#village`；`src/art/`（village、yard、field、delivery）。

## 风格与尺度
- 唐宋民间风貌：木构、夯土、茅草与瓦，布衣市井。不用仙宫、法阵、发光符文。
- 以约 1.7 米的角色胶囊为基准（建议值）：门高约 2.1 米，摊台约 1 米，主路不窄于 3 米。
- 原点放在地面中心。

## 步骤
1. 灰盒确认尺寸、朝向、通行和遮挡。
2. 复用几何体与材质，大量重复物用 InstancedMesh。
3. 视觉和碰撞分开，碰撞体尽量简单。
4. 状态由账目驱动，造型不自己记数：

```ts
export type CropStage = 0 | 1 | 2 | 3 // 空地、已播、已浇、可收
export type ShowCrop = (stage: CropStage) => void
```

每个状态在玩家常用视角下要一眼能分清。

## 验收
两种视口的玩家视角截图；房屋树冠不长期遮住目标；记录 `renderer.info.render` 的 calls 和 triangles 前后值；离场后资源释放。运行 yard-art、folk-art、life-art。
