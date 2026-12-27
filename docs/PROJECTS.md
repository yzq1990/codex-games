# 如何接入一款新游戏

```mermaid
flowchart TD
  P[制作人] --> R[选定项目 studio.json]
  R --> A[角色、模板与技能路径]
  R --> B[任务与登记检查]
  A --> S[studio/core.py 路由与排批]
  B --> S
  S --> M[制作人按需委派 Codex]
  M --> V[studio/runner.py 运行验收]
  V --> D[证据、通过或阻断]
```

## 最小项目

参考 [灯阵配置](../examples/lights/studio.json) 和 [任务](../examples/lights/tasks/L1.json)。将游戏放入 games/ 下的独立目录，添加 studio.json、tasks/*.json、业务代码和可执行的测试。通用层无需加入游戏名。目录包含任务时必须提供项目配置。

| 配置 | 含义 |
|---|---|
| roles | 本游戏启用的职责集合。每个角色声明 paths 和 skills 数组。路径相对游戏目录，禁止跨角色路径重叠。shared/ 用作仓库共享模块的逻辑前缀。 |
| template | 可选，默认同角色名。映射到 .codex/agents 下已有模板。新职责可以复用现有模板，专业技能由项目提供。 |
| skills | 先查项目 skills/技能名/SKILL.md，再查根 .agents/skills。制作人按分派结果传递路径，项目 skills 目录不依赖 Codex 自动发现。 |
| rolesFrom | 可选，复用另一个项目的角色和技能，路径相对仓库根。不能与 roles 同时使用。检查命令仍由当前项目登记。 |
| checks | 检查名对应可执行程序及参数数组。任务的 check 必须登记。检查脚本应断言实际行为，非零退出表示失败。 |
| build | 独立构建命令数组。构建成功不能替代行为验收。 |
| cwd | 默认 project，以项目为工作目录。workspace 用于跨目录演练，参数中的 {root} 指向实际仓库根。 |

命令注册表属于受信任的项目代码，执行前需审查。任务 JSON 无法提交任意命令。执行器不使用 shell，默认每条命令限时 45 秒。它不能判断测试断言是否充分，也不提供系统级隔离。--run 执行已写好的检查，不启动模型、不改写源任务状态。pending 或 blocked 返回非零退出码。

## 本机复跑

```sh
python3.12 scripts/studio.py --project examples/lights src/board/index.mjs
python3.12 scripts/studio.py --run examples/lights
python3.12 scripts/studio.py --build games/cubetrail
python3.12 scripts/studio.py --plan games/cubetrail
python3.12 scripts/studio.py --run examples/trial
```

[CubeTrail](../games/cubetrail/studio.json) 保留九个专业角色。H-001 仍是草案，正式角色目录尚未实现，不能拿演练样本代替验收。抽卡演练单独登记在 [trial](../examples/trial/studio.json)。[灯阵](../examples/lights/studio.json) 只有 puzzle 角色，复用 gameplay 模板，独立测试相邻翻转和通关规则。

## 将来接入多层探索

建议先在独立项目 contracts/ 定义层、锚点、通道和存档格式。world 管理区域与加载，physics 负责碰撞与移动，systems 管理物品和能力，save 保存状态，content 管理内容。天空、地面与地下是数据。通道落点、往返状态、资源释放和性能预算应分别登记测试。当前未实现这些玩法或验证其性能。
