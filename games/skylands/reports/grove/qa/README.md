# G-05 听风殿独立实走

从游戏根目录运行以下命令，另开终端在本目录执行 `node check.mjs`。

```
npx vite build --outDir reports/grove/qa/build
npx vite preview --outDir reports/grove/qa/build --port 5726 --strictPort
```

Apple M1、Chrome 159、1280×800，加速 RAF。营地向西 34 米再向北 16 米，E 入场，开始试炼，等待受击降到 0 触发失败，重试应回满 150，Esc 应暂停和继续，退出应回到同一位置。十轮进出后预计探索 HUD 的碰撞体、几何体与纹理计数稳定，且能继续步行。全部通过，详见 browser.txt 与截图。未测最终通关、存档与帧率。构建有大包警告。
