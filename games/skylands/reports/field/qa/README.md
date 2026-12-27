# 第二阶段独立验收

执行 `SKY_FIELD_QA=1 node --test tests/w-0*.mjs tests/r-09.mjs tests/r-10.mjs`，结果见 browser.txt，7 项全部通过。Chrome 159.0.8154.113，Apple M6，W-04 视口 1440×900，R-10 视口 1280×720。测试使用隔离的临时浏览器和服务，结束时关闭。

- W-01 验证白昼、雨天、夜晚、地下气候与时钟。
- W-02 检查十类模型的足点与尺寸。W-03 检查十殿及地标的标识和分层。
- W-04 在天空用 M 选商人追踪（atlas.png），载入第一章完成的林地测试档后沿路步行到溪市（street.png），按 E 交易（shop.png，bought.png），刷新后铜钱 560 → 460、灵石 10 → 60（bag.png）。切换雨天和夜晚（time-14.png，time-20.png），跨层传送并刷新恢复溪市（market-restored.png）。再买四次后验证余额不足不会改档。八张截图均已检查，未见明显遮挡。没有从新档连续跑完第一章。
- R-09 斜向疾行首次出现陷地，60 帧后 y 为 -0.256 米，位移约 10.118 米，见 before-physics-fix.txt。物理修复后同一断言通过，直行与斜行均接近每秒 10.5 米，松键、薄墙、首跳和接地通过。
- R-10 在设置内将 M 改为 N，战斗中旧键不静音，新键生效，模态框输入不会切换静音。测试只验证静音状态，不检查扬声器输出。

早期缺失实现和修复前的失败记录保存在含 red 的日志、failure.png、modules.txt 和 before-physics-fix.txt。最终结果以 browser.txt 为准。
