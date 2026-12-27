import * as T from 'three'
import { valley, river } from '../../data/layers/valley.ts'
import type { Box, landmarks } from './landmarks.ts'
import type { Place } from './models.ts'
import type { Solid } from '../world/region.ts'

const stone = 0xb9b6a5,
  ivory = 0xeee2c7,
  iron = 0x536462,
  gold = 0xe8ae4e,
  wood = 0x9b3624
const sides = [-1, 1]
const { axis: x, stairs, summit } = valley
const top = stairs.count * stairs.rise
const length = stairs.count * stairs.tread

export function approach(
  box: Box,
  place: Place,
  kit: ReturnType<typeof landmarks>,
  solid?: Solid,
) {
  // A ramp's top face, not its centre line, joins the flat landings.
  function ramp(
    z: number,
    y: number,
    run: number,
    rise: number,
    width: number,
  ) {
    const pitch = Math.atan(rise / run)
    solid?.(
      x,
      y + rise / 2 - 0.1 * Math.cos(pitch),
      z - run / 2 - 0.1 * Math.sin(pitch),
      width,
      0.2,
      Math.hypot(run, rise),
      0,
      pitch,
    )
  }
  for (const z of valley.streets) {
    box(-38, 0, z, 100, 0.068, 4.4, 0xcfc2a5)
    for (const s of sides) box(-38, 0.02, z + s * 2.21, 100, 0.044, 0.18, iron)
  }
  box(x, 0, -28.8, 4, 0.08, 54.4, 0xc8bca1)
  box(x, 0, -80.5, 4, 0.08, 9, 0xc8bca1)
  for (const s of sides) {
    for (const z of [-9, -23, -40, -54, -78]) kit.lamp(x + s * 2.8, z)
    for (const z of [-8, -31, -44])
      kit.tree(x + s * 5.5, z, 1.1, z === -31 ? 'pine' : 'plum')
  }
  // Stone bridge with a clear span and a shallow, symmetric approach.
  ramp(-56, 0, 5, 1.2, 5)
  ramp(-71, 1.2, 5, -1.2, 5)
  solid?.(x, 1, -66, 5, 0.4, 10)
  for (let i = 0; i < 40; i++) {
    const z = -56 - (i + 0.5) / 2,
      d = Math.abs(z + 66),
      h = Math.min(1.2, (10 - d) * 0.24)
    box(x, h - 0.08, z, 5.25, 0.21, 0.5, i % 2 ? stone : ivory)
    const arch = d < 4 ? 0.77 * Math.sqrt(1 - (d / 4) ** 2) : 0
    box(x, (h + arch) / 2 - 0.04, z, 5, h - arch + 0.08, 0.5, iron)
    for (const s of sides) {
      box(x + s * 2.46, h + 0.09, z, 0.32, 0.2, 0.5, stone)
      for (const y of [0.42, 0.92])
        box(x + s * 2.46, h + y, z, 0.2, 0.16, 0.51, ivory)
      if (i % 3 === 0) box(x + s * 2.46, h + 0.5, z, 0.22, 1, 0.22, stone)
      if (i % 4 === 0) solid?.(x + s * 2.46, h + 0.47, z - 0.75, 0.32, 1.36, 2)
    }
  }
  for (const s of sides)
    for (let i = 0; i <= 10; i++) {
      const h = Math.min(1.2, Math.min(i, 10 - i) * 0.48)
      box(x + s * 2.46, h + 0.6, -56 - i * 2, 0.39, 1.25, 0.39, ivory)
      box(x + s * 2.46, h + 1.24, -56 - i * 2, 0.48, 0.14, 0.48, iron)
      if (i % 5 === 0) kit.lantern(x + s * 2.46, h + 1.86, -56 - i * 2)
    }
  // Rock-lined path from the north gate to the summit.
  const pitch = Math.atan(stairs.rise / stairs.tread)
  ramp(stairs.start, 0, length, top, 5.8)
  for (let i = 0; i < stairs.count; i++) {
    const z = stairs.start - (i + 0.5) * stairs.tread,
      h = (i + 0.5) * stairs.rise
    box(x, h - 0.08, z, 6, 0.16, stairs.tread, i % 4 === 0 ? stone : ivory)
    for (const s of sides) {
      const a = x + s * 2.95
      box(a, h + 0.08, z, 0.32, 0.26, stairs.tread, iron)
      if (i % 10 === 0) {
        box(a, h + 0.67, z, 0.27, 1.1, 0.27, wood)
        box(a, h + 1.25, z, 0.39, 0.12, 0.39, gold)
        if (i % 40 === 0) kit.lantern(a, h + 1.84, z)
      }
      if (i % 20 === 0) {
        const p = x + s * (4.4 + Math.max(0, (i - 90) * 0.045))
        place(
          i % 60 ? 'pine' : 'ginkgo',
          p,
          Math.max(-0.05, h - 1.5),
          z,
          1.55,
          1.65,
          1.55,
          i,
        )
      }
    }
  }
  for (const s of sides) {
    solid?.(
      x + s * 2.95,
      top / 2 + 0.5,
      stairs.start - length / 2,
      0.32,
      1.3,
      Math.hypot(length, top),
      0,
      pitch,
    )
    for (let i = 0; i < 100; i++) {
      const f = (i + 0.5) / 100
      box(
        x + s * 2.95,
        top * f + 1,
        stairs.start - length * f,
        0.19,
        0.32,
        0.53,
        wood,
      )
    }
  }
  // High temple with a walk-through central nave and two lantern galleries.
  const z = summit.z
  box(x, top - 0.38, z, summit.width, 0.76, summit.depth, stone)
  solid?.(x, top - 0.5, z, summit.width, 1, summit.depth)
  for (const s of sides) {
    for (const dx of [-8, -3, 3, 8]) {
      kit.pillar(x + dx, top, z + s * 5, 7)
      solid?.(x + dx, top + 3.5, z + s * 5, 0.55, 7, 0.55)
      kit.lantern(x + dx, top + 5.75, z + s * 5.62)
    }
    box(x, top + 6.8, z + s * 5, 19, 0.6, 0.6, wood)
    box(x + s * 8, top + 3.4, z, 0.42, 6.8, 10, wood)
    solid?.(x + s * 8, top + 3.4, z, 0.42, 6.8, 10)
    for (let j = -2; j <= 2; j++)
      place(
        'window',
        x + s * 8.22,
        top + 1,
        z + j * 1.8,
        1.66,
        4.5,
        0.23,
        Math.PI / 2,
      )
    for (let j = -4; j <= 4; j++)
      place('cloudWindow', x + j * 1.38, top + 10, z + s * 3.61, 1.3, 2.8, 0.22)
  }
  for (const s of sides) {
    for (const [u, v, w, d] of [
      [s * 12.3, 0, 0.3, 16],
      [s * 7.7, 7.85, 9.3, 0.3],
      [s * 6, -7.85, 12.4, 0.3],
    ]) {
      box(x + u, top + 0.5, z + v, w, 1, d, stone)
      box(x + u, top + 1, z + v, w + 0.15, 0.14, d + 0.15, iron)
      solid?.(x + u, top + 0.5, z + v, w, 1, d)
    }
  }
  kit.roof(x, top + 7, z, 22, 14)
  solid?.(x, top + 7.44, z, 21, 0.88, 13)
  box(x, top + 11, z, 13, 4, 7, wood)
  kit.roof(x, top + 13, z, 17, 11)
  place('finial', x, top + 16, z, 1.55, 3, 1.55)
  for (let k = 0; k < 8; k++)
    box(x, top + 0.01, z, 0.13, 0.02, 6, gold, (k * Math.PI) / 8)

  // Bamboo clumps on the lake shore and at the ends of the market.
  for (const [a, b] of [
    [-87, -52],
    [-24, -60],
    [13, -57],
    [28, -81],
    [64, -47],
    [-91, -81],
    [19, -89],
  ]) {
    for (let i = 0; i < 13; i++) {
      const h = 3 + Math.sin(i * 7 + a) * 1.2 + i * 0.14
      const u = a + Math.cos(i * 11) * i * 0.23,
        v = b + Math.sin(i * 11) * i * 0.18
      box(u, h / 2, v, 0.09, h, 0.09, 0x729445)
      for (let j = 1; j <= 5; j++) {
        box(u, (j * h) / 5, v, 0.123, 0.05, 0.123, 0x486538)
        if (j > 2)
          box(
            u + 0.29 * Math.cos(j * 19 + i),
            (j * h) / 5,
            v + 0.29 * Math.sin(j * 19 + i),
            0.86,
            0.085,
            0.23,
            0x638649,
            -j * 19 - i,
          )
      }
    }
  }
  // Reeds and pebbles follow both banks, independent of the terrain RNG.
  for (let i = -107; i < 112; i++) {
    if (Math.abs(i - x) < 4 || Math.abs(i + 54) < 4) continue
    const { z, half } = river(i)
    for (const s of sides) {
      const scale = 0.45 + 0.38 * Math.sin(i * 28 + s)
      place('rock', i, -0.08, z + s * half, scale * 1.7, scale, scale, i)
      if (i % 6 !== 0)
        place('grass', i, 0.02, z + s * (half + 0.32), 1.15, 2.6, 1, i)
    }
  }
}

// Irregular cliff shoulders support the stair and terrace without hundreds of tall boxes.
export function hillside(root: T.InstancedMesh, solid?: Solid) {
  const positions: number[] = [],
    colors: number[] = []
  const point = (u: number, v: number) => {
    const h = Math.min(top, (v * stairs.rise) / stairs.tread)
    const side = Math.abs(u)
    const w = 3 + Math.max(0, Math.min(9.5, (v - 20) * 0.3))
    const falloff = T.MathUtils.smoothstep(side, w, w + 5)
    const jitter = side > 3 ? Math.sin(u * 18 + v * 31) * 0.72 : 0
    return [
      x + u + jitter,
      Math.max(-0.1, (h - 0.15) * (1 - falloff) + jitter * falloff),
      stairs.start - v,
    ]
  }
  function tri(a: number[], b: number[], c: number[]) {
    const tone = new T.Color(
      a[1] > 1 && Math.abs(a[1] - b[1]) < 1 ? 0x607947 : 0x626c62,
    )
    tone.multiplyScalar(0.84 + 0.2 * Math.sin(a[0] * 7 + a[2]))
    positions.push(...a, ...b, ...c)
    for (let j = 0; j < 3; j++) colors.push(...tone.toArray())
  }
  for (let v = 0; v < 68; v += 2) {
    for (let u = -18; u < 18; u += 1.5) {
      const a = point(u, v),
        b = point(u + 1.5, v),
        c = point(u, v + 2),
        d = point(u + 1.5, v + 2)
      tri(a, b, c)
      tri(b, d, c)
    }
    if (v > 2) {
      const h = Math.min(top, ((v + 1) * stairs.rise) / stairs.tread)
      const w = 3 + Math.max(0, Math.min(9.5, (v - 20) * 0.3))
      solid?.(x, h / 2 - 0.85, stairs.start - v - 1, w * 2, h, 2)
    }
  }
  for (let u = -18; u < 18; u += 1.5) {
    const a = point(u, 68),
      b = point(u + 1.5, 68)
    const c = [a[0], 0, a[2]],
      d = [b[0], 0, b[2]]
    tri(a, b, c)
    tri(b, d, c)
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geom.computeVertexNormals()
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  const mesh = new T.InstancedMesh(geom, mat, 1)
  mesh.name = 'cliff'
  mesh.receiveShadow = mesh.castShadow = true
  root.add(mesh)
  root.addEventListener('dispose', () => {
    mesh.dispose()
    geom.dispose()
    mat.dispose()
  })
}

// A pair of hinged wings per animal, updated in a single instance buffer.
export function flock(root: T.InstancedMesh) {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 0, -0.24, 0.55, 0, 0.18, 0, 0, 0.15, 0.55, 0, 0.18, 0.91, 0, 0.48,
        0.36, 0, 0.14,
      ],
      3,
    ),
  )
  const wings = new T.InstancedMesh(
    geometry,
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    44,
  )
  wings.name = 'wings'
  wings.frustumCulled = false
  const bird = new T.Object3D()
  const color = new T.Color()
  for (let i = 0; i < 44; i++)
    wings.setColorAt(
      i,
      color.setHex(i < 16 ? 0x344553 : i % 4 < 2 ? 0xffb62f : 0xffece0),
    )
  wings.userData.animate = (time: number) => {
    for (let i = 0; i < 22; i++) {
      const large = i < 8,
        t = time * (large ? 0.16 : 0.88) + i * 0.63
      const r = large ? 24 + i : 1.65
      bird.position.set(
        (large ? -36 : i % 2 ? -30 : -38) + r * Math.cos(t),
        large ? 16 + i * 0.9 + Math.sin(t * 3) : 1.15 + 0.42 * Math.cos(4 * t),
        (large ? -66 : -9 - (i - 8) * 4.2) + r * 0.56 * Math.sin(t),
      )
      for (const side of sides) {
        bird.rotation.set(
          0,
          -t,
          side *
            (0.23 +
              Math.sin(time * (large ? 5 : 23) + i) * (large ? 0.45 : 1.1)),
          'YXZ',
        )
        bird.scale.setScalar(large ? 1 : 0.13)
        bird.scale.x *= side
        bird.updateMatrix()
        wings.setMatrixAt(i * 2 + (side + 1) / 2, bird.matrix)
      }
    }
    wings.instanceMatrix.needsUpdate = true
  }
  wings.userData.animate(0)
  root.add(wings)
  root.addEventListener('dispose', () => {
    wings.dispose()
    geometry.dispose()
    wings.material.dispose()
  })
}
