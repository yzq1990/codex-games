# AI 游戏工作室

从本目录打开 Codex。主会话担任制作人，根据各游戏的配置按需选择角色，最多同时委派三人。

**[项目配置与新游戏接入](docs/PROJECTS.md)** · **[整体架构图和验收说明](docs/STUDIO.md)** · [自动修复演练报告](reports/trial.json)

短上下文协作见 [六项派发说明与命令](docs/WORKFLOW.md#派发说明) 和 [长期约定](docs/STATE.md)。制作人用 `--brief` 生成单项说明，用 `usage.py --rework` 对照首轮输入和返工次数。

在项目根目录运行 `sh scripts/verify.sh`，验证分派、共享模块、故障处理和 Chrome 联调。

**建议先看** [制作人规则](AGENTS.md) → [调度示例](docs/WORKFLOW.md) → [技能负责人](.codex/agents/arsenal.toml) → [角色技能方法](.agents/skills/hero-skill/SKILL.md) → [任务样例](games/cubetrail/tasks/H-001.json)。

| 位置 | 用途 |
|---|---|
| [.codex/config.toml](.codex/config.toml) | 并发上限和委派深度 |
| [.codex/agents](.codex/agents) | 九个专业角色 |
| [.agents/skills](.agents/skills) | 共享技能，游戏专用技能放在项目 skills/ |
| [CubeTrail 配置](games/cubetrail/studio.json) | 模块、责任人和技能映射 |
| [templates](templates) | 新任务模板 |
| [games/cubetrail/docs/GDD.md](games/cubetrail/docs/GDD.md) | 像素 3D 抽卡游戏与三名角色提案 |
| [games/cubetrail/docs/CONTRACTS.md](games/cubetrail/docs/CONTRACTS.md) | 抽卡与技能接口草案 |

## 在本机预览

在项目根目录运行以下命令。第一条检查工作室配置，第二条只预览技能修改的分派，第三条预览技能和界面联动。
```sh
python3.12 scripts/studio.py
python3.12 scripts/studio.py src/heroes/ember.ts
python3.12 scripts/studio.py src/heroes/ember.ts src/ui/card.ts
```

也可以在 Codex 输入「只分析将烬羽冷却改到 5 秒会影响哪些模块，列出需要的角色和验证方式，先不改代码」。

当前交付范围为工作室架构。游戏目录包含可构建的 TypeScript 页面脚手架和设计草案，尚无正式可玩入口，自动化测试使用 examples 下的独立示例。任务样例未启动。Finder 按 Command + Shift + . 可显示隐藏目录。
