---
name: world-persistence
description: Skylands 三档隔离与生计存档兼容时使用。凡是新增或修改任何需要保存的字段、记录格式、数量上限、导入导出或清档逻辑，都必须先读本技能。
---

# 三档隔离与生计存档兼容

## 先读
`contracts/save.ts`、`src/save/index.ts`，以及目标记录的 encode/read 函数。

## 现有约定
- 版本 1；槽 1 键名 `skylands.save`，槽 2、3 加后缀；各有 `.backup`。
- 上限 256K 字符；campaign 条目不超过 128 字符，只允许字母、数字和 `. _ : -`。
- 损坏、未来版本、其他窗口已写入时不覆盖。
- 生计记录为 `life1: folk1: yard1: market1:`，未知旧事件原样保留。

## 最大的坑
各 read 函数用正则整条匹配，匹配失败会静默返回初值，下一次写档就覆盖进度。改格式时：

1. 新字段设为可选并给默认值，或启用新前缀并保留旧读取。
2. 放宽范围时同步检查位数限制（market1 每项只有一位数字）。
3. 用改动前的真实存档做往返测试。

```ts
const v1 = /^(\d+):(\d+)$/
const v2 = /^(\d+):(\d+)(?::(\d+))?$/ // 新字段可缺省
export function read(raw: string) {
  const m = raw.match(v2)
  return m ? { coins: +m[1], grain: +m[2], bought: +(m[3] ?? 0) } : undefined
}
```

## 验收
每个槽位检查：旧记录缺字段、余额为零和上限、写失败、刷新再读、另两槽不变、奖励不重复。运行 `node --test tests/r-02.mjs tests/s1-03.mjs`。
