# 村县生活独立验收 · 2026-12-25

在项目根目录执行 `node --test tests/d-03.mjs tests/life-*.mjs` 及 `node reports/life/qa/walk.mjs`。前者覆盖 8 项，包括缺省生活记录、损坏输入、连续两天交易、营业边界、三个存档隔离、摊位与菜畦几何、道路和标题/舆图入口。[自动结果](unit.txt) · [浏览器记录](browser.txt)

Apple M6、Chrome 159、Playwright 临时配置，Vite 仅监听本机。分辨率 1440×900 与 390×844（模拟窄屏，仅改浏览器视口），每帧以 84 毫秒推进 RAF。下述移动使用按键和实际物理反馈，无坐标传送。一槽全程从空档开始，二槽另以旧结构样本检查迁移。写入故障只在临时浏览器配置内模拟一次。

| 检查 | 实测 |
|---|---|
| LIFE-TOWN | [标题](title.png)显示山河行，[M 舆图](map.png)选县集收菜摊后仍在原地，未出现瞬移按钮。首跳与落地正常。 |
| LIFE-ART | [村口](start-1440.png)向北至 [菜畦](farm-1440.png)，再到 [收菜摊](market-1440.png)，主路往返畅通。门楼抬高后不挡摊位。[窄屏菜畦](farm-390.png)和[县集](market-390.png)仍可见交互提示，摊位/菜畦位于画面边缘。 |
| LIFE-01 | 采收得两筐。模拟主档写入失败后[仍持两筐](rollback.png)，主档逐字相同。重试得 30 文，购种余 20 文。回村次日[刷新](reload.png)保留菜种、净收入及昨日送货者，仍可再采收。 |
| LIFE-01 | [14 时下雨](rain.png)仍可交菜，[20 时收摊](night.png)掌柜离场。返回菜畦过夜后第三日保留两筐与 20 文，[日记](diary.png)文本记得邻居供货。未验证完整 NPC 运货路径。 |
| d-03 兼容样本 | 第二槽保留旧事件 elder、smith 和旧奖励编号，成功采收，第一槽原文不变。仅覆盖样本，未恢复旧批次整体验收。 |

不含持续帧率、十轮资源回收、全部区域、Safari、实体手机或桌面发行包验证。

## FOLK-01 与 FOLK-ART

`node --test tests/folk-*.mjs` 的[五项自动检查](folk-unit.txt)覆盖每日上限、跨日状态、交易、赠汤与菜种、区域时段、道路与蒸汽释放。`node reports/life/qa/walk.mjs --folk` 使用独立临时 Chrome，沿路按键移动，钓鱼计时随真实时钟。另跑原村县路线，验证没有渔获时仍可直接售菜、购种。

- 点击钓鱼、煮汤、赶集切换追踪，检查选中状态和标题。[桥畔](pier-1440.png)可见渔人和船。[抛竿](fishing-390.png)退出再开，错过[咬钩](bite.png)不加鱼，重试成功。
- [村口灶台](stove-1440.png)旁[一鱼两菜煮两碗](kitchen-390.png)。赠汤遇[模拟写失败](gift-rollback.png)仍持两碗，好感零。重试扣一碗，好感加一。
- [县集卖汤](soup-menu-390.png)得 26 文。刷新并在家休息后，[第二天](folk-morning.png)获得菜种，好感及钱款保留，当天钓鱼计数归零。见[实走记录](folk-browser.txt)。

### FOLK-ART 补验 · 桂婶家的阿满

`node --test tests/folk-*.mjs` 现有六项通过，新增检查 17 时上路、18 时卸货、19 时离场与已交菜不重复送货。执行 `node reports/life/qa/walk.mjs --delivery`，在临时浏览器内设置独立样本，从默认首页点继续旅程，沿路步行至 z=-22 对照，游戏时钟随移动推进。

- 同设 17:30，[未交菜时有人挑担](outbound.png)，[已交菜时不再上路](supplied.png)。靠近后按 E，[阿满催着去酒楼](outbound-chat.png)。
- 设 18:30，[空担返程](returning.png)，[交谈内容改为已交菜](returning-chat.png)。
- [日志](delivery.txt)确认两份样式表通过 link 载入，任务面板绝对定位，[灶台对话](kitchen-css.png)选项为 flex 布局。本次用 Vite 开发服务，未据此推断桌面包行为。
