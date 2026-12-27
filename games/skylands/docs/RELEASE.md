> 历史资料，已由《山河行》民间生活方向取代，不作为当前开发或发行标准。

# 云游 · 三界初醒　发行候选计划

2026-12-21 启动。原有 S1-07 与 S2 是历史灰盒、资产提案，保留草案状态。本轮对当前正式分支单列验收，不将历史原型记录当作发行证据。

目标是一款完整、小体量的中文单机作品。保留三层自由通行与旧档，形成从守阁老人接令、下界修阵、溪市追查、云松观拜师，到封印源头并见证结局的旅程。主线不要求付费或概率掉落。保留探索、收集和进阶试炼供通关后游玩。

## 候选版门槛

- 可离线从标题开始、暂停、改设置、读档、重开、返回标题和安全退出。不同档位相互独立，写失败可见，损坏和未来版本不可静默覆盖。
- 第一章全程实走，后续至少有一次决定剧情的选择、一条村落支线、可用的商店和修行收益、独立的首领战、可达结局和通关后继续。复核跨层导航、战败重试、一次结算、经济与新手难度。
- 分层配乐、交互反馈、操作指引、视效调整、分辨率适配、无调试浮层。检查 1280×720、1440×900、1920×1080，窄屏额外回归。
- TypeScript 和全部正式行为检查通过，产物在独立进程实际启动。核对资源回收、真实帧采样、首次加载与失焦恢复。记录未经验证的平台与操作方式。
- 区分本地可玩包与正式上传。准备 Windows x64 和 Apple Silicon 的桌面包、图标、许可清单、发行说明、商店页草稿、实机截图、图形资产与离线验包办法。依照 [Steamworks 审核流程](https://partner.steamgames.com/doc/store/review_process) 和 [发布流程](https://partner.steamgames.com/doc/store/releasing) 核对。未获授权不上传、不代签、不操作发行方账户。
- 所有新增文件合计低于 50 GB。避免引入大体积资源、未授权内容和用户数据。按阶段统计项目与生成工具缓存。

## 第一批接口

- R-01 为正式分支补独立旅程回归和基准。R-02 的 src/save/profiles.ts 导出 profile(slot: number, storage?: Storage)，槽号 1 至 3。返回 SaveStore 扩展，增加 backup(): LoadResult、restore(): boolean、restart(): boolean、exportText(): string | null、importText(text: string): boolean。restart 由 UI 二次确认，备份旧档后清空主档。第一槽保持 skylands.save。损坏档与未来档都禁止自动覆盖，恢复成功才替换损坏主档。采纳 contracts/save.ts 新增的可选字段。
- R-03 的 src/effects/score.ts 导出 createScore()，返回 unlock()、scene(id)、cue(id)、volume(music, effects, muted)、pause(boolean)、dispose()。场景 title/sky/surface/depths/battle/ending，事件 select/pickup/quest/step/jump/land/portal/shop/breakthrough/victory，音量 0 至 1。导出 setEffectsVolume(value: number) 控制现有打击声。M 键沿用 skylands.mute。
