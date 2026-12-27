# 山河行 · Skylands

沿用仓库根 AGENTS.md、.codex 角色与工作室脚本。从本目录启动时操作 Skylands。以 docs/GDD.md 和 SKY-021 为准，先村县、普通人的谋生与人情。旧三层 ID 仅作兼容，历史任务和模板不能恢复已取消的设定。

## 定位和派发
- 制作人先看 `head -n 8 PROGRESS.md`。在本目录运行 `python3.12 ../../scripts/studio.py --focus games/skylands <项目内路径或任务ID>`，按需查项目 docs/STATE.md 的单个标题、符号与直接调用方。空队列只表示当前无可派发项。
- 单模块主会话处理。独立实现或 QA 用 `python3.12 ../../scripts/studio.py --brief games/skylands <ID>`，只派首批，显式 fork_turns="none"。六项说明和近期摘要见项目 docs/STATE.md#dispatch。子代理只按交接工作，缺信息列出缺项返回，不猜、不再委派。
- 按 studio.json 的 owner 划分路径，template 是上层角色。按需读分配的技能，systems 按生计、居民或镜头选读。设计、数据、实现、QA 各自遵守写范围。先约定接口，避免多人改 src/main.ts。proposed 不执行，blocked 先消除阻塞，不复用历史任务授权新工作。

## 验收与记录
- 产品交付运行 `npm test`、`npm run test:game` 和 `npm run build`。按任务补专项检查，跨模块由 QA 独立实走。分组见项目 docs/STATE.md#checks。禁止改产品迎合旧断言、削弱测试或用原型代替验收。
- Three.js、Rapier、TypeScript strict。变更先核对相关契约。切换先验落点再提交，失败保留原状态。复位与清档分开。交易核对存读档、回滚和跨日。
- 制作人同步 tasks、PROGRESS.md 的日期、结果、证据、阻塞和下一步。决策追加 DECISIONS.md 编号、日期、理由、影响与替代关系。按需更新项目状态索引。原始日志留文件，按次记录首轮输入与返工。
