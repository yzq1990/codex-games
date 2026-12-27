# 山河行 · P0 与 P1 验收 · 2026-12-27

在本机 Apple M6、Chrome 159 的隔离配置运行。实走使用加速帧时钟，桌面视口 1440×900、窄屏 390×844。未做真机、长时间性能或桌面发行验收。无 P2 及后续内容。

- P0 将 i-03 的装备背包点击限定到按钮全名，原断言保留。初次沙箱运行未完成，启用本地测试端口与无头 Chrome 后[专项通过](../p0/recheck.log)。[类型与架构](../p0/test.log)、[28+66 项回归](../p0/game.log)、[构建](../p0/build.log)、[独立实走](../p0/walk.log)通过。
- P1 的 [npm test](test.log)、[npm run test:game](game.log) 现行 29 项和兼容 66 项、[npm run build](build.log)通过。保留大包警告。未跑历史组。
- [独立验算](unit.log)与[实走](walk.log)覆盖两晚供需、交易上限、旧档、三档隔离、写失败重试及刷新。见[南市桌面](business-1440.png)、[窄屏](business-390.png)。[派发统计](usage.json)含两次独立 QA。
- [专项脚本](weather.mjs)使用隔离测试档，预置鱼汤、四尾鱼及午后时刻，检查[雨中收购](rain-390.png)、收足停购、失败无损、雨中浇田、过夜刷新增产和[窄屏簿册滚动](book-end.png)。预置 23 时 55 分后自然过午夜，连续拒绝次日写入再恢复，只结算一次。[结果](weather.log)
- 复用历史路线脚本，另存本轮结果。[采菜往返](life/route.log)、[阿满往返与玩家已供货对照](life/delivery.log)、[钓鱼煮汤赠礼](life/folk.log)全部通过。脚本从项目目录运行 node reports/p1/life/walk.mjs，后两条分别带 --delivery 和 --folk。
