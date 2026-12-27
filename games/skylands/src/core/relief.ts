import { ridges,farms,mine,plaques } from '../art/countryside.ts'
import { villageReserve } from '../../data/layers/valley.ts'
import { approach, hillside, flock } from './valley.ts'
import { mountains } from '../art/mountains.ts'
import { village } from '../art/village.ts'
import { water } from '../effects/water.ts'
import { canopy } from './canopy.ts'
import { court, inCourt } from '../../data/layers/court.ts'
import { buildCourt } from './court.ts'
import { scenery } from './models.ts'
import { finishes } from './finishes.ts'
import { palaces, palace, forecourt } from './palaces.ts'
import { garden, reserved } from '../../data/layers/garden.ts'
import { landmarks } from './landmarks.ts'
import * as T from 'three'
import {
  world,
  islands,
  radii,
  gridRadius,
  cellSize,
} from '../../data/layers/index.ts'
import type { LayerId, Vec3 } from '../../contracts/world.ts'
import { targets } from '../systems/story.ts'
import type { Solid } from '../world/region.ts'

// 航图与实景共用地形，仅实景注册碰撞。
export function relief(id: LayerId, solid?: Solid) {
  const { place, attach } = scenery(!!solid)
  const [dock] = world.layers.sky.anchors.drop
  const blocks: T.Matrix4[] = []
  const colors: T.Color[] = []
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    angle = 0,
  ) {
    blocks.push(
      new T.Matrix4()
        .makeRotationY(angle)
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y, z),
    )
    colors.push(new T.Color(color))
  }
  const kit = landmarks(box, solid, place)
  const { roof, gate, pavilion, terrace, tree, lamp, lantern } = kit
  if(id==='sky'){
 ridges(box,kit,solid)
 buildCourt(box,place,kit,solid)
 }else if(id==='surface')farms(box,kit,solid)
 else mine(box,kit,solid)
 const crop=(x:number,z:number)=>id==='surface'&&((Math.abs(x+15)<7&&z< -28&&z>-46)||(Math.abs(x-14)<7&&z< -29&&z>-47)||(Math.abs(x+79)<7&&z< -15&&z> -35))
  if (id === 'surface') approach(box, place, kit, solid)
  const addVillage =
    id === 'surface' ? village(box, place, kit, solid) : undefined
  const site = id === 'depths' ? undefined : palaces[id]
  if (site) palace(site, box, solid, roof, place)
  const clear = (x: number, z: number) =>crop(x,z)||
    (id === 'surface' && villageReserve(x, z)) ||
    (id === 'sky' && inCourt(x, z, 3)) ||
    (site && forecourt(site, x, z))
  const layer = world.layers[id]
  const chapterSites = targets.filter((t) => t.layer === id)
  const cave = id === 'depths'
  const anchors = Object.values(layer.anchors)
  const centers: readonly Vec3[] = id === 'sky' ? islands : [[0, 0, 0]]
  const radius = radii[id]
  const cells = gridRadius[id]
  const bridgeWidth = 3.4
  // Keep the road flush across the banks. Very long cuboids lose precision in Rapier.
  const west = islands[0][0] - radius + 1.5
  const east = islands[islands.length - 1][0] + radius - 1.5
  if (id === 'sky') {
    const sections = Math.ceil((east - west) / 120)
    const length = (east - west) / sections
    for (let k = 0; k < sections; k++)
      solid?.(west + (k + 0.5) * length, -0.5, 0, length, 1, bridgeWidth)
  }
  const bridges =
    id === 'sky'
      ? islands
          .slice(1)
          .map(
            (end, i) =>
              new T.Line3(new T.Vector3(...islands[i]), new T.Vector3(...end)),
          )
      : []
  let seed = 42
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (const [cx, cy, cz] of centers) {
    const halls = cave
      ? []
      : id === 'sky'
        ? [
            [cx + (cx > 0 ? 9 : cx === islands[0][0] ? -11 : -5), cz - 6, 1],
            [cx + 17, cz - 5, 3],
          ]
        : []
    if (id === 'surface') for (const site of garden) terrace(site)
    // Groups just outside the circular trail, with gaps at the main crossings.
    if (!cave) {
      const count = id === 'sky' ? 9 : 15
      for (let k = 0; k < count; k++) {
        const angle = ((k + 0.35) * 2 * Math.PI) / count
        const distance = radius * (0.69 + 0.14 * random())
        halls.push([
          cx + Math.round(Math.cos(angle) * distance),
          cz + Math.round(Math.sin(angle) * distance),
          1 + (k % 3),
        ])
      }
    }
    for (const [hx, hz, floors] of halls)
      if (id === 'sky' ? !inCourt(hx, hz, 7) : !villageReserve(hx, hz))
        pavilion(hx, hz, floors)
    if (id === 'sky') {
      tree(cx + (cx > 0 ? 12 : cx < 0 ? 9 : 5), cz - 3, 1.4, 'plum')
      tree(cx - (cx === dock ? 13 : 5), cz + 6, 1.1, 'ginkgo')
      lamp(cx - (cx !== 0 ? 6 : 3.6), cz - 2.6)
    } else {
      for (let k = -Math.floor(radius) + 7; k < radius - 5; k += 9) {
        if (clear(k, -2.4) || (id === 'surface' && reserved(k, -2.4))) continue
        if (anchors.every(([a]) => Math.abs(a - k) > 3)) {
          lamp(k, -2.4)
          if (cave) lamp(k, 2.4)
        }
      }
    }
    for (let i = -cells; i <= cells; i++) {
      let first: number | undefined
      function closeStrip(end: number) {
        if (first === undefined) return
        const x = cx + i * cellSize
        const low = cz + (first - 0.5) * cellSize
        const high = cz + (end + 0.5) * cellSize
        function floor(lo: number, hi: number) {
          if (id === 'surface' && x >= -92 && x <= 92) {
            while (lo < -45 && hi - lo > 18) {
              const next = Math.min(lo + 18, -45)
              solid?.(x, cy - 0.5, (lo + next) / 2, cellSize, 1, next - lo)
              lo = next
            }
          }
          if (hi > lo) solid?.(x, cy - 0.5, (lo + hi) / 2, cellSize, 1, hi - lo)
        }
        if (
          id === 'sky' &&
          Math.abs(x - court.x) < 54 &&
          low < -90 &&
          high > 0
        ) {
          floor(low, -90)
          for (let start = -90; start < -15; start += 15)
            floor(start, start + 15)
          floor(-15, -bridgeWidth / 2)
          floor(bridgeWidth / 2, high)
        } else if (
          site &&
          Math.abs(x - site.x) < site.halfWidth + 9 &&
          low < -56 &&
          high > 10
        ) {
          floor(low, -56)
          for (let start = -56; start < -14; start += 14)
            floor(start, start + 14)
          if (id === 'sky') {
            floor(-14, -bridgeWidth / 2)
            floor(bridgeWidth / 2, high)
          } else {
            floor(-14, 9)
            floor(9, 27)
            floor(27, 45)
            floor(45, high)
          }
        } else if (id === 'sky' && x > west && x < east) {
          floor(low, Math.min(high, -bridgeWidth / 2))
          floor(Math.max(low, bridgeWidth / 2), high)
        } else if (
          id === 'surface' &&
          (reserved(x, 0) || Math.abs(x) <= 76) &&
          low < -45 &&
          high > 45
        ) {
          // Keep the portal road and garden approaches on short, continuous floor strips.
          floor(low, -45)
          for (let start = -45; start < 45; start += 18)
            floor(start, start + 18)
          floor(45, high)
        } else floor(low, high)
        first = undefined
      }
      for (let j = -cells; j <= cells; j++) {
        const r = Math.hypot(i, j) / cells
        if (r > 1 + random() * 0.09) {
          closeStrip(j - 1)
          continue
        }
        if (first === undefined) first = j
        const x = cx + i * cellSize,
          z = cz + j * cellSize
        const path =
          (id !== 'sky' && j === 0) || Math.abs(r - 0.57) * cells < 0.65
        const h = (id==='sky'?(solid?52:19):1) + Math.floor((1 - r) * 5 + random() * 2)
        // The nine centre cells are replaced by the masonry rim below.
        // Still consume both terrain draws to preserve the rest of the island.
        if (
          solid &&
          id === 'sky' &&
          cx === dock &&
          Math.abs(i) <= 1 &&
          Math.abs(j) <= 1
        ) {
          random()
          random()
          continue
        }
        box(
          x,
          cy - h / 2 - 0.45,
          z,
          cellSize,
          h,
          cellSize,
          random() < 0.5 ? 0x607570 : 0x425657,
        )
        box(
          x,
          cy - 0.24,
          z,
          cellSize,
          0.5,
          cellSize,
          path
            ? (id === 'sky' && inCourt(x, z)) ||
              (id === 'surface' && z < -45 && villageReserve(x, z))
              ? 0x93b47b
              : cave
                ? 0x868e89
                : 0xc2b79c
            : cave
              ? random() < 0.5
                ? 0x3f5a62
                : 0x3b535a
              : random() < 0.5
                ? 0x93b47b
                : 0xa4bd82,
        )
        const wild =
          !path &&
          !clear(x, z) &&
          !(id === 'surface' && reserved(x, z)) &&
          !halls.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 5) &&
          Math.abs(z) > 2
        // Scatter independently so the seeded tree and collision layout never changes.
        const noise = Math.sin(x * 61.19 + z * 73.1) * 43758.5453
        const f = noise - Math.floor(noise)
        if (wild && solid && !cave) {
          for (let k = 0; k < 5; k++) {
            const scale = 0.55 + 1.15 * ((f * 31 + k * 0.39) % 1)
            place(
              k === 0 && f > 0.69 ? 'flowers' : 'grass',
              x + Math.sin(f * 46 + k * 2.4) * 1.34,
              0,
              z + Math.cos(f * 21 + k * 2.4) * 1.34,
              scale,
              scale,
              scale,
              k + f * 6,
            )
          }
        }
        if (!crop(x,z)&&(r > 0.95 || (wild && f < 0.09))) {
          const size = r > 0.95 ? 2 + f * 2 : 0.4 + f * 6
          place(
            'rock',
            x,
            r > 0.95 ? -size * 0.63 : -0.1,
            z,
            size,
            size,
            size,
            f * 6,
          )
        }
        if (
          path ||
          halls.some(
            ([hx, hz, n]) => Math.hypot(x - hx, z - hz) < (n === 1 ? 4.8 : 7),
          ) ||
          r < 0.08 ||
          i === 0 ||
          bridges.some((line) => {
            const point = new T.Vector3(x, cy, z)
            return (
              line
                .closestPointToPoint(point, true, new T.Vector3())
                .distanceTo(point) < 2
            )
          }) ||
          Math.abs(j) < 2 ||
          anchors.some(([a, , b]) => Math.hypot(a - x, b - z) < 2.4)
        )
          continue
        if (random() < (id === 'sky' ? 0.1 : 0.16)) {
          const s = 0.7 + random()
          // Reserve a clear approach and sight line without changing later random draws.
          if (
            chapterSites.some(
              (site) =>
                Math.abs(x - site.x) < 3.4 &&
                z - site.z >= -1.5 &&
                z - site.z < 7,
            )
          )
            continue
          if (cave) {
            if (z < 0 && z > -51 && Math.abs(x) < 34) continue
            solid?.(x, cy + s, z, 0.7, 2 * s, 0.7, 0.7)
            if (place('rock',x,cy,z,1.37,2*s,1.39,f*6)) { if(f<.2)place('crystal',x,cy+.15,z,.41,.44*s,.41,f*6);continue }
            box(x, cy + s, z, 0.7, 2 * s, 0.7, 0x877364, 0.7)
            box(x + 0.6, cy + s / 2, z, 0.45, s, 0.45, 0xad795d, 0.7)
          } else {
            const species = random()
            if (clear(x, z) || (id === 'surface' && reserved(x, z))) continue
            tree(
              x,
              z,
              s,
              species < 0.55 ? 'pine' : species < 0.8 ? 'plum' : 'ginkgo',
            )
          }
        } else if (
          random() < 0.05 &&
          !clear(x, z) &&
          !(id === 'surface' && reserved(x, z))
        )
          box(x, cy + 0.1, z, 0.21, 0.2, 0.21, cave ? 0xe19b4c : 0xffdfa1)
      }
      closeStrip(cells)
    }
  }
  if (cave && solid) {
    for (let k = 2; k <= 44; k += 2) {
      for (const side of [-1, 1]) {
        box(side * 2, 0.045, -k, 0.38, 0.085, 1.22, k % 6 ? 0x526279 : 0xdfb05e)
        if (k >= 28) {
          const h = 4.6 + Math.cos(k) * 0.5
          box(side * 4, h / 2, -k, 2, h, 2.15, 0x344456)
          solid(side * 4, h / 2, -k, 2, h, 2.15)
        }
      }
    }
    // The ceiling is beyond jump height and above the highest orbit.
    for (let i = -9; i <= 9; i++)
      for (let j = -9; j <= 9; j++) {
        const size = 31 + 5 * Math.sin(i * 65 + j * 17)
        place(
          'rock',
          i * 16,
          14 + size * 0.7,
          j * 16,
          size,
          -size,
          size,
          i + j * 0.7,
        )
        place(
          'rock',
          i * 16,
          17,
          j * 16,
          4,
          -(6 + 3 * Math.sin(i + j)),
          4,
          i * 3 + j,
        )
      }
  }
  for (const { start: a, end: b } of bridges) {
    const mid = a.clone().lerp(b, 0.5)
    const length = a.distanceTo(b)
    const yaw = Math.atan2(b.x - a.x, b.z - a.z)
    // Overlap the banks by two metres, without doubling the floor across the islands.
    const span = length - 2 * (radius - 2)
    const railHeight = 1.6 // higher than the 1.27 m jump
    const bays = Math.ceil(span / 3)
    for (const side of [-1, 1]) {
      const dx = side * (bridgeWidth / 2 - 0.12) * Math.cos(yaw)
      const dz = -side * (bridgeWidth / 2 - 0.12) * Math.sin(yaw)
      const x = mid.x + dx,
        z = mid.z + dz
      // One continuous wall per side, with no seams between rail sections.
      solid?.(x, mid.y + railHeight / 2, z, 0.22, railHeight, span + 0.22, yaw)
      for (const h of [0.43, 1.02, 1.42]) {
        box(x, mid.y + h, z, 0.14, 0.13, span, 0x999582, yaw)
      }
      for (let i = 0; i <= bays; i++) {
        const t = (i / bays - 0.5) * span
        const px = x + t * Math.sin(yaw),
          pz = z + t * Math.cos(yaw)
        if (!place('post', px, mid.y, pz, 0.33, 1.66, 0.33))
          box(px, mid.y + 0.77, pz, 0.22, 1.54, 0.22, 0xa83425, yaw)
        box(px, mid.y + 1.54, pz, 0.29, 0.16, 0.29, 0xf6bc58, yaw)
        if (i === 0 || i === bays) lantern(px, mid.y + 2, pz)
      }
      for (let k = 5; k < length - 4; k += 12) {
        if (Math.abs(k - length / 2) < span / 2 + 3) continue
        const p = a.clone().lerp(b, k / length)
        if (!place('post', p.x + dx, p.y, p.z + dz, 0.36, 1.88, 0.36))
          box(p.x + dx, p.y + 0.9, p.z + dz, 0.22, 1.8, 0.22, 0xa83425, yaw)
        lantern(p.x + dx, p.y + 2.25, p.z + dz)
      }
    }
    const n = Math.ceil(length / 0.55)
    for (let k = 0; k <= n; k++) {
      const p = a.clone().lerp(b, k / n)
      if (solid && Math.abs(p.x - dock) < 3.05) continue
      box(
        p.x,
        p.y + (solid ? -0.08 : 0.08),
        p.z,
        bridgeWidth,
        0.2,
        0.48,
        k % 2 ? 0xa7a498 : 0xbcb69f,
        yaw,
      )
    }
  }
  for (const p of world.portals.filter((p) => p.from.layer === id)) {
    const [x, y, z] = layer.anchors[p.from.id]
    if(p.from.id==='drop'||p.from.id==='updraft'){
      canopy(x,z,box,kit,solid)
      box(x,-.38,z,9.6,.84,9.6,0x8e918d)
      box(x,4.3,z+3.64,4.12,1.15,.25,0x4d271b)
      for(const s of [-1,1]){
        const a=x+s*4.46
        box(a,1.27,z-3.38,1.42,2.54,1.6,0x6d746f)
        solid?.(a,1.27,z-3.38,1.42,2.54,1.6)
        box(a,4.02,z-3.38,.12,3.16,.12,0x653425)
        box(a,4.53,z-3.38,1.05,1.79,.14,0xa3341b)
        for(const b of [-1,1])box(a,4.53+b*.77,z-3.38,1.1,.1,.15,0xf1bc5d)
      }
      continue
    }
    box(x, y + (solid ? -0.17 : 0.2), z, 2.8, 0.4, 2.8, 0xffaf44)
    // Keep the landing pad clear even when approached along the side path.
    const gateZ = z - 2.6
    const gateX = id === 'sky' ? x + 1 : x
    for (const sign of [-1, 1]) {
      solid?.(gateX + sign, y + 1.9, gateZ, 0.45, 3.4, 0.55)
    }
    gate(gateX, y, gateZ)
  }
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    finishes(),
    blocks.length,
  )
  blocks.forEach((m, i) => {
    mesh.setMatrixAt(i, m)
    mesh.setColorAt(i, colors[i])
  })
  mesh.castShadow = mesh.receiveShadow = !!solid
  attach(mesh)
  if(solid)plaques(mesh,id)
  if (id === 'surface') {
    mountains(mesh, solid)
    hillside(mesh, solid)
    water(mesh)
    if (solid) flock(mesh)
    addVillage?.(mesh)
    // Warm up distant props while entering the valley, then restore normal culling.
    if (solid)
      mesh.traverse((obj) => {
        if (obj instanceof T.Mesh && obj.frustumCulled) {
          obj.frustumCulled = false
          obj.onAfterRender = () => {
            obj.frustumCulled = true
          }
        }
      })
  }
  mesh.computeBoundingBox()
  mesh.position.copy(mesh.boundingBox!.getCenter(new T.Vector3())).negate()
  return mesh
}
