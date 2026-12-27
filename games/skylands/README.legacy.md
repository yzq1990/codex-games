> 历史资料，已由《山河行》民间生活方向取代，不作为当前开发或发行标准。

# Skylands · 三界初醒

[游戏设计](docs/GDD.md) · [架构与接口](docs/ARCHITECTURE.md) · [迭代计划](docs/PLAN.md) · [工作室配置](studio.json) · [任务](tasks) · [专属技能](skills)

本目录运行 `npm run dev`，从标题页选择旅程或存档。标题页的山河图（`/?atlas`）默认按天空、地面、地下从上到下排列，间距为示意。点击层名进入单层，点击「返回三层总览」恢复。拖动旋转航图，滚轮或加减按钮缩放，点击百分比复位，点击出口按钮查看目标层。从标题进入游戏，或访问 `/?trial` 进入第一档。WASD 移动，左右方向键或拖动转向，空格跳跃，R 回到本层安全点。小地图白箭头表示镜头方向，金色方块表示通道。走近金色平台，接地后按 E 切层。切层成功后自动保存到达锚点，刷新回到该点。

访问 `/?trial=lift` 使用独立会话存档体验四链升降台。按 E 搭乘，拖动右下角「环视」摇杆、拖动画面或拨动手柄右摇杆旋转与俯仰。松开停转，离台恢复原探索视角。地面到站后向西走 6 米可再次乘台。

地面下台后保持默认朝向，按住 W 向北走，经溪市、望溪桥和 200 级登云阶进入云松观。面向山顶时向左是飞泉崖，向右是碧波湖。河湖可浅涉，村民分时出摊、避雨或巡夜，靠近按 E 打听消息。见[山谷全景](reports/valley/view.png)和[乘台穿云](reports/valley/qa/1440-lift-78.png)。

试玩时在画面内左右拖动转向、上下拖动调整俯仰，R 复位。见[新版实景](reports/blender/sky.png)和[建筑外景](reports/blender/views.png)。

### 山河纪事 · 开放世界

- 探索时按 **M** 打开[三界舆图](reports/field/islands.png)。地点可以直接追踪，跨层时先指向通道。营地默认开放，其余七座驿站需要到访。按住左 Shift 疾行，Esc 暂停、存档或返回标题。按 J 查委托，B 查钱和材料，C 或 K 查修行加成。
- [溪市](reports/field/qa/street.png)桥南找钱婆婆换灵石，西街找石九接「失温的炉火」，东街找青禾买护心散。桥北阿灯等着长明灯芯。沿登云阶上[云松观](reports/field/summit.png)可拜师和静修。
- 林地东口向东进入地下。找钟叔借矿镐，开采两条矿脉，读碑文解开[回声石门](reports/field/ruin.png)，进入洞窟，带上双矿与灯芯回村交差。
- 天空营地向北到凌霄殿领巡境令。天枢推演、鸣凤问答、玄月夜采和曜星观日都完成后，到北辰殿领取四象奖励。栖鹤殿可接送信委托，玉衡殿可为石九锻造的剑淬火。听风殿和朝霞殿入口照常开放。
- 探索中每 12 分钟过一个昼夜，清晨起雾，午后有雨。舆图可以休息到指定时辰，地下不下雨。任务、购买、驿站、追踪和时辰随当前档保存。

### 朝霞殿 · 天机阁

访问 `/?trial=cards`，或在探索时按 T 打开天机阁。天空营地向东走 34 米再向北走 16 米，在朝霞殿按 E 也能进入。与普通探索共用浏览器本地存档。神兵阁、万法阁和御灵阁合计 36 张卡，各可装备一件。在背包或功法面板选择「管理配装」，也可直接在天机阁装备后挑战青木林。

进入「装备背包」可对比当前、换上和强化后的属性。「连斩」优先攻速、剑阵伤害和灵狐追击，「续航」优先普攻伤害、回灵和生命上限。预览不会修改存档，点击「一键装备」才会替换三阁配装，不消耗碎片。每点装备回灵还可缩短 4% 剑阵冷却。入场后，剑阵栏显示冷却、缺少的灵力或可用状态。

首次十连三阁共用一次。单抽 100 灵石，十连 900 灵石。青木林前九层每层结算 60 灵石，第十层结算 360 灵石，中途退出保留已结算灵石。凡、灵、玄、地、天、仙基础概率依次为 45%、30%、16%、7%、1.8%、0.2%。每阁独立保底，连续 10、50、100 抽内至少获得地、天、仙品或更高品质各一次。重复卡按品质转成 1、2、3、5、8、12 枚通用碎片，升级至 2 至 5 级依次消耗 2、4、6、8 枚。无充值。

### 听风殿 · 青木林

访问 `/?trial=grove` 可从当前存档直接挑战。也可在天空营地朝西走 34 米，再往北走 16 米，到听风殿中央按 E。退出回到进入前的位置。直达入口共用普通探索存档，首次通关后自动装备青木灵印，此后每局初始生命从 150 提升到 180，重复通关不叠加。刷新后从安全锚点恢复，秘境内进度不保存。

WASD 移动，按住左键或 J 连斩，按住右键或 K 格挡减伤，Shift 闪避，1 释放剑阵，M 切换音效，Esc 暂停或继续。红圈可格挡，第五层起的紫圈需要走开或闪避。前九层清场后按 1、2、3 或点击选择强化，回复 35 生命和 50 灵力。第十层千年树妖半血狂暴。暂停时可查看强化列表或返回探索。

### Blender 资产

用 Blender 5.3.1 打开 [Skylands.blend](assets/models/Skylands.blend) 查看五组建筑。建筑、植被和人物源文件分别为 [architecture](assets/models/architecture.blend)、[nature](assets/models/nature.blend)、[travellers](assets/models/travellers.blend)。游戏读取同目录三份 GLB，编辑源文件后需重新导出。展示文件中模型已分开放置，导出时各模型恢复原点，保留名称、顶点色和 Y 向上。

以下命令从脚本重建，会覆盖同名源文件和 GLB。最后一步从实际地图抽取建筑组合，需已安装游戏依赖和 Chrome。

```sh
for model in architecture nature travellers; do
  /Applications/Blender.app/Contents/MacOS/Blender -b -t 2 --python-exit-code 1 -P "assets/models/$model.py"
done
node reports/blender/assemble.mjs
```

### 营地北侧宫城

[十殿平面图](reports/court/plan.png) · [鸟瞰](reports/court/view.png) · [Blender 宫城文件](reports/court/SkyCourt.blend)。宫墙外缘宽 100 米、深 80 米。默认视角从营地按 W 进入凌霄殿，继续向北可到北辰殿。沿北辰殿按 A 或 D 走到两翼，再按 S 依次穿过四座分殿回到主路。十殿首层四面开门。分殿名见平面图。运行 `node reports/court/assemble.mjs` 可从游戏布局重新生成宫城文件。

### 路线

[凌霄殿与万松殿](reports/blender/views.png)均可从四面步行进出。默认朝向下，从天空营地按 W 沿石道走约 25 米进入凌霄殿。从林地落点按 A 向西走约 20 米，经过返回天空的金色平台后，在宽石道处转向北按 W 进入万松殿。沿殿中金线可穿过对门，也可在中央纹饰处向左右出侧门。上层楼顶仅作外观。

默认视角下从营地按住 D 可直过两座木桥到第三座岛，按 A 返回。R 会回到本层安全点并恢复默认朝向。地面主路西侧是返回天空的入口，东侧通往地下。地下沿主路向东可回到地面。开发服务器运行时用 `node tests/trial.mjs "http://localhost:5173/?trial"` 检查首跳和复位，用 `node tests/rails.mjs "http://localhost:5173/?trial"` 复测双向贴栏与跳跃，`ROUNDS=10 node tests/journey.mjs "http://localhost:5173/?trial"` 加速复测十轮往返，端口按实际地址调整。此前的试验代码单独归档于 [prototypes](../../prototypes/skylands-sprint-01)，项目不依赖该目录。

新档在天空营地按 E 与守阁老人交谈，Enter 确认，Esc 取消。按 J 查看任务，B 打开背包，C 查看境界，K 查看功法。红点为任务，金色方块为通道。旧档仍从原安全点开始，跟随指引找老人。每次任务交互和切层完成后自动保存，刷新恢复最近安全点及任务进度。完成七段主线可突破炼气。另有归还药箱支线与两只破境宝匣。

开发服务器运行时，用 `node tests/chapter.mjs "http://localhost:5173/?trial"` 在独立 Chrome 中实走第一章，端口按实际地址调整。用 `node --test tests/q-0[0123].mjs` 复测任务和存档。

在仓库根目录复核配置、路由、待执行队列与构建。首次安装可在本目录运行 npm ci。

```sh
python3.12 scripts/studio.py
python3.12 scripts/studio.py --project games/skylands src/physics/controller.ts
python3.12 scripts/studio.py --plan games/skylands
(cd games/skylands && npm test)
python3.12 scripts/studio.py --build games/skylands
```

npm test 仅检查类型、任务绑定与模拟排批，不运行玩法任务，不改变任务状态。根工作室默认项目保持原设置，操作本项目时显式指定 games/skylands。

本目录运行 `node --test tests/s1-0[123456].mjs` 复测前六项任务，需 Node 24 和本机 Chrome。
