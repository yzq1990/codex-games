import { options } from './settings.ts'
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import type { EngineContext } from '../../contracts/runtime.ts'

export interface Engine extends EngineContext {
  frozen?: boolean
  encounter?: { scene: Scene; camera: PerspectiveCamera }
  beforeStep?: (seconds: number) => void
}

const engines = new WeakMap<HTMLElement, Promise<Engine>>()
let initialized: Promise<void> | undefined
const step = 1 / 60

export async function createEngine(host: HTMLElement): Promise<Engine> {
  const current = engines.get(host)
  if (current) return current
  const pending = start(host)
  engines.set(host, pending)
  try {
    return await pending
  } catch (error) {
    engines.delete(host)
    throw error
  }
}

async function start(host: HTMLElement): Promise<Engine> {
  await (initialized ??= RAPIER.init().catch((error) => {
    initialized = undefined
    throw error
  }))
  const scene = new Scene()
  const camera = new PerspectiveCamera(50, 1, 0.1, 1000)
  const renderer = new WebGLRenderer({ alpha: true, antialias: true })
  const canvas = renderer.domElement
  canvas.style.cssText = 'display:block;width:100%;height:100%'
  const physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  physics.timestep = step

  const engine: Engine = { scene, camera, renderer, physics, dispose }
  let disposed = false
  let frame = 0
  let last = performance.now()
  let accumulated = 0
  let nextFrame = 0
  let needsRedraw = true
  let limit = options.limit
  // A background tab can receive no animation frames until it is visible again.
  function resetClock() {
    last = performance.now()
    accumulated = nextFrame = 0
  }
  function render(now: number) {
    if (disposed) return
    if (limit !== options.limit) {
      limit = options.limit
      nextFrame = 0
    }
    if (engine.frozen || document.hidden) {
      last = now
      accumulated = 0
    }
    if (document.hidden || (engine.frozen && !needsRedraw) ||
        (limit && now + 0.8 < nextFrame && !needsRedraw)) {
      frame = requestAnimationFrame(render)
      return
    }
    needsRedraw = false
    if (limit) {
      const interval = 1000 / limit
      nextFrame = (nextFrame > 0 && now - nextFrame < interval ? nextFrame : now) + interval
    }
    accumulated = Math.min(
      5 * step,
      accumulated + Math.max(0, now - last) / 1000,
    )
    last = now
    while (accumulated >= step) {
      engine.beforeStep?.(step)
      physics.step()
      accumulated -= step
    }
    const view = engine.encounter ?? engine
    if (view !== engine && view.camera.aspect !== camera.aspect) {
      view.camera.aspect = camera.aspect
      view.camera.updateProjectionMatrix()
    }
    for (const child of view.scene.children)
      child.userData.refresh?.(view.camera)
    view.scene.traverseVisible((obj) => obj.userData.animate?.(now / 1000))
    renderer.render(view.scene, view.camera)
    if (!disposed) frame = requestAnimationFrame(render)
  }

  function resize() {
    if (disposed) return
    const width = Math.max(1, host.clientWidth)
    const height = Math.max(1, host.clientHeight)
    const ratio = Math.min(window.devicePixelRatio, options.quality === 'high' ? 1.5 : options.quality === 'medium' ? 1 : .75)
    if(canvas.width === Math.floor(width*ratio) && canvas.height === Math.floor(height*ratio) &&
       camera.aspect === width/height) return
    needsRedraw = true
    renderer.setDrawingBufferSize(
      width,
      height,
      ratio,
    )
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  function dispose() {
    if (disposed) return
    disposed = true
    engines.delete(host)
    cancelAnimationFrame(frame)
    observer.disconnect()
    document.removeEventListener('visibilitychange', resetClock)
    window.removeEventListener('resize', resize)
    window.removeEventListener('skylands-options', resize)
    canvas.remove()
    engine.beforeStep = undefined
    physics.free()
    renderer.dispose()
    renderer.forceContextLoss()
  }

  try {
    host.append(canvas)
    resize()
    observer.observe(host)
    document.addEventListener('visibilitychange', resetClock)
    window.addEventListener('resize', resize)
    window.addEventListener('skylands-options', resize)
    frame = requestAnimationFrame(render)
    return engine
  } catch (error) {
    dispose()
    throw error
  }
}
