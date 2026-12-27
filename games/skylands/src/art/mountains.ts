import * as T from 'three'
import type { Solid } from '../world/region.ts'
import { model } from '../core/models.ts'

// A summit is a stack of offset, weathered strata. X and Z radii are metres.
type Summit = [x: number, z: number, height: number, rx: number, rz: number]
const ridge: Summit[] = [
  [-92, -121, 24, 15, 16],
  [-78, -141, 45, 18, 17],
  [-68, -122, 36, 14, 15],
  [-61, -139, 52, 9, 14],
  [-58, -116, 20, 6, 11],
  [-8, -134, 33, 8, 18],
  [8, -147, 48, 16, 15],
  [6, -117, 21, 17, 12],
  [26, -130, 35, 17, 20],
  [42, -148, 41, 17, 12],
  [50, -111, 19, 16, 13],
  [65, -132, 52, 16, 19],
  [83, -119, 40, 16, 17],
  [96, -104, 26, 12, 15],
  [112, -97, 32, 14, 12],
  [-107, -101, 39, 11, 16],
  [-114, -86, 29, 9, 13],
  [-97, -93, 31, 6, 12],
]
const { sin, cos, PI } = Math

export function mountains(root: T.InstancedMesh, solid?: Solid) {
  const pos: number[] = [],
    colors: number[] = [],
    trees: T.Matrix4[] = []
  let seed = 3871
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const rock = new T.Color(0x45585a),
    pale = new T.Color(0xabbaab)
  const moss = new T.Color(0x486548),
    crown = new T.Color(0x839451)
  const ab = new T.Vector3(),
    ac = new T.Vector3(),
    tint = new T.Color()
  function face(
    a: T.Vector3,
    b: T.Vector3,
    c: T.Vector3,
    shade: number,
    plant = false,
  ) {
    const normal = ab.subVectors(b, a).cross(ac.subVectors(c, a))
    const area = normal.length() * 0.5
    if (area < 0.0001) return
    const up = normal.y / (2 * area)
    const green = up > 0.46 + random() * 0.22
    if (green) tint.copy(moss).lerp(crown, random() * 0.72)
    else tint.copy(rock).lerp(pale, Math.min(1, shade * 0.52 + random() * 0.32))
    tint.multiplyScalar(0.69 + 0.34 * shade + 0.16 * random())
    for (const p of [a, b, c]) {
      const level = Math.min(1, Math.max(0, p.y / 6))
      const fade = 0.68 + 0.32 * level
      const lichens =
        0.5 +
        0.25 * sin(p.x * 3.3 + p.z * 2.3) +
        0.25 * cos(p.z * 1.44 - p.x * 0.38)
      const patina = green
        ? 0
        : Math.min(
            0.84,
            (0.4 + 0.41 * lichens) * (1 - level) + Math.max(0, up) * lichens,
          )
      pos.push(p.x, p.y, p.z)
      colors.push(
        (tint.r * (1 - patina) + moss.r * patina) * fade,
        (tint.g * (1 - patina) + moss.g * patina) * fade,
        (tint.b * (1 - patina) + moss.b * patina) * fade,
      )
    }
    if (plant && green && area > 1.8 && random() < 0.4) {
      const scale = 0.54 + random() * 0.62
      trees.push(
        new T.Matrix4()
          .makeRotationY(random() * PI * 2)
          .scale(new T.Vector3(scale, scale, scale))
          .setPosition(
            (a.x + b.x + c.x) / 3,
            (a.y + b.y + c.y) / 3 - 0.27,
            (a.z + b.z + c.z) / 3,
          ),
      )
    }
  }
  function summit([x, z, h, rx, rz]: Summit, falls = false) {
    const n = 16
    const spin = random() * PI,
      lean = (random() - 0.5) * 0.36
    const spurs = Array.from({ length: n }, () => 0.78 + random() * 0.22)
    const heights = Array.from({ length: n }, () => random() - 0.5)
    const profile = [
      [0, 1],
      [0.14, 0.91],
      [0.35, 0.69],
      [0.4, 0.65],
      [0.47, 0.53],
      [0.71, 0.5],
      [0.76, 0.39],
      [0.93, 0.34],
      [1, 0.19],
    ]
    let prev: T.Vector3[] = []
    for (const [t, base] of profile) {
      const ring: T.Vector3[] = []
      for (let i = 0; i < n; i++) {
        const angle = falls
          ? PI * (0.75 + (i - 4) * 0.125)
          : spin + (i * PI * 2) / n
        const r = base * spurs[i] * (0.92 + 0.08 * random())
        const v = falls && i < 5
        const px = x + rx * (r * cos(angle) + t * lean)
        const pz = z + rz * (r * sin(angle) + t * 0.08)
        // The spillway has a flat sill; the surrounding rocks recede behind it.
        ring.push(
          new T.Vector3(
            v ? x + 5 - i * 2.5 : px,
            t === 0
              ? -0.55
              : h *
                (v
                  ? t
                  : t +
                    (heights[i] * 0.09 + (random() - 0.5) * 0.035) *
                      Math.min(1, (1 - t) * 8)),
            v ? -76.05 : falls ? Math.min(-76.4, pz) : pz,
          ),
        )
      }
      if (prev.length) {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          face(prev[i], ring[i], prev[j], t, !falls)
          face(prev[j], ring[i], ring[j], t, !falls)
        }
      } else {
        // Fit strips to the actual low contour, keeping the cliff passable at its foot.
        const strips = rx > 8 ? 3 : 1
        const width = (2 * rx) / strips
        for (let k = 0; k < strips; k++) {
          const p = k * width + x - rx,
            q = p + width
          const zs: number[] = []
          for (let i = 0; i < n; i++) {
            const a = ring[i],
              b = ring[(i + 1) % n]
            if (a.x >= p && a.x <= q) zs.push(a.z)
            for (const edge of [p, q]) {
              const f = (edge - a.x) / (b.x - a.x)
              if (f >= 0 && f <= 1) zs.push(a.z + f * (b.z - a.z))
            }
          }
          if (zs.length < 2) continue
          const lo = Math.min(...zs),
            hi = Math.max(...zs)
          if (hi > lo + 0.1)
            solid?.(
              (p + q) / 2,
              h * 0.31,
              (lo + hi) / 2,
              q - p,
              h * 0.62,
              hi - lo,
            )
        }
      }
      prev = ring
    }
    const peak = new T.Vector3(x + lean * rx, h + 0.5, z + rz * 0.08)
    for (let i = 0; i < n; i++) face(prev[i], peak, prev[(i + 1) % n], 1, true)
  }

  function group([x, z, h, w, d]: Summit) {
    summit([x, z, h, w, d])
    for (let i = 0; i < 4; i++) {
      const a = i * PI * 0.5 + random() * 0.85
      summit([
        x + cos(a) * w * 0.64,
        z + sin(a) * d * 0.64,
        h * (0.33 + random() * 0.51),
        w * (0.28 + random() * 0.14),
        d * (0.29 + random() * 0.13),
      ])
    }
  }
  for (const peak of ridge) group(peak)
  for (const side of [-1, 1])
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = side * (side < 0 ? 130 : 126) + side * (i % 2) * 10
        group([
          x,
          sign * (20 + i * 18),
          18 + random() * 29,
          11 + random() * 4,
          12,
        ])
      }
    }
  summit([-100, -83, 21, 9, 7], true)
  for (const side of [-1, 1]) {
    summit([-100 + side * 7, -78, 17, 2.7, 3.6])
    summit([-100 + side * 6, -76, 8, 2.1, 2.6])
  }

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
  })
  const stone = new T.InstancedMesh(geometry, material, 1)
  stone.name = '青崖'
  stone.castShadow = stone.receiveShadow = !!solid
  root.add(stone)
  const pine = model('pineFar')
  let grove: T.InstancedMesh | undefined
  if (pine) {
    grove = new T.InstancedMesh(pine.geometry, pine.material, trees.length)
    grove.name = '崖松'
    trees.forEach((m, i) => grove!.setMatrixAt(i, m))
    grove.receiveShadow = grove.castShadow = !!solid
    root.add(grove)
    pine.dispose()
  }
  root.addEventListener('dispose', () => {
    stone.dispose()
    geometry.dispose()
    material.dispose()
    if (grove) {
      grove.geometry.dispose()
      ;(grove.material as T.Material).dispose()
      grove.dispose()
    }
  })
}
