import { attachYard, yardBuildings } from './yard.ts'
import { porter } from './delivery.ts'
import * as T from 'three'
import { riverLife, soupSteam } from './riverLife.ts'
import { cabbageLeaves, farmstead } from './farm.ts'
import { climate, worldMinutes } from '../effects/weather.ts'
import type { Box, landmarks } from '../core/landmarks.ts'
import { model, type Place } from '../core/models.ts'
import type { Solid } from '../world/region.ts'

const wood = 0x753c29,
  beam = 0x4a2e29,
  ash = 0x6d7775,
  brass = 0xe8b458
const silk = [0xb44129, 0x28767a, 0xd38a32, 0x4c5e8e]
const sides = [-1, 1]

/** Both streets face south (+Z). Keep the bridge sightline and market lanes clear. */
export function village(
  box: Box,
  place: Place,
  kit: ReturnType<typeof landmarks>,
  solid?: Solid,
) {
  farmstead(box, kit, solid)
  yardBuildings(box, kit, solid)
  riverLife(box, kit, solid)
  function house(
    x: number,
    z: number,
    w: number,
    d: number,
    storeys: number,
    trim: number,
  ) {
    const h = 3.35
    const wall = storeys === 1 ? 0xf2e7cb : 0xfff3d7
    box(x, 0.24, z, w + 0.3, 0.48, d + 0.3, ash)
    box(x, 0.46, z, w + 0.34, 0.08, d + 0.34, 0xafad98)
    solid?.(
      x,
      (storeys * h + 0.4) / 2,
      z,
      w + 0.24,
      storeys * h + 0.4,
      d + 0.24,
    )
    for (let i = 0; i < storeys; i++) {
      const y = i * h + 0.42
      box(x, y + h * 0.5, z, w, h, d, wall)
      for (const side of sides) {
        const front = z + (side * d) / 2
        for (const t of sides) {
          box(x + (t * w) / 2, y + h * 0.5, front, 0.23, h, 0.24, beam)
          const u = x + t * w * 0.31
          box(u, y + 1.64, front, 1.65, 1.64, 0.17, 0xf5c677)
          place('window', u, y + 0.8, front + side * 0.11, 1.66, 1.7, 0.12)
          box(u, y + 0.76, front, 1.94, 0.14, 0.47, trim)
          box(u, y + 2.55, front, 1.95, 0.16, 0.5, beam)
          box(
            x + (side * w) / 2,
            y + 1.78,
            z + t * d * 0.21,
            0.2,
            1.5,
            1.25,
            0xeac68c,
          )
          place(
            'window',
            x + side * (w / 2 + 0.12),
            y + 1,
            z + t * d * 0.21,
            1.25,
            1.54,
            0.13,
            Math.PI / 2,
          )
        }
        box(x, y + h - 0.26, front, w + 0.38, 0.32, 0.34, wood)
        box(x + (side * w) / 2, y + h - 0.26, z, 0.3, 0.34, d + 0.38, wood)
        box(x, y + 0.17, front, w, 0.23, 0.24, trim)
        box(x + (side * w) / 2, y + 0.17, z, 0.25, 0.23, d, trim)
      }
      const face = z + d / 2
      for (const side of sides) {
        box(x + side * 0.52, y + 1.26, face, 0.99, 2.55, 0.24, wood)
        box(x + side * 1.12, y + 1.43, face, 0.2, 2.9, 0.28, beam)
        box(x + side * 0.17, y + 1.13, face + 0.15, 0.11, 0.19, 0.11, brass)
        if (!i) kit.lantern(x + side * (w / 2 - 0.28), y + 2.44, face + 0.51)
      }
      if (i) {
        box(x, y, face + 0.35, w + 0.4, 0.26, 1.48, beam)
        box(x, y + 0.94, face + 1, w + 0.2, 0.14, 0.14, wood)
        for (let j = 0; j <= 14; j++)
          box(
            x + w * (j / 14 - 0.5),
            y + 0.46,
            face + 1,
            0.095,
            0.94,
            0.095,
            trim,
          )
      }
      if (i < storeys - 1) kit.roof(x, y + h - 0.24, z, w + 2, d + 1.7)
    }
    box(x, 0.135, z + d / 2 + 0.26, 2.6, 0.27, 0.68, ash)
    box(x, 3.13, z + d / 2 + 0.23, 2.3, 0.55, 0.14, trim)
    for (const delta of [-0.54, 0, 0.54])
      box(
        x + delta,
        3.13,
        z + d / 2 + 0.32,
        0.22,
        0.25,
        0.07,
        brass,
        Math.PI / 4,
      )
    kit.roof(x, storeys * h + 0.42, z, w + 2.1, d + 2.1)
    if (storeys > 1) {
      // Tall wine banner on a projecting wooden crossbar.
      const pole = x - w / 2 + 0.4
      box(pole, 5.8, z + d / 2 + 1.22, 0.13, 0.14, 2.9, beam)
      box(pole, 4.4, z + d / 2 + 2.45, 0.96, 2.8, 0.08, trim)
      for (const y of [3.15, 5.64])
        box(pole, y, z + d / 2 + 2.45, 0.98, 0.09, 0.1, brass)
      for (const sign of [-1, 1])
        box(
          pole,
          4.53,
          z + d / 2 + 2.5,
          0.16,
          1.2,
          0.05,
          brass,
          (sign * Math.PI) / 4,
        )
    }
  }
  // A pair of inns flank the approach to the mountain.
  house(-78, -91, 7.6, 6.1, 1, wood)
  house(-63, -91, 11.6, 7.2, 2, silk[0])
  house(-50.8, -91, 7.1, 5.6, 1, silk[1])
  house(-16, -92, 9.8, 7, 2, silk[1])
  house(4, -91, 8.2, 6, 1, wood)
  house(-79, -57.1, 8.4, 4.7, 1, silk[1])
  house(-63, -57.2, 7.2, 4.6, 1, wood)
  house(-13, -57, 7.4, 4.55, 1, silk[0])
  house(4, -57.2, 8.2, 4.5, 1, silk[1])

  function stall(x: number, z: number, index: number) {
    const color = silk[index % 4]
    solid?.(x, 1.33, z, 3.52, 2.66, 1.57)
    for (const side of sides) {
      box(x + side * 1.56, 1.24, z, 0.13, 2.48, 0.13, beam)
      box(x + side * 1.56, 2.45, z, 0.16, 0.22, 2.06, wood)
    }
    box(x, 0.48, z, 3.32, 0.94, 1.38, wood)
    box(x, 0.94, z, 3.6, 0.11, 1.57, 0xc78a46)
    for (let i = 0; i < 9; i++) {
      const c = i % 2 ? 0xffe8bf : color,
        px = x + (i - 4) * 0.42
      box(px, 2.6, z, 0.42, 0.16, 2.24, c)
      box(px, 2.43, z + 1.08, 0.42, 0.29, 0.1, c)
      box(px, 0.6, z + 0.71, 0.37, 0.41, 0.06, color)
    }
    for (let j = -1; j <= 1; j++) {
      const px = x + j * 1.09
      box(px, 1.06, z, 0.98, 0.16, 1.12, 0xd2ad6b)
      for (let k = 0; k < 6; k++)
        box(
          px + ((k % 3) - 1) * 0.27,
          1.22,
          z + (k < 3 ? 0.21 : -0.21),
          0.24,
          0.22,
          0.26,
          [0xe24820, 0x7caa36, 0xffb42a][(index + j + 4) % 3],
          k * 0.33,
        )
    }
  }
  stall(-37.8, -51.2, 1)
  box(-37.8, 2.58, -50.02, 2.41, 0.64, 0.12, beam)
  for (const s of sides) kit.lantern(-37.8 + s * 1.52, 2.02, -49.99)
  for (const [i, x] of [-70, -48, -43, -22, -5].entries()) stall(x, -55.6, i)
  for (const [i, x] of [-79, -72, -50, -18, -12, 1, 6].entries())
    stall(x, -84.5, i + 1)
  for (const [x, z] of [
    [-70, -58.4],
    [-5, -59],
    [-4, -88],
    [-70, -96],
  ]) {
    for (const s of sides) {
      box(x + s * 1.87, 1.2, z, 0.12, 2.4, 0.12, wood)
      solid?.(x + s * 1.87, 1.2, z, 0.12, 2.4, 0.12)
    }
    box(x, 2.3, z, 4, 0.08, 0.08, beam)
    silk.forEach((color, i) => {
      const px = x + (i - 1.5) * 0.87
      box(px, 1.78, z, 0.7, 1.06, 0.055, color)
      box(px, 1.43, z, 0.71, 0.1, 0.06, 0xffe6ae)
    })
  }
  const wheelX = -54,
    wheelY = 2.08,
    wheelZ = -62
  for (const s of sides) {
    box(wheelX, 1.1, wheelZ + s * 0.85, 0.42, 2.46, 0.38, wood)
    box(wheelX, 0.28, wheelZ + s * 0.85, 0.85, 0.56, 0.78, ash)
  }
  box(wheelX, wheelY, wheelZ, 0.33, 0.33, 2.4, beam)
  solid?.(wheelX, wheelY, wheelZ, 4.74, 4.5, 1.95)

  return (root: T.InstancedMesh) => {
    // Use the same cube and terrain material. Only the leaves change at harvest.
    const leaves: Parameters<Box>[] = []
    cabbageLeaves((...leaf) => leaves.push(leaf))
    const crops = new T.InstancedMesh(root.geometry, root.material, leaves.length)
    crops.name = 'cabbage-leaves'
    crops.castShadow = crops.receiveShadow = true
    leaves.forEach(([x, y, z, w, h, d, color, yaw = 0], i) => {
      const transform = new T.Matrix4().makeRotationY(yaw)
      transform.scale(new T.Vector3(w, h, d)).setPosition(x, y, z)
      crops.setMatrixAt(i, transform)
      crops.setColorAt(i, new T.Color(color))
    })
    root.add(crops)
    root.userData.setHarvested = (harvested: boolean) => {
      if (crops.visible === harvested) crops.visible = !harvested
    }
    root.addEventListener('dispose', () => {
      crops.removeFromParent()
      crops.dispose()
      delete root.userData.setHarvested
    })
    const blades = 20
    const wheel = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ roughness: 0.78 }),
      blades * 4,
    )
    wheel.name = 'village-wheel'
    wheel.position.set(wheelX, wheelY, wheelZ)
    let idx = 0
    function bar(
      a: number,
      r: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: number,
    ) {
      const m = new T.Matrix4().makeRotationZ(a).scale(new T.Vector3(w, h, d))
      m.setPosition(r * Math.cos(a), r * Math.sin(a), z)
      wheel.setMatrixAt(idx, m)
      wheel.setColorAt(idx++, new T.Color(c))
    }
    for (let i = 0; i < blades; i++) {
      const a = (i * Math.PI * 2) / blades
      for (const z of [-0.54, 0.54]) bar(a, 2.04, z, 0.2, 0.69, 0.15, beam)
      bar(a, 2.2, 0, 0.44, 0.11, 1.35, i % 2 ? 0xaf713a : 0xc68e54)
      bar(a, 1, 0, 2, 0.1, 0.19, wood)
    }
    wheel.castShadow = wheel.receiveShadow = true
    root.add(wheel)

    // One geometry for all residents. Each patrol turns at the ends of its own lane.
    const tracks = [
      [-85, -43, -52.3],
      [-75, -45, -49.8],
      [-24, 8, -51.8],
      [-83, -51, -81.9],
      [-80, -48, -79.9],
      [-21, 9, -81.3],
    ]
    // Keep the buyer out of the passing residents' talk targets.
    const buyer = model('villager')
    if (buyer) {
      buyer.name = '沈掌柜'
      buyer.setMatrixAt(0, new T.Matrix4().makeRotationY(1.12).setPosition(-36.38, 0.05, -49.55))
      root.add(buyer)
    }
    const prototype = model('villager')
    const walkers =
      prototype &&
      new T.InstancedMesh(prototype.geometry, prototype.material, tracks.length)
    prototype?.dispose()
    if (walkers) {
      walkers.name = 'village-walkers'
      walkers.userData.residents = []
      walkers.castShadow = walkers.receiveShadow = true
      walkers.frustumCulled = false
      walkers.instanceMatrix.setUsage(T.DynamicDrawUsage)
      root.add(walkers)
    }
    const pose = new T.Matrix4()
    const steam = soupSteam(root)
    porter(root)
    attachYard(root)
    const animate = (time: number) => {
      steam(time)
      wheel.rotation.z = time * 0.36
      const minute = worldMinutes()
      if (buyer) buyer.visible = minute >= 360 && minute < 1080
      if (!walkers) return
      // Stagger the opening of the stalls. Two watchmen stay on the streets
      // after closing, while the daytime residents shelter from the rain.
      const rainy = climate(Math.floor(minute), 'surface').weather === '雨'
      let active = 0
      tracks.forEach(([min, max, z], i) => {
        const guard = i === 0 || i === 5
        if (!guard && (minute < 330 + i * 18 || minute > 1150 - i * 14)) return
        const shelter = rainy && !guard
        const length = max - min,
          speed = 1.22 + 0.22 * (i % 3)
        const t =
          ((minute / 2) * speed + length * (0.35 + i * 0.39)) % (2 * length)
        const heading = t < length ? -1 : 1
        pose.makeRotationY(shelter ? Math.PI : (heading * Math.PI) / 2)
        pose.setPosition(
          shelter ? [-78, -70, -5, -79, -50, 6][i] : max - Math.abs(length - t),
          0.05 + (shelter ? 0 : 0.047 * Math.abs(Math.sin(t * 5))),
          shelter ? (i < 3 ? -54.36 : -83.26) : z,
        )
        walkers.userData.residents[active] = i
        walkers.setMatrixAt(active++, pose)
      })
      walkers.count = active
      walkers.instanceMatrix.needsUpdate = true
    }
    animate(0)
    root.userData.animate = animate
    root.addEventListener('dispose', () => {
      for (const mesh of [wheel, walkers, buyer]) {
        if (!mesh) continue
        mesh.dispose()
        mesh.geometry.dispose()
        ;(mesh.material as T.Material).dispose()
      }
      delete root.userData.animate
    })
  }
}
