import { liftLook } from './liftLook.ts'
import * as T from 'three'
import { world } from '../../data/layers/index.ts'
import type { LayerId } from '../../contracts/world.ts'
import type { Region } from '../world/region.ts'
import type { Engine } from '../core/index.ts'
import type { buildActor } from '../core/actor.ts'
import { createHoist } from '../core/hoist.ts'

const sky = world.layers.sky,
  land = world.layers.surface
const dock = (layer: LayerId) =>
  layer === 'sky' ? sky.anchors.drop : land.anchors.updraft
const board = 1.35,
  motion = 13.5,
  leave = 1.65
export const duration = board + motion + leave
const ease = (v: number) => T.MathUtils.smoothstep(v, 0, 1)
const mix = T.MathUtils.lerp

// A constant-speed middle with soft acceleration and braking at the landings.
export function altitudeAt(seconds: number, ascending: boolean) {
  const t = T.MathUtils.clamp((seconds - board) / motion, 0, 1)
  const ramp = 0.13
  const progress =
    (t < ramp
      ? (t * t) / (2 * ramp)
      : t > 1 - ramp
        ? 1 - ramp - (1 - t) ** 2 / (2 * ramp)
        : t - ramp / 2) /
    (1 - ramp)
  return mix(land.originY, sky.originY, ascending ? progress : 1 - progress)
}

// Transparent feathered banks stay at fixed altitude, clear of the four chains.
export function cloudBanks() {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
   varying vec2 pt;
   void main(){
     pt=uv*2.-1.;
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
    fragmentShader: `
   varying vec2 pt;
   void main(){
     float edge=length(pt)+.07*sin(11.*pt.x+6.*pt.y)+.035*sin(23.*pt.y-5.*pt.x);
     gl_FragColor=vec4(.89,.95,1.,.38*(1.-smoothstep(.12,1.,edge)));
     #include <colorspace_fragment>
   }`,
  })
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(), material, 48)
  const p = new T.Object3D()
  for (let i = 0; i < 48; i++) {
    const theta = i * 2.4,
      r = 13 + (i % 6) * 5
    p.position.set(
      Math.sin(theta) * r,
      62 + 6 * Math.sin(i * 3.7),
      Math.cos(theta) * r,
    )
    p.rotation.set(-0.4 - (i % 4) * 0.32, theta, 0, 'YXZ')
    p.scale.set(18 + (i % 5) * 2, 9 + (i % 4), 1)
    p.updateMatrix()
    mesh.setMatrixAt(i, p.matrix)
  }
  mesh.addEventListener('dispose', () => {
    mesh.geometry.dispose()
    material.dispose()
  })
  return mesh
}

export function createLift(
  engine: Engine,
  avatar: ReturnType<typeof buildActor>,
  ui: { heading: HTMLElement; hint: HTMLElement; prompt: HTMLElement },
) {
  const { scene, camera } = engine
  const { actor, shadow, boots } = avatar
  const look = liftLook(engine.renderer.domElement)
  const hoist = createHoist()
  scene.add(hoist.root)
  let advance: ((dt: number) => void) | undefined
  let release: (() => void) | undefined
  function park(layer: LayerId) {
    hoist.root.visible = layer !== 'depths'
    if (!hoist.root.visible) return
    hoist.root.position.set(...dock(layer))
    hoist.setHeight(world.layers[layer].originY)
  }

  function ride(
    from: Region,
    to: Region,
    signal: AbortSignal,
    exitOffset: T.Vector3,
  ) {
    const up = to.layer === 'sky'
    const start = world.layers[from.layer].originY
    const end = world.layers[to.layer].originY
    const [x, , z] = dock(from.layer),
      [tx, , tz] = dock(to.layer)
    const exitX = to.spawn[0] - tx,
      exitZ = to.spawn[2] - tz
    const initial = actor.position.clone()
    const initialOffset = camera.position.clone().sub(initial)
    initialOffset.y -= up ? 0.9925 : 1.6425
    const entryAngle = Math.atan2(-initialOffset.x, initialOffset.z)
    const exitAngle = Math.atan2(-exitOffset.x, exitOffset.z)
    look.show()
    const oldYaw = actor.rotation.y
    const fog = scene.fog instanceof T.FogExp2 ? scene.fog : null
    const density = fog?.density ?? 0
    const stage = new T.Group()
    // Parent the prepared mesh to a staging group so its 'added' event does
    // not activate the destination sky and lights before the journey commits.
    const terrain = to.terrain
    stage.position.set(x - tx, end - start, z - tz)
    scene.add(stage)
    const clouds = cloudBanks()
    clouds.position.set(tx, -end, tz)
    stage.add(terrain, clouds)
    terrain.userData.refresh?.({ position: { x: tx, z: tz } })
    const island = up ? terrain : from.terrain
    const casting = island.castShadow
    const at = new T.Vector3(),
      view = new T.Vector3()
    const state = up ? '上升中' : '下降中'
    const arrival = up ? '天空群岛' : '地面林地'
    ui.hint.dataset.state = state
    ui.hint.textContent = '四链升降台　·　' + state
    ui.prompt.textContent = '前往' + arrival
    let elapsed = 0
    let exitTurn: number | undefined
    return new Promise<void>((resolve, reject) => {
      const cancel = () => reject(new Error('升降取消'))
      signal.addEventListener('abort', cancel, { once: true })
      release = () => {
        signal.removeEventListener('abort', cancel)
        stage.removeFromParent()
        clouds.dispose()
        if (terrain.parent === stage) stage.remove(terrain)
        island.castShadow = casting
        if (fog) fog.density = density
        look.hide()
        delete ui.hint.dataset.lookYaw
        delete ui.hint.dataset.altitude
        actor.rotation.y = oldYaw
        advance = undefined
        release = undefined
      }
      advance = (dt) => {
        try {
          elapsed = Math.min(elapsed + dt, duration)
          const aboard = ease(elapsed / board),
            off = ease((elapsed - board - motion) / leave)
          const height = altitudeAt(elapsed, up)
          const y = height - start
          const below = sky.originY - height
          const open = T.MathUtils.smoothstep(below, 10, 23)
          const flying = aboard * (1 - off)
          island.castShadow = casting && below < 12
          if (fog) fog.density = mix(density, 0.004, flying)
          hoist.root.position.set(x, y, z)
          hoist.setHeight(height)
          actor.position.set(
            mix(initial.x, x, aboard) + exitX * off,
            y + 0.015 + 0.032 * flying,
            mix(initial.z, z, aboard) + exitZ * off,
          )
          actor.rotation.y = mix(oldYaw, up ? Math.PI / 2 : -Math.PI / 2, off)
          boots[0].position.z =
            aboard < 1 || off > 0 ? Math.sin(elapsed * 15) * 0.13 : 0
          boots[1].position.z = -boots[0].position.z
          shadow.position.copy(actor.position)
          shadow.position.y += 0.022
          const orbit = look.step(dt)
          // Keep the lens under the canopy and inside the bore until clear of the island.
          const tilt = 0.835 + orbit.pitch
          const reach = mix(1.95, 14.4 * Math.cos(tilt), open)
          const rise = mix(
            3.9 + orbit.pitch * 0.8,
            1.32 + 14.4 * Math.sin(tilt),
            open,
          )
          const normal = off > 0 ? exitOffset : initialOffset
          // Select the nearest equivalent angle once, so passing ±π while
          // disembarking cannot reverse the return arc.
          if (off > 0)
            exitTurn ??=
              exitAngle +
              2 * Math.PI * Math.round((orbit.yaw - exitAngle) / (2 * Math.PI))
          const angle = mix(
            mix(entryAngle, orbit.yaw, aboard),
            exitTurn ?? orbit.yaw,
            off,
          )
          const sx = -Math.sin(angle),
            sz = Math.cos(angle)
          const radius = mix(Math.hypot(normal.x, normal.z), reach, flying)
          const targetHeight = mix(up ? 1 : 1.65, up ? 1.65 : 1, off) + 0.0075
          const eye = mix(targetHeight + normal.y, rise, flying)
          view.set(
            actor.position.x + sx * radius,
            y + eye,
            actor.position.z + sz * radius,
          )
          const ahead = mix(0.24, 3.1, open) * flying
          at.set(
            actor.position.x - sx * ahead,
            y + mix(targetHeight, 1.03, flying),
            actor.position.z - sz * ahead,
          )
          camera.position.copy(view)
          camera.lookAt(at)
          ui.hint.dataset.lookYaw = angle.toFixed(4)
          ui.hint.dataset.altitude = height.toFixed(3)
          ui.heading.textContent =
            '四链升降台　' + (up ? '↑' : '↓') + ' ' + height.toFixed(1) + ' 米'
          if (elapsed >= duration) {
            advance = undefined
            resolve()
          }
        } catch (error) {
          advance = undefined
          reject(error)
        }
      }
    })
  }
  return {
    park,
    ride,
    step(dt: number) {
      advance?.(dt)
    },
    finish(layer: LayerId) {
      release?.()
      park(layer)
    },
    dispose() {
      release?.()
      look.dispose()
      hoist.root.removeFromParent()
      hoist.dispose()
    },
  }
}
