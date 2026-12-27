---
name: traversal
description: Skylands 角色碰撞与落点验证时使用。
---

# 角色碰撞与落点验证

1. 对照 contracts/runtime.ts 核对米、秒、Y 轴。
2. 使用固定步长验证不同渲染帧率下的落地、斜坡和跳跃。
3. 测试复位后首跳，逐物理帧记录 grounded 与最高点，禁止以固定等待时间判断着地。
