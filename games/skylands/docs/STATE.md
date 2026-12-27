# 山河行 · 工作索引

只读命中标题。项目事实以 [GDD](GDD.md)、[决策编号](../DECISIONS.md)、[任务](../tasks) 和实测为准。工作室通用约定见[仓库根 STATE](../../../docs/STATE.md)。下列命令从 games/skylands 运行。

## dispatch

1. 按 [工作室流程](../../../docs/WORKFLOW.md#派发说明) 从[通用模板](../../../templates/task.json)创建新 ID。先核对依赖、负责人和单一写范围。登记 studio.json 的 check、对应组与 QA 的测试路径。历史 done 仅记录当时证据，暂停批次不充当新需求。
2. brief 的 decisions 写约束、原因或本页标题，pitfalls 写已知失败，user_requirements 只摘相关原话。没有条目时确认后填 []，未知用 null 并在 ready 前核实。历史资料未留原话的任务只作对照，不能直接复制要求。敏感原话使用上层 --context - 临时提供，不入库。
3. 用 `python3.12 ../../scripts/studio.py --plan games/skylands` 核对队列。首批单项用 `--brief games/skylands ID`，核对目标和验收、读写和禁改范围、已定决策、已知坑、用户原话、返回格式。实现 implement、只读检索 search、独立复核 review、测试 test。近期依赖用 recent 加 summary。都用 none，原样接续 continue 留主会话。
4. 单次派发一个子会话，补充仅传变化。缺信息列出缺项即返回。QA 独立复现，不提供主会话推断。制作人用 `python3.12 ../../scripts/usage.py --rework /root/实际任务名=0` 按真实次数标注。对照同类任务首轮输入、非缓存输入与平均返工。退回补做计一次，例行复测不计。缺样本留空。跨日时显式传入子会话 JSONL 路径，用文件名标注次数，见[统计口径](../../../docs/STUDIO.md#派发质量)。

## village

SKY-021 优先普通百姓的村县生活。designer 管规则与平衡，content 管 data/entities，world 管道路和区域，artist 管造型，physics 管碰撞，systems 管交互与集成。看 [路网契约](../contracts/world.ts)、[运行契约](../contracts/runtime.ts) 中相关符号。沿路步行，旧编号和存档保留，失败回原区域。首跳、取消和资源释放分别检查。

## ledger

SKY-022、023 保留 [campaign](../contracts/save.ts) 的 life1、folk1、yard1 和未知旧事件。[主入口](../src/main.ts) 只定位 exchange、manageYard、commitDay、persist。旧 life1 无符号，yard.net 可有符号。核对余额合并、库存、钱款、时间和写失败回滚。三档独立，旧档迁移不可重复领奖。记录解析归 save，生计编解码归 systems。

## residents

SKY-022 的供货、居民位置和关系应对照玩家已送与缺席两条路线。查 [life](../src/systems/life.ts)、[folk](../src/systems/folk.ts)、[挑担表现](../src/art/delivery.ts) 对应函数。SKY-026 用 [货账](../src/systems/market.ts) 统一跨日库存、天气与报价。用 qa-market、[双尺寸实走](../reports/p1/walk.log) 和[自然跨日](../reports/p1/weather.log) 复核。实走见[村县记录](../reports/life/qa/README.md)。

## yard

SKY-023 的顾客顺序同时对应旧档熟悉度与造型，不能重排。联查 [quote、work、readYard](../src/systems/yard.ts)、[attachYard](../src/art/yard.ts) 和 src/main.ts 的 terrain.yard 调用。两端分别计算轮换和限额，变更前约定索引。核对当日上限、写失败、旧档无关系字段、次日刷新。证据见[小院记录](../reports/yard/README.md)。

## checks

[studio.json](../studio.json) 的 suites 按检查名分组。定位某个测试先用 --focus 查 QA 写入者，再按检查名查原任务。多个批次只读复用同一测试时不转移历史归属。新行为检查需同步组清单和 QA 任务，按实际写范围拆分。组任务的验收只指登记的自动检查，实走和发行另留证。

| 命令 | 范围 |
|---|---|
| npm test | 严格类型、真实队列、模拟冲突、六项说明、技能和测试归属 |
| npm run test:current | 民间生活、居民、小院、村县与环境 |
| npm run test:compat | 旧档、三档、旧装备、引擎、碰撞与回收。部分检查用本地端口和无头 Chrome |
| npm run test:game | 先 current 再 compat，失败停止。不能替代双尺寸实走、完整发行或性能验收 |
| npm run test:legacy | 仅明确需要历史迁移对照时运行。保留原断言与非零退出码，不进入默认验收 |

检查用途与原任务状态分开。D、R 旧批次暂停仍可单独复用 d-02、d-03、r-08 等技术断言。d-01 要求旧地名，v-02 要求旧横街留空，与 life-art 要求收菜摊位置冲突。r-06、r-07 依赖旧商队案。不能据此改回旧设计。D 系列重定范围见 [PLAN](PLAN.md)。proposed 无需提前运行。
