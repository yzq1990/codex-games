import '../systems/field.css'
import '../systems/pavilion.css'
import '../systems/realm.css'
import { loadModels } from './models.ts'
import { atmosphere } from '../effects/atmosphere.ts'
import { relief } from './relief.ts'
import * as T from 'three'
import { world } from '../../data/layers/index.ts'
import type { LayerId } from '../../contracts/world.ts'
import { startGame } from '../main.ts'
import { names, heightLabel } from './map.ts'
import { createEngine } from './index.ts'

const host = document.querySelector<HTMLElement>('#view')!
const title = document.querySelector('h1')!
const nav = document.querySelector('nav')!
const hint = document.querySelector('#hint')!
const verbs = { fall: '沿山道下山', launch: '沿官道上山', cave: '穿过洞口' }

export async function preview() {
  await loadModels()
  const engine = await createEngine(host)
  const { scene, camera } = engine
  const sun = new T.DirectionalLight(0xffecc3, 2.4)
  sun.position.set(-6, 9, 4)

  if (new URLSearchParams(location.search).has('trial')) {
    engine.renderer.shadowMap.enabled = true
    engine.renderer.shadowMap.type = T.PCFShadowMap
    let release: (() => void) | undefined
    const stop = startGame(engine, (layer, solid) => {
      const mesh = relief(layer, solid)
      mesh.addEventListener('added', () => {
        if(mesh.parent!==scene)return
        release?.()
        release = atmosphere(scene, camera, layer)
      })
      return mesh
    })
    window.addEventListener('pagehide', (event) => {
      if (event.persisted) return
      release?.()
      stop()
      engine.dispose()
    })
    return
  }
  scene.add(sun, new T.HemisphereLight(0xdfffff, 0xbfa3ff, 1.7))
  const main = document.querySelector('main')!
  const levels = document.querySelector<HTMLElement>('#levels')!
  const overview = document.querySelector<HTMLButtonElement>('#overview')!
  const layers = Object.values(world.layers).sort(
    (a, b) => b.originY - a.originY,
  )
  const models = layers.map(({ id }) => {
    const group = new T.Group()
    const mesh = relief(id)
    group.add(mesh)
    scene.add(group)
    const button = document.createElement('button')
    button.dataset.layer = id
    button.textContent = names[id]
    const elevation = document.createElement('span')
    elevation.textContent = heightLabel(id)
    button.append(elevation)
    button.onclick = () => show(id)
    levels.append(button)
    return { id, group, mesh, size: mesh.boundingBox!.getSize(new T.Vector3()) }
  })
  let focused: LayerId | undefined
  let angle = 0
  const reset = document.querySelector<HTMLButtonElement>('#reset')!
  function zoom(value: number) {
    camera.zoom = T.MathUtils.clamp(value, 0.65, focused ? 2.5 : 1.12)
    camera.updateProjectionMatrix()
    reset.textContent = Math.round(camera.zoom * 100) + '%'
    fit()
  }
  document.querySelector<HTMLButtonElement>('#plus')!.onclick = () =>
    zoom(camera.zoom * 1.2)
  document.querySelector<HTMLButtonElement>('#minus')!.onclick = () =>
    zoom(camera.zoom / 1.2)
  reset.onclick = () => {
    angle = 0
    zoom(1)
  }
  host.onwheel = (e) => {
    e.preventDefault()
    zoom(camera.zoom * Math.exp(-e.deltaY * (e.deltaMode === 0 ? 0.002 : 0.04)))
  }
  function fit() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    camera.aspect = w / h
    // Space the rows for legibility. Altitudes and travel use world units.
    if (!focused) {
      camera.fov = 7
      const distance = 1800
      camera.far = 4000
      camera.position.set(0, 0, distance)
      camera.lookAt(0, 0, 0)
      camera.updateProjectionMatrix()
      const unitsPerPixel =
        (2 * distance * Math.tan(T.MathUtils.degToRad(camera.fov / 2))) / h
      const narrow = w < 700
      const left = levels.offsetLeft + levels.offsetWidth
      const available = w - left
      const row = levels.clientHeight / models.length
      let previousWidth = Infinity
      models.forEach(({ group, size }, index) => {
        const center = levels.offsetTop + (index + 0.5) * row
        const pitch = narrow ? 0.55 : 0.29
        const depth = Math.hypot(
          size.x * Math.sin(angle),
          size.z * Math.cos(angle),
        )
        const width = Math.hypot(
          size.x * Math.cos(angle),
          size.z * Math.sin(angle),
        )
        const scale = Math.min(
          (previousWidth * 0.9) / width,
          (available * 0.84) / width,
          (row * 0.9) / (depth * Math.sin(pitch) + size.y * Math.cos(pitch)),
        )
        previousWidth = scale * width
        group.scale.setScalar(scale * unitsPerPixel)
        group.position.set(
          (left * 0.44 * unitsPerPixel) / camera.zoom,
          ((h / 2 - center) * unitsPerPixel) / camera.zoom,
          0,
        )
        group.rotation.set(pitch, angle, 0, 'XYZ')
      })
      return
    }
    camera.fov = 50
    camera.updateProjectionMatrix()
    const { size } = models.find((m) => m.id === focused)!
    const portrait =
      host.clientWidth < host.clientHeight && size.x > size.z * 1.4
    const yaw = portrait ? angle + Math.PI / 2 : angle
    const depth = Math.hypot(size.x * Math.sin(yaw), size.z * Math.cos(yaw))
    const width = Math.hypot(size.x * Math.cos(yaw), size.z * Math.sin(yaw))
    const distance = Math.max(
      ((width * (portrait ? 1.34 : 1.45)) / host.clientWidth) *
        host.clientHeight,
      depth * (portrait ? 1.48 : 1.14) + size.y * 0.52,
    )
    camera.position.set(
      Math.sin(yaw) * distance * (portrait ? 0.48 : 0.85),
      distance * (portrait ? 0.88 : 0.55),
      Math.cos(yaw) * distance * (portrait ? 0.48 : 0.85),
    )
    camera.lookAt(0, 0, 0)
  }
  function show(id?: LayerId) {
    focused = id
    main.classList.toggle('stack', !id)
    overview.hidden = !id
    for (const model of models) {
      model.group.visible = !id || model.id === id
      model.group.position.set(0, 0, 0)
      model.group.scale.setScalar(1)
      model.group.rotation.set(0, 0, 0)
    }
    angle = 0
    zoom(1)
    nav.replaceChildren()
    if (!id) {
      title.textContent = '山河行 · 全境'
      hint.textContent = '点击地名查看详情 · 拖动旋转'
      return
    }
    title.textContent = names[id]
    const routes = world.portals.filter((p) => p.from.layer === id)
    hint.textContent = '金色门标记出口 · ' + routes.length + ' 条路线'
    nav.replaceChildren(
      ...routes.map((p) => {
        const button = document.createElement('button')
        button.textContent = verbs[p.mode] + ' → ' + names[p.to.layer]
        button.onclick = () => show(p.to.layer)
        return button
      }),
    )
  }
  overview.onclick = () => show()
  show()
  const observer = new ResizeObserver(fit)
  observer.observe(host)
  host.onpointerdown = (e) => host.setPointerCapture(e.pointerId)
  host.onpointermove = (e) => {
    if (!host.hasPointerCapture(e.pointerId)) return
    angle -= e.movementX * 0.009
    fit()
  }
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return
    observer.disconnect()
    for (const { mesh, group } of models) {
      scene.remove(group)
      mesh.geometry.dispose()
      mesh.material.dispose()
      mesh.dispose()
    }
    engine.dispose()
  })
}
