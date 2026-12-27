import type { Place } from './models.ts'
import { depth, rise, tread, type Site } from '../../data/layers/garden.ts'
import type { Solid } from '../world/region.ts'

export type Box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  yaw?: number,
) => void
const red = 0xaa3726,
  gold = 0xe8b455,
  ink = 0x213d42,
  jade = 0x316265,
  stone = 0xb0afa0
const signs = [-1, 1]

// All details go into the terrain's shared instance buffer.
export function landmarks(box: Box, solid?: Solid, place?: Place) {
  function lantern(x: number, y: number, z: number) {
    if (place?.('lantern', x, y, z, 0.56, 0.95, 0.56)) return
    box(x, y, z, 0.43, 0.55, 0.43, 0xef4522)
    box(x, y, z, 0.51, 0.32, 0.51, 0xff6533)
    for (const s of signs) box(x, y + s * 0.3, z, 0.32, 0.09, 0.32, gold)
    box(x, y - 0.46, z, 0.08, 0.24, 0.08, red)
  }
  function roof(x: number, y: number, z: number, w: number, d: number) {
    if (place?.(w / d > 1.44 ? 'roofLong' : 'roof', x, y, z, w, d * 0.29, d))
      return
    box(x, y - 0.16, z, w - 0.55, 0.23, d - 0.48, red)
    box(x, y, z, w, 0.12, d, gold)
    const n = Math.ceil(d / 0.55)
    for (let i = 0; i < n; i++) {
      const t = i / n
      box(
        x,
        y + 0.15 + i * 0.16,
        z,
        w - t * (d - 0.4),
        0.2,
        d * (1 - t),
        i % 2 ? jade : ink,
      )
    }
    const ridge = w - d + 0.85
    box(x, y + n * 0.16 + 0.13, z, ridge, 0.2, 0.21, ink)
    for (const a of signs) {
      box(x + (a * ridge) / 2, y + n * 0.16 + 0.25, z, 0.14, 0.33, 0.2, gold)
      for (const b of signs) {
        for (let k = 0; k < 3; k++)
          box(
            x + a * (w / 2 - 0.52 + k * 0.24),
            y + 0.2 + k * 0.13,
            z + b * (d / 2 - 0.25 + k * 0.12),
            0.56 - k * 0.11,
            0.23,
            0.49 - k * 0.1,
            ink,
          )
        box(
          x + a * (w / 2 + 0.08),
          y + 0.62,
          z + (b * d) / 2,
          0.12,
          0.18,
          0.12,
          gold,
        )
      }
    }
  }
  function pillar(x: number, y: number, z: number, h: number) {
    if (place?.('pillar', x, y, z, 0.68, h, 0.68)) return
    box(x, y + h / 2, z, 0.39, h, 0.39, red)
    box(x, y + 0.25, z, 0.58, 0.5, 0.58, stone)
    for (const level of [0.53, h - 0.4])
      box(x, y + level, z, 0.46, 0.11, 0.46, gold)
    box(x, y + h - 0.18, z, 0.69, 0.26, 0.68, jade)
  }
  function gate(x: number, y: number, z: number) {
    for (const a of signs) {
      pillar(x + a, y, z, 3.45)
      lantern(x + a * 1.71, y + 2.63, z)
    }
    box(x, y + 2.96, z, 4.25, 0.22, 0.36, red)
    box(x, y + 3.17, z, 1.4, 0.56, 0.5, gold)
    box(x, y + 3.17, z, 1.29, 0.46, 0.53, ink)
    for (const dx of [-0.32, 0, 0.32])
      box(x + dx, y + 3.17, z, 0.14, 0.14, 0.55, gold)
    roof(x, y + 3.67, z, 5, 2.25)
  }
  function pavilion(x: number, z: number, floors: number) {
    const width = floors > 1 ? 6 : 3.6
    box(x, 0.16, z, width + 0.9, 0.32, width + 0.9, stone)
    box(x, 0.39, z, width + 0.52, 0.17, width + 0.52, 0xdcd5bc)
    solid?.(x, 0.22, z, width + 0.55, 0.44, width + 0.55)
    for (let i = 0; i < floors; i++) {
      const y = i * 4 + 0.46,
        w = width - i * 0.72
      for (const a of signs)
        for (const b of signs) {
          pillar(x + (a * w) / 2, y, z + (b * w) / 2, 3)
          solid?.(x + (a * w) / 2, y + 1.5, z + (b * w) / 2, 0.42, 3, 0.42)
          lantern(x + a * (w / 2 + 0.5), y + 2.25, z + b * (w / 2 + 0.5))
        }
      if (floors > 1) {
        box(x, y + 1.39, z, w - 0.3, 2.8, w - 0.3, 0xffe0ab)
        solid?.(x, y + 1.4, z, w - 0.3, 2.8, w - 0.3)
        for (const a of signs)
          for (let k = -2; k <= 2; k++) {
            if (
              place?.(
                'window',
                x + (k * w) / 6,
                y + 0.27,
                z + (a * (w - 0.18)) / 2,
                w / 6,
                2.36,
                0.12,
              )
            ) {
              place(
                'window',
                x + (a * (w - 0.18)) / 2,
                y + 0.27,
                z + (k * w) / 6,
                w / 6,
                2.36,
                0.12,
                Math.PI / 2,
              )
              continue
            }
            box(
              x + (k * w) / 6,
              y + 1.38,
              z + (a * (w - 0.3)) / 2,
              0.14,
              2.68,
              0.14,
              red,
            )
            box(
              x + (a * (w - 0.3)) / 2,
              y + 1.38,
              z + (k * w) / 6,
              0.14,
              2.68,
              0.14,
              red,
            )
          }
      }
      roof(x, y + 3.16, z, w + 2.5, w + 2)
    }
  }
  function lamp(x: number, z: number) {
    if (place?.('lamp', x, 0, z, 0.92, 2, 0.92)) {
      solid?.(x, 0.93, z, 0.43, 1.86, 0.43)
      return
    }
    box(x, 0.14, z, 0.73, 0.28, 0.73, stone)
    box(x, 0.59, z, 0.33, 0.68, 0.33, 0x637678)
    box(x, 0.96, z, 0.62, 0.13, 0.62, stone)
    box(x, 1.24, z, 0.47, 0.46, 0.47, 0xffc361)
    box(x, 1.55, z, 0.89, 0.17, 0.89, ink)
    box(x, 1.72, z, 0.56, 0.18, 0.56, jade)
    box(x, 1.93, z, 0.2, 0.25, 0.2, gold)
    solid?.(x, 0.93, z, 0.43, 1.86, 0.43)
  }
  function tree(
    x: number,
    z: number,
    s: number,
    kind: 'pine' | 'plum' | 'ginkgo',
  ) {
    const trunk = 1.5 + 0.6 * s
    solid?.(x, trunk / 2, z, 0.34, trunk, 0.34)
    const scale = 0.28 + 0.72 * s
    if (place?.(kind, x, 0, z, scale, scale, scale, x * 21.1 + z * 4.7)) return
    box(x, trunk / 2, z, 0.34, trunk, 0.34, 0x624032)
    if (kind === 'pine') {
      const greens = [0x184740, 0x235c50, 0x30745a, 0x498e67, 0x70a96b]
      greens.forEach((green, i) => {
        const width = (2.3 - 0.44 * i) * s
        box(x, 1.5 + (0.31 + 0.59 * i) * s, z, width, 0.63 * s, width, green)
      })
      return
    }
    if (kind === 'ginkgo') {
      // A forked trunk and broad, stepped fan of autumn foliage.
      for (const side of signs) {
        box(
          x + side * 0.32 * s,
          trunk - 0.15,
          z,
          0.75 * s,
          0.23,
          0.23,
          0x624032,
        )
        box(x + side * 0.61 * s, trunk, z, 0.22, 0.51, 0.22, 0x624032)
        box(
          x + side * 0.82 * s,
          trunk + 0.46 * s,
          z,
          1.34 * s,
          0.65 * s,
          1.56 * s,
          0xe49928,
        )
      }
      box(x, trunk + 0.82 * s, z, 2.48 * s, 0.66 * s, 2.07 * s, 0xf5bb32)
      box(x, trunk + 1.39 * s, z, 1.83 * s, 0.52 * s, 1.52 * s, 0xffde58)
      box(x, trunk + 1.76 * s, z, 1.08 * s, 0.27 * s, 0.91 * s, 0xffeb87)
      return
    }
    const colors = [0xb74552, 0xe8797b, 0xffaea0]
    for (let i = 0; i < 3; i++) {
      const side = i === 1 ? -1 : 1
      const y = 1.38 + i * 0.61 * s
      box(x + side * 0.26, y - 0.16, z, 0.86, 0.2, 0.22, 0x624032)
      box(x + side * 0.51, y + 0.08, z, 0.22, 0.58, 0.22, 0x624032)
      box(
        x + side * 0.48,
        y + 0.38,
        z,
        (1.9 - i * 0.3) * s,
        0.52 * s,
        1.38 * s,
        colors[i],
      )
      box(
        x + side * 0.25,
        y + 0.68,
        z + 0.16,
        1.09 * s,
        0.28 * s,
        0.82 * s,
        colors[i],
      )
    }
  }
  function terrace({ x, z, width, steps, kind }: Site) {
    const front = -Math.sign(z)
    const top = steps * rise
    const edge = z + (front * depth) / 2
    const run = steps * tread
    const length = Math.abs(edge) - run - 1.6
    const tiles = Math.ceil(length / 1.5)
    for (let i = 0; i < tiles; i++) {
      const p = -front * (1.6 + (length * (i + 0.5)) / tiles)
      box(
        x,
        0,
        p,
        3.8,
        0.06,
        length / tiles - 0.05,
        i % 2 ? 0xc8bea7 : 0xbdb59f,
      )
      for (const side of signs)
        box(x + side * 2, 0, p, 0.18, 0.09, length / tiles, 0x788884)
    }
    box(x, top / 2, z, width - 0.2, top, depth - 0.2, 0x788884)
    for (const y of [0.13, top - 0.32]) box(x, y, z, width, 0.22, depth, stone)
    box(x, top - 0.09, z, width, 0.18, depth, 0xe5d9bb)
    solid?.(x, top / 2, z, width, top, depth)
    for (let i = 0; i < steps; i++) {
      const h = top - (i + 0.5) * rise
      const p = edge + front * (i + 0.5) * tread
      box(x, h / 2, p, 4, h, tread, stone)
      box(x, h - 0.03, p, 4, 0.06, tread, 0xeee1c3)
      for (const side of signs)
        box(x + side * 2.18, h / 2, p, 0.36, h + 0.32, tread, 0x546966)
    }
    // Offset along the local normal so the top face meets both landings.
    const pitch = front * Math.atan(rise / tread)
    solid?.(
      x,
      top / 2 - 0.1 * Math.cos(pitch),
      edge + (front * run) / 2 - 0.1 * Math.sin(pitch),
      4.36,
      0.2,
      Math.hypot(run, top),
      0,
      pitch,
    )
    for (const side of signs) {
      lamp(x + side * 2.5, edge + front * (run + 0.6))
      const a = x + side * (width / 2 - 0.3)
      for (let j = -4; j <= 4; j += 2) {
        box(a, top + 0.5, z + j, 0.28, 1, 0.28, red)
        box(a, top + 1, z + j, 0.33, 0.12, 0.33, gold)
      }
      for (const h of [0.32, 0.78]) box(a, top + h, z, 0.17, 0.14, 8, red)
      solid?.(a, top + 0.5, z, 0.28, 1, 8.3)
    }
    if (kind === 'deck') {
      for (const side of signs) {
        const a = x + side * 4.5
        pillar(a, top, z - front * 3, 3)
        lantern(a, top + 3.42, z - front * 3)
        solid?.(a, top + 1.5, z - front * 3, 0.45, 3, 0.45)
      }
      for (let i = 0; i < 8; i++)
        box(x, top + 0.01, z, 0.18, 0.03, 5, 0xc59950, (i * Math.PI) / 8)
      return
    }
    const gallery = kind === 'gallery'
    const tower = kind === 'tower'
    const span = gallery ? 12 : tower ? 7 : 5
    const height = tower ? 5.8 : 5.3
    for (const dx of gallery ? [-6, -2, 2, 6] : [-span / 2, span / 2])
      for (const side of signs) {
        pillar(x + dx, top, z + side * 2.5, height)
        solid?.(x + dx, top + height / 2, z + side * 2.5, 0.45, height, 0.45)
        lantern(x + dx, top + height - 0.86, z + side * 3.15)
      }
    roof(x, top + height, z, span + 2.6, 7.5)
    solid?.(x, top + height + 0.35, z, span + 2.2, 1, 7.1)
    if (tower) {
      for (let i = 0; i < 2; i++) {
        const y = top + height + 1.1 + 4 * i
        const w = 5.6 - i
        box(x, y + 1.65, z, w, 3.3, w, 0xffdda2)
        for (const side of signs) {
          for (let j = -3; j <= 3; j++) {
            box(
              x + (j * w) / 6,
              y + 1.65,
              z + (side * w) / 2,
              0.16,
              3.3,
              0.17,
              red,
            )
            box(
              x + (side * w) / 2,
              y + 1.65,
              z + (j * w) / 6,
              0.17,
              3.3,
              0.16,
              red,
            )
          }
          box(x, y + 1, z + (side * w) / 2, w, 0.18, 0.2, red)
        }
        roof(x, y + 3.3, z, w + 2, w + 1.6)
      }
    }
  }
  return { pillar, roof, gate, terrace, pavilion, tree, lamp, lantern }
}
