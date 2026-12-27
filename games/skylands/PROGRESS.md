# 山河行 · 开发进度

更新于 2026-12-27 · **石磨坊送饼**

- SKY-028、QA-MILL 完成。按 T 或点送饼追踪，备两谷一蛋到磨坊，县门摊位交饼。补谷改为十六文两份，堵住倒卖盈利。
- [串行记录](reports/mill/README.md) · [独立实走](reports/mill/qa/QA.md)。类型、架构、现行 38 项、兼容 66 项、构建通过。保留大包警告。
- 无已知阻断。窄屏路边磨台显示不全，下一步在真机核对视角，并补自然午夜留饼实走。

更新于 2026-12-27 · **探索移动松键修复**

- QA-INPUT 修复拦截松键、切页、快捷键与按键连发中断导致的持续移动。见[复现](reports/input/before.log)、[修复后](reports/input/after.log)和[独立复测](reports/input/qa.log)。
- 类型、架构、现行 30 项、兼容 66 项和构建通过。Chrome 隔离配置测试，内置浏览器连接超时，实体键盘未验证。
- SKY-027 保留无连发长按。如果宿主完全不发送释放、失焦或连续重复信号，仍无法识别松键。Esc 可立即清除按键。

更新于 2026-12-27 · **P0 与 P1 通过，止于村县经济**

- P0 修正装备背包测试定位。QA-COMPAT 解阻，两种视口实走通过。
- P1 按 SKY-026 接入村县库存、价格、雨天浇田与居民避雨、跨日补货及回滚。按 J 查行情。
- 类型与架构、现行 29 项、兼容 66 项、构建、独立 QA 和自然午夜专项通过。[本轮记录](reports/p1/README.md)
- 本次范围结束，未启动 P2 及后续任务。历史阻塞维持。以下为旧记录。

更新于 2026-12-27 · **工作室接入一、二阶段完成，游戏仍为农家小院与南市版本**

- SKY-025 沿用上层工作室。旧发行 R-06/07/08 与 D 系列暂停，无遗留工作位。新任务先看[项目状态索引](docs/STATE.md#dispatch)。
- QA-ARCHITECTURE 和 QA-CURRENT 通过，构建成功。QA-COMPAT 65 项通过、i-03 双按钮定位失败，保留阻塞。详见[复测记录](reports/agents/README.md)。
- 未改游戏内容。旧地名、旧横街与强制剧情仅供历史对照。下次先处理 QA 阻塞，天气和市场供需仍是待排提案。

## 2026-12-26 · 农家小院与南市

更新于 2026-12-26 · **农家小院与南市可玩**

- YARD-01、YARD-ART 已接通谷田和禽舍、早市、添鸭置屋、顾客偏好与南市往来簿。[玩法](README.md) · [实走与截图](reports/yard/README.md) · [存档决策](DECISIONS.md)
- [架构测试](reports/yard/architecture.txt)、[构建](reports/yard/build.txt)和 [50 项定向回归](reports/yard/regression.txt)通过，保留大包提示。Chrome 159 隔离环境实测从新档收谷捡蛋，第二天摆摊得 31 文，第三天刷新后遇回头客。旧档 140 文购房添鸭余 16 文，原事件和奖励保留。第三档卖谷买种未串档。写入失败后可重试。
- 未做完整发行回归、实体手机、Safari、长期性能或桌面重打包。D 系列仍暂停，旧地名检查待重定。下一步把天气与实际供货引入市集需求，并做连续多日的经济平衡测试。

## 2026-12-26 · 工作室迭代流程

默认主会话局部修改，独立复测使用短交接。见 [SKY-024](DECISIONS.md#sky-024--2026-12-26--已采用--按任务读取上下文) 与 [用量对照](reports/context.md)。框架验收、npm test 和构建通过，未改游戏内容或任务状态。下次完整迭代复核实际用量。

## 2026-12-25 · 溪水人家首版可玩

- LIFE-01、LIFE-ART、LIFE-TOWN、FOLK-01、FOLK-ART 已完成。[玩法说明](README.md)与[独立验证](reports/life/qa/README.md)覆盖村县往返、菜畦采收、买种过夜、桥南垂钓、煮汤赠礼、摊主收市、阿满送菜、旧档样本和交易写失败回滚。原兵器坊 TS2353 已修复，已补 d-03 兼容检查。
- [npm test](reports/life/architecture.txt)、[构建](reports/life/build.txt)、[35 项定向回归](reports/life/verified.txt)、[5 项镜头、模型和战斗回归](reports/life/browser-regression.txt)通过。保留 Vite 大包提示。Chrome 159 实走使用隔离配置和加速时钟，截图包含 1440×900 和 390×844。
- 旧 D-01 至 D-05 保持 blocked。旧版全量回归没有通过，d-01 仍断言旧地名「皇城山道」，与现用「西岭山道」不符。旧版通关、全档迁移、Safari、持续性能和桌面包未复验。新版本未重新打包桌面客户端。
- 下一步先按新基线梳理历史检查，再试做收菜摊余量、雨天需求与农家养殖。下方为历史记录。

## 2026-12-25 · 世界观定稿时的记录

更新于 2026-12-25 · **民间生活世界观已确定，产品迁移尚未完成**

- [SKY-021](DECISIONS.md) 与[新设计](docs/GDD.md)取代旧方向。已更新[优先级和验收提案](docs/PLAN.md)，本轮未改运行代码或桌面包。
- D-01 至 D-05 从 running 改为 blocked，保留原始范围和空 evidence。工作室 --plan 返回 []。d-03 脚本缺失，d-04、d-05 仍针对旧悬案与十署，均不能作为新方向验收。
- 本轮复现 npm test 和 npm run build 均在 src/main.ts:211 报 TS2353，兵器坊 API 已改为 purchase，调用处仍传 draw。未进入架构测试或打包，未验证实机、生活玩法与旧档迁移。
- 下一步按新计划重排检查，先修购买接口并恢复构建，再验证普通百姓从村庄赶集、交易、回村与次日往来。下方均为历史记录，旧交接中的皇城与腰牌优先级已撤销。

## 2026-12-25 · 旧驿路方案暂停时的记录

更新于 2026-12-25 · **山河行 · 驿路疑云改造中，按用户要求暂停交接**

- D-01 至 D-05 尚未验收。新档从溪水县西驿 surface/meadow 开始，story、chapter、标题、皇城地名和桌面品牌已有改动。countryside、relief、panorama、兵器坊、grove、spirit 已有部分实现。不要用旧版 98 项通过的结果代表本轮。
- 当前阻塞为 tsc --noEmit 报 src/main.ts:211 TS2353，pavilion 已改用 purchase(id)，main 仍传 draw。tests/d-03.mjs 还缺失。先集成购买、山道关隘、十署交互与腰牌权限，替换 field、realm、battle 与美术中剩余修仙设定。保持旧 ID、三档与已得奖励，实测新档通关和旧档迁移。复验后再重新生成桌面包。
- 方向为架空唐宋人间江湖。当前无活动子任务，下一会话从工作区续做，输出不超过 50 GB。

## 2026-12-24 · 旧版第二阶段开放世界完成

- W-01 至 W-04 已完成。昼夜、晴雨、村民、天宫、地下和驿站接入三个存档。R-09 疾行与 R-10 静音重绑通过[独立验收](reports/field/qa/README.md)。R-01 至 R-05 已有证据，R-06 至 R-08 的自动检查通过，完整发行验收另行跟踪。
- [新档实走](reports/field/final-route.txt)用隔离 Chrome 和加速时钟从营地出发，未预置驿站。验证七座解锁、十殿中的八处新增互动、溪市委托、[登山拜师](reports/field/summit.png)与[传送后下山](reports/field/descent.png)、双矿、错答重试、[洞窟取灯](reports/field/cave.png)、回村交付和淬剑。刷新保留 280 灵石、10 碎片与[修行加成](reports/field/perks.png)。第一章事件保持为空。已有两殿和第一章另由回归测试覆盖。
- [架构](reports/field/check.txt)及 [98 项回归](reports/field/regression.txt)通过。[构建](reports/field/build.txt)保留大包提示。Mac Apple 芯片版和 Windows x64 发行目录共约 626 MiB。[双包文件校验与 Mac 离线重启](reports/field/desktop.txt)通过。测试进程已退出。
- 阶段内无已知阻塞。尚未在 Windows 真机或 Steam 客户端实测，未发布。后续再做发行设置全量验收、长时性能测试和真人节奏调整。

## I-01 至 I-03 完成 · 推荐配装与战斗反馈

- 按 T 进入[装备背包](reports/loadout/qa/1440-bag-1.png)，支持连斩和续航两种推荐、整套换装和失败回滚。青木林增加剑阵状态、格挡和闪避提示、灵宠平滑跟随，并调远[竖屏镜头](reports/loadout/qa/390-fight.png)。
- [架构、构建与 77 项回归](reports/loadout/checks.txt)通过，保留大包提示。Chrome 159 [双尺寸预览、换装、刷新及入战](reports/loadout/qa/browser.txt)通过。执行 `node reports/loadout/compare.mjs` 的[固定种子十层模拟](reports/loadout/compare.txt)中，清心篇比空装多放 10 次剑阵，节省 20.22 秒。模拟每步请求施法，按预警防御，不代表真人用时。
- 无阻塞。未测 Safari、实体手机或真人通关。下一步收集不同操作习惯下的施法次数和首通时间，再决定是否调整怪物和灵石收益。

## H-01 至 H-06 完成 · 天机阁与秘境配装

- 访问 `/?trial=cards` 或探索时按 T。三阁共 36 张卡，独立保底、[免费十连](reports/cards/result.png)、[碎片强化与装备](reports/cards/bag.png)和[灵宠随行](reports/cards/fight-10.png)已接通。
- [构建与 71 项回归](reports/cards/final.txt)通过。Chrome 159 [朝霞殿实走、抽取、强化、刷新与首层奖励](reports/cards/qa/browser.txt)通过。使用预置装备和加速按键[十层通关并读档](reports/cards/last-run.txt)，确认 900 灵石、青木灵印和任务记录保留。已复核[窄屏](reports/cards/small.png)和标签对比度。无阻塞，仍有大包提示，未测实体手机和 Safari。下一步根据试玩反馈调整各装备收益。

## G-01 至 G-05 完成 · 听风殿与青木林

- 试玩 `/?trial=grove`，或在天空听风殿按 E。含[战斗与剑阵](reports/grove/slash.png)、[九次三选一](reports/grove/floor-1.png)、破防藤刺、千年树妖和[首胜法宝](reports/grove/floor-10.png)。
- [架构、构建及 64 项回归](reports/grove/final.txt)通过，构建保留大包提示。Chrome 159 的[独立实走与十次进出](reports/grove/qa/browser.txt)确认恢复原位和资源计数稳定。[自动战斗](reports/grove/run.txt)按预警发出按键，加速 RAF 通关十层，刷新验证 180 生命和法宝唯一。未测真人通关用时、持续帧率或 Safari。无阻塞，下一步根据试玩调整节奏和难度。

## V-01 至 V-06 完成 · 溪市与云松观

- [山谷全景](reports/valley/view.png) · [升降台穿云](reports/valley/qa/1440-lift-78.png) · [望溪桥](reports/valley/390-bridge.png)。从林地落点沿北侧石路直行 145 米，经村街和桥面上 200 级石阶，到海拔 24 米的云松观。
- [架构、构建与 58 项回归](reports/valley/checks.txt)通过。Chrome 159 加速帧时钟下[横屏双尺寸往返](reports/valley/qa/browser.txt)和[竖屏登山](reports/valley/portrait.txt)通过。修复洞口停步接地与远景首次加载计数差异后，[两轮三层往返与刷新](reports/valley/journey.txt)通过，林地碰撞体稳定在 2171 个。
- 无阻塞。水面为近似倒影，支持浅涉。村民暂只沿街行走。仍有构建大包提示，未测 Safari、实体手机和持续帧率。下一步检查低性能设备的山谷帧率。

## L-04、L-05 完成 · 固定顶棚与乘台环视

- [天空站固定顶棚](reports/canopy/station.png)接住四链，升降中可用右下角[虚拟摇杆](reports/canopy/qa/1440-down-turn.png)、手柄右摇杆和鼠标拖动环视。已移开返回点前景的银杏。
- [架构、构建和 52 项回归](reports/canopy/checks.txt)通过，保留大包提示。Chrome 159 双尺寸[双向实走和刷新](reports/canopy/qa/browser.txt)通过，见[上站落点](reports/canopy/qa/1440-up-land.png)。手柄使用模拟轴输入，未测实体手柄和 Safari。无阻塞，下一步用实体手柄确认灵敏度。

## L-01 至 L-03 · 四链升降台

- 天空和林地按 E 乘台跨越 100 米，单程约 16.5 秒。/?trial=lift 用独立会话存档从上站试玩。[途中画面](reports/lift/qa/1440-down-50.png) · [双尺寸往返和读档](reports/lift/qa/browser.txt) · [切层检查](reports/lift/checks.txt) · [构建](reports/lift/build.txt)。未测新版十轮实景与 Safari，下一步收集乘台体验。

## C-01、C-02 完成 · 天空宫城

- 营地北侧 100 × 80 米，一主九分。[平面图](reports/court/plan.png) · [鸟瞰](reports/court/view.png) · [独立 Blender 场景](reports/court/SkyCourt.blend)。
- [架构、构建和 46 项回归](reports/court/checks.txt)通过，含三纵四横双向无跳步行。Chrome 159 两种尺寸从营地经主殿和后殿，分别穿过[东四殿](reports/court/qa/browser.txt)和[西四殿](reports/court/west/browser.txt)回到主路。[十轮三层往返与刷新](reports/court/journey.txt)通过，天空层碰撞体稳定为 2450。构建仍有大包提示，未测 Safari 和长时帧率。
- 共 29 项任务，23 项完成，6 项草案。无阻塞。下一步观察宫墙转角与门柱旁的镜头。

## B-01 至 B-06 · Blender 场景与角色

- [Blender 建筑组装](assets/models/Skylands.blend)含五组建筑小景，见 [Cycles 图](reports/blender/assembly.png)。三组 GLB 共约 2.47 MB。实景见[天空](reports/blender/sky.png)、[林地](reports/blender/surface.png)、[地下](reports/blender/depths.png)和[建筑外景](reports/blender/views.png)。上下拖动可调整视角。
- [架构、构建和 44 项回归](reports/blender/checks.txt)通过，仍有大包警告。Chrome 159 [三层双尺寸](reports/blender/browser.txt)、[两殿进出](reports/blender/qa/browser.txt)、[第一章刷新恢复](reports/blender/chapter.txt)与[十轮三层往返](reports/blender/journey.txt)通过。同层几何体计数稳定为 26、23、14，各 1 纹理。未测 Safari 和长时间帧率。
- 共 27 项任务，21 项完成，6 项草案。无阻塞。下一步检查不同设备上密林远近细节切换及树冠视野。

## M-05 · 凌霄殿与万松殿

- [外观](reports/palaces/views.png)与[殿心](reports/palaces/qa/sky-1440-center.png)。天空营地正北、林地西入口西北各设一殿，首层四门开放，上层仅作造型。Chrome 159 双尺寸实走[南北门](reports/palaces/qa/browser.txt)与[东西门](reports/palaces/sides.txt)通过。
- [架构、构建、38 项回归](reports/palaces/checks.txt)及[十轮三层往返和刷新](reports/palaces/journey.txt)通过，仍有大包警告。未测 Safari 与全角度镜头。21 项任务中 15 项完成，6 项草案，无阻塞。下一步观察绕柱和转向时的视野。

## M-03、M-04 · 林地园林

- [四款造型](reports/garden/views.png)取代主路旁原有三个通用亭阁，外围环路保留。沿东西主路向北可到听松亭、望岳阁、流云廊，向南可到西山廊、揽月台、东林亭。[布局数据](data/layers/garden.ts)含各处坐标和阶数。高阁仅首层开放。
- [架构、构建与 36 项回归](reports/garden/checks.txt)通过，含六处上下阶、主路和药箱。构建仍提示大包。Chrome 159 [十轮三层往返与刷新](reports/garden/journey.txt)通过。[双尺寸实景](reports/garden/qa/browser.txt)验证[听松亭](reports/garden/qa/1440-top.png)和[流云廊](reports/garden/qa/1440-inside.png)中心视野。未测 Safari、长时帧率与其余四处全角度遮挡。
- 20 项任务中 14 项完成，6 项保留草案。无阻塞。下一步观察望岳阁和揽月台的游览视角。

## M-01、M-02 · 三层地图扩建

- 名义面积各为原来的 10 倍，天空单岛、林地、洞穴半径约 113.8、173.9、142.3 米。天空与林地复用青松、红梅、银杏及一至三层亭阁。见[航图](reports/tenfold/overview.png)、[营地](reports/tenfold/camp.png)、[桥面](reports/tenfold/bridge.png)。
- [架构、构建和 33 项回归](reports/tenfold/checks.txt)通过，构建保留大包警告。Chrome 159 [十轮三层往返与刷新](reports/tenfold/journey.txt)资源计数稳定，[双向过桥](reports/tenfold/rails.txt)、[第一章](reports/tenfold/chapter.txt)、[双尺寸营地检查](reports/tenfold/qa/browser.txt)通过。未测 Safari 与长时帧率。下一步观察扩图后主线行走节奏。
- 18 项任务中 12 项完成，6 项保留草案。

## Q-00 至 Q-03 · 第一章《三界初醒》

- 第一章已在 S1-06 上接入七段任务、修为与炼气突破、NPC、背包、地图追踪、药箱支线与灵气感知。入口 [天空营地](reports/chapter/00-camp.png)，按 E 对话。见 [日志](reports/chapter/panel-j.png)、[背包](reports/chapter/bag.png)、[破境](reports/chapter/12-seal.png)。
- npm test、npm run build 和 [28 项检查](reports/chapter/checks.txt) 通过，仍有大包警告。Chrome 159 加速键盘输入[实走七段](reports/chapter/play.txt)，测试答错重试、跨层、刷新保留 12 个事件与炼气 11 级。交互点已清理树冠遮挡。[支线与寻宝](reports/chapter/bonus.txt) 使用独立分段存档验证。未测自然游玩时长、Safari 和本版长时间帧率。
- 该阶段 16 项任务共 10 项完成、6 项草案。Q 系列不改变 S1-07 和 S2 状态。

## 天空直路与桥栏 · 2026-12-18

- S1-02、S1-04、S1-06、Q-03 调整。三岛东西排列，默认视角从营地按 D 经三块灵玉到下行平台，A 返回。两桥两侧均有连续护栏，桥头和岛面共用路面碰撞。存档沿用原锚点 ID。
- Chrome 159 [双向贴栏、外推、跳落](reports/straight/verify.txt)、[首跳与跌落复位](reports/straight/trial.txt)、[三层往返和读档](reports/straight/journey.txt)、[第一章](reports/straight/chapter.txt)通过。见[桥面](reports/straight/rails/D--44-W.png)与[总览](reports/straight/overview/1440x900-default.png)。[构建、架构与 28 项回归](reports/straight/checks.txt)通过，仍有大包警告。未测 Safari。下一步收集试玩反馈，S1-07 保持草案。

## S1 基线

- S1 前六项完成，余下 6 项为 proposed。浮岛、地面、地下半径为 36、55、45 米。进入 `/?trial`，沿木桥和主路走到金色平台按 E，切层成功保存到达锚点。R 复位不清档。
- npm test、npm run build 及 [21 项检查](reports/journey/checks.txt) 通过。原门柱阻挡横向路线，移到平台后方后通过[实走复测](reports/journey/walk.txt)。[天空](reports/journey/03-drop.png) → [林地](reports/journey/04-meadow.png) → [洞穴](reports/journey/06-grotto.png) → 林地 → [天空](reports/journey/10-return.png)。
- Chrome 159 1440×900 [加速往返十轮](reports/journey/loops.txt)，40 次切层，三层碰撞体分别稳定在 693、648、453，几何体均 3，纹理均 0。刷新恢复天空返回点。该测试不代表实际帧耗时，未测 Safari。构建仍有大包提示。

## 三层总览 · 2026-12-18

- 航图按 originY 从高到低同屏排列，层距为示意，单层可独立查看。试玩显示所在层基准高度和通道上行或下行方向，地图坐标与切层机制不变。
- [Chrome 三种尺寸总览与单层往返](reports/stack/stack.txt)、[21 项检查](reports/stack/checks.txt)、[四条通道与刷新恢复](reports/stack/walk.txt)、npm test 和 npm run build 均通过。截图见[桌面](reports/stack/1440x900-default.png)与[竖屏](reports/stack/390x844-default.png)。

## S1 古典风格试作 · 2026-12-18

- 保留原地图尺度和通道。航图采用山水底图，灰盒增加青瓦亭阁、松梅、灯笼和石灯，角色使用朱衣游侠剪影。尚未开始 S2 正式资产任务。
- `node tests/style.mjs` 在 Chrome 159 检查 [1440×900](reports/classical/1440x900-preview.png) 与 [820×640](reports/classical/820x640-camp.png) 共 8 个视角，通过接地与文字边界检查。[21 项回归通过](reports/classical/checks.txt)。
- 复现第二座桥卡步后缩短桥面碰撞体，避免大面积叠在岛面上。修复后 npm test、npm run build、[实走四条通道与刷新](reports/classical/walk.txt) 通过。当前三层碰撞体分别为 739、694、457，旧十轮数据仅对应此前版本。

## 历史批次

- S1-01 至 S1-04 完成，余下 8 项 proposed。航图新增天空层试走，固定朝向跟随镜头，桥宽调整到 3.4 米，岛屿半径与位置不变。npm test、npm run build 和 [13 项行为测试](reports/traversal/tests.txt) 通过。模拟 30/60/120 Hz 首跳均约 1.27 米。Chrome 159 1440×900 [复位、首跳、坠落回退](reports/traversal/trial.txt) 通过，截图见[过桥](reports/traversal/bridge.png)、[回岛](reports/traversal/recovery.png)。
- 2026-12-17 S1-02 扩图复测，浮岛、林地、洞穴半径分别为 10、16、14 米。Chrome 验证[横屏](reports/expanded/sky-map-0.png)、[竖屏](reports/expanded/sky-map-4.png)、缩放、复位与四条路线。[7 项行为测试通过](reports/expanded/tests.txt)，npm test 和 npm run build 通过。
- 首批 S1-01 至 S1-03。Apple M1、Node 24.14、Chrome 159，`node --test tests/s1-0[123].mjs` [6 项通过](reports/batch1/tests.txt)。十轮空场景销毁后画布、全局监听、追加帧、几何和纹理计数归零。存档测试使用模拟存储。
- `npm test` 与 `npm run build` 通过，主包超过 500 kB。首批首页仅为路线预览，Chrome 1240×780 点击[天空](reports/batch1/sky-map-0.png) → [地面](reports/batch1/sky-map-1.png) → [地下](reports/batch1/sky-map-2.png) → 地面 → 天空，另查[旋转](reports/batch1/sky-rotate.png)和[窄屏](reports/batch1/sky-map-4.png)。
## 下一步

无已知阻塞。收集第一章任务引导与成长节奏的试玩反馈，按计划为 S1-07 准备独立灰盒验收，覆盖重开、首次人工寻路、首跳与正常帧率采样。

## 回归风险

[旧原型报告](../../prototypes/skylands-sprint-01/reports/sprint-01.json) 记录了复位后首跳超时。S1-04 要验证接地、起跳和落地，当前正式版本已通过该回归，后续切层后仍需复测。

[技术决策](DECISIONS.md) · [项目规则](AGENTS.md)
