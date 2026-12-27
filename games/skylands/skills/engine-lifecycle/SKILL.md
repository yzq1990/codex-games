---
name: engine-lifecycle
description: Skylands 引擎启动与资源管理时使用。凡涉及 createEngine、渲染循环、固定步长、监听器、切后台、dispose、内存或 WebGL context 泄漏、黑屏与重复画布的改动，都应先读本技能。
---

# 引擎启动与资源管理

## 先读
`contracts/runtime.ts`（EngineContext）、`src/core/index.ts`。只改场景内容时不需要本技能。

## 现有约定
- 同一 host 只有一个 Engine（WeakMap 缓存 Promise）。渲染器和物理世界的唯一所有者是 Engine，其他模块只借用。
- Rapier 初始化成功后才建场景；失败要清掉缓存，允许重试。
- 物理步长固定 1/60 秒，单帧最多补 5 步；`document.hidden` 或 `frozen` 时清零累计时间。
- 自带 `userData.animate` / `refresh` 的对象由渲染循环驱动，不另开 requestAnimationFrame。

## 步骤
1. 列出本次新增的资源：监听器、观察器、定时器、几何体、材质、纹理、刚体与碰撞体。
2. 每项写明由谁释放。监听器优先挂 AbortController 的 `signal`。
3. 释放必须幂等，启动中途抛错也要走同一条清理路径。

```ts
export function mount(scene: Scene, onBlur: () => void): () => void {
  const events = new AbortController()
  const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial())
  scene.add(mesh)
  window.addEventListener('blur', onBlur, { signal: events.signal })
  return () => {
    if (events.signal.aborted) return
    events.abort()
    mesh.removeFromParent()
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
}
```

## 常见坑
- 共享材质被某个区域释放，其他区域变黑。
- 用帧数或 `setTimeout` 推动玩法时间，高刷屏上速度变快。

## 验收
重复启动、销毁 10 次，记录画布数、监听器数、`renderer.info.memory`、`physics.colliders.len()`，应回到基线。切后台 30 秒再切回，角色不瞬移、不穿地。运行 `npm test`、`npm run build`。
