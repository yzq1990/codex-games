# 工作室架构与验证

[项目配置、角色复用与命令说明](PROJECTS.md)

```mermaid
flowchart TD
  U[玩家需求] --> P[制作人 · AGENTS.md]
  P --> R[路径归属 · 项目 studio.json]
  R --> D[检查依赖 / 权限 / 文件冲突]
  D --> G[按需选用角色 · 每批最多三人]
  G --> A[策划 / 架构 / 美术]
  G --> B[玩法 / 角色 / 敌人]
  G --> C[关卡 / 特效]
  G -.按需加载.-> S[项目与共享技能]
  A & B & C --> I[制作人集成 · 游戏与 shared]
  I --> Q[独立 QA · Node / Chrome]
  Q -->|通过| E[证据与交付]
  Q -->|失败| F{存在可用修复且未达上限}
  F -->|是| H[对应模块修复]
  H --> Q
  F -->|否| X[blocked · 停止并保留报告]
  P -.会话用量.-> T[usage.py]
  G -.会话用量.-> T
```

## 两种执行方式

**真实协作**由 Codex 制作人按任务委派。早期抽卡验证中，三个独立子会话分别按 gameplay、arsenal 和 qa 的 TOML 与 Skill 工作。前两者维护不同文件，QA 按预先约定的接口独立写测试。制作人实现联调页面、集成与 Chrome 验收。角色按名称委派并读取本地定义，未验证客户端是否自动套用同名 TOML。角色路径约定和任务检查不提供操作系统级写入隔离。

**本地重放**使用 [分批计划](../scripts/studio.py) 和 [执行器](../studio/runner.py)。命令不会启动模型。只选 ready，已完成项须有证据，proposed、blocked 及其依赖跳过。运行中和待审核项占用工作位。冲突路径和同一角色串行。预览假设上一批通过，实际执行有失败则停止后续批次。任务文件不提供任意 shell 指令。新项目向 execute 传入任务、检查函数和修复函数，检查返回包含 ok 的结果，修复返回变更记录或 None。报告单独保存，不覆盖源任务状态。

## 在 Mac 上复跑

需要 Python 3.12、Node 24 和 Chrome。若是新签出的仓库，先在 games/cubetrail 执行 npm ci 安装浏览器驱动。回到仓库根目录执行以下命令。

```sh
sh scripts/verify.sh
python3.12 scripts/studio.py --plan examples/trial
python3.12 scripts/studio.py --plan games/cubetrail
```

| 检查 | 预期结果 |
|---|---|
| trial 分派 | A 对照 GDD 核验角色 ID、名称和冷却 → B 在 Chrome 读取通过验收的角色表并运行流程 → C 独立执行 Node 测试 |
| CubeTrail | 草案 H-001 保持未启动 |
| [浏览器测试](../tests/browser.mjs) | 固定随机值依次得到三位角色，禁止连抽，连续释放进入冷却，重开可再次释放 |
| [第二个项目](../examples/arena/main.mjs) | 双人卡池复用 shared 的 pick 与 ready |
| [演练](../scripts/demo.py) | 正常通过，错误冷却由 A 修正并复测，未知角色名在 A 阻断，允许重复抽取的按钮在 B 阻断 |
| 重试上限 | 模拟持续失败，初检一次加两次修复复测，不运行下游 |

故障注入和修复仅操作临时副本。运行 demo.py 会覆盖仓库的 [演练报告](../reports/trial.json)，unknown 和 flow 分支预期为 blocked。初检或复测超时、修复函数抛出异常都会阻断下游并留下错误记录。运行 verify.sh 还会更新 games/cubetrail/dist 和 reports/trial.png。

shared/draw.mts 和 shared/skills.mts 是 TypeScript 源文件，.mjs 为旧调用保留转发入口。两种路径均可预览分派。Node 24 直接运行 .mts，浏览器测试服务器在内存中转译，CubeTrail 构建执行严格类型检查。当前构建只覆盖游戏脚手架，未实现正式玩法。

示例修复器仅针对当前目录格式的整数冷却，来源是 CubeTrail 设计表。未登记问题需交给相应角色处理。浏览器在临时端口运行，测试结束自动关闭，截图写到 reports/trial.png。正式游戏未接入示例。

## Token 统计

在 Codex 会话内执行 `python3.12 scripts/usage.py > reports/usage.json`。默认取当前会话及其同一日志日期目录内的直接子会话，主会话含历史轮次。跨日期或指定范围可显式传入多个不同会话的 JSONL 路径。统计只输出角色和计数，不导出聊天内容。

本地会话按最后一份累计 token_count 统计，Codex exec JSONL 按 turn.completed 累加。输入已含缓存，输出已含推理，均不重复相加。缺少计数标为 null，known_total 只合计已知项。报告为读取时的快照，不能换算为订阅扣费或任务独占成本。

## 派发质量

按同类任务记录改动前后两批数据。先运行 `python3.12 scripts/usage.py` 查看本轮角色，再给每个已验收或已终止的派发标明确切返工次数。示例中的角色名和次数按实际替换。

```sh
python3.12 scripts/usage.py --rework /root/gameplay=1 --rework /root/qa=0 > reports/usage-after.json
```

- 一次派发对应一个子会话。因缺信息、做错方向或未达验收而退回补做一次计 1，跟进同一子会话。普通工具调用、例行测试和新增需求不计。确认为零也要写 0。仅标注的会话进入 dispatch_metrics，角色重名或跨日时可显式传 JSONL 路径并用文件名标注。
- 对照样本数 dispatches、首轮平均输入 mean_first_input_tokens、总返工 rework_count 和平均返工 mean_reworks。首轮采用首次观测的输入，包含角色指令等固定开销。缺失时 missing_first_inputs 递增，该批均值为 null。不可拿累计输入补齐。
- 只有在相近工作量下首轮输入下降、平均返工没有上升，才支持节省上下文的判断。若频繁重读文件、反复询问或做偏，补上缺少的接口、理由和失败证据，再用下一批复核。
