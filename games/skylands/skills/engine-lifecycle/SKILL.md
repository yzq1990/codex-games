---
name: engine-lifecycle
description: Skylands 引擎启动与资源管理时使用。
---

# 引擎启动与资源管理

1. 读取 contracts/runtime.ts，明确渲染器与物理世界唯一所有者。
2. 等待 Rapier 初始化后创建场景，物理按固定步长推进，切回前台限制补帧。
3. 重复启动和销毁十次，记录监听器、画布和内存计数。
