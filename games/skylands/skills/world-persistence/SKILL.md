---
name: world-persistence
description: Skylands 三档隔离与生计存档兼容时使用。
---

# 三档隔离与生计存档兼容

1. 对照 contracts/save.ts 区分空档、损坏、禁用和未来版本。
2. 仅在稳定落点写入，按实体 ID 去重，过渡中保留旧档。
3. 重载后校验锚点和碰撞，未知版本不得覆盖。
4. 按项目 docs/STATE.md#ledger 核对 campaign。逐槽检查旧记录缺字段、余额正负、关系索引、写失败与再次读取。不可吞掉未知事件或重复发奖。
