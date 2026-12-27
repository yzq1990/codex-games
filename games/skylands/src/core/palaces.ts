import type { Place } from './models.ts'
import { court } from '../../data/layers/court.ts'
import type { Solid } from '../world/region.ts'
import type { Box } from './landmarks.ts'

export const palaces = {
  sky: {
    name: court.main.name,
    x: court.x,
    z: court.main.z,
    halfWidth: (court.main.width - 7) / 2,
  },
  surface: { name: '溪水县衙', x: -54, z: -35, halfWidth: 16 },
}
type Palace = (typeof palaces)[keyof typeof palaces]

export function forecourt(site: Palace, x: number, z: number) {
  return (
    (Math.abs(x - site.x) < site.halfWidth + 8 && Math.abs(z - site.z) < 20) ||
    (Math.abs(x - site.x) < 6 && z > site.z && z <= 0)
  )
}

export function palace(
  site: Palace,
  box: Box,
  solid: Solid | undefined,
  roof: (x: number, y: number, z: number, w: number, d: number) => void,
  place?: Place,
) {
  const { x, z, halfWidth: w } = site
  const sky = site === palaces.sky
  const gold = 0xffc45a,
    dark = 0x203940
  const wood = sky ? 0x8f2d24 : 0xa73927,
    trim = sky ? 0xe99e34 : 0xee6933
  const stone = sky ? 0xe0d4b3 : 0xe0c49a
  const signs = [-1, 1]
  function block(
    a: number,
    y: number,
    b: number,
    sx: number,
    h: number,
    sz: number,
    c: number,
  ) {
    box(x + a, y, z + b, sx, h, sz, c)
  }
  // The original terrain is the walkable floor. Inlays stay flush with it.
  block(0, 0, 0, 2 * w + 4, 0.1, 24, stone)
  for (let j = 0; j < 11; j++) block(0, 0, 13 + j * 2, 7, 0.09, 1.94, stone)
  block(0, 0.055, 0, 5, 0.02, 24, wood)
  block(0, 0.055, 0, 2 * w + 4, 0.018, 5, wood)
  for (const s of signs) {
    block(s * 2.35, 0.075, 0, 0.12, 0.02, 24, gold)
    block(0, 0.075, s * 2.35, 2 * w + 4, 0.02, 0.12, gold)
    for (const a of [4, w]) {
      for (const t of signs) {
        const px = s * a,
          pz = t * 10
        if (!place?.('pillar', x + px, 0, z + pz, 1.85, 13, 1.85))
          block(px, 6.5, pz, 1.15, 13, 1.15, wood)
        solid?.(x + px, 6.5, z + pz, 1.3, 13, 1.3)
        block(px, 0.55, pz, 1.62, 1.1, 1.62, dark)
        for (const h of [1.2, 10.9, 12.1])
          block(px, h, pz, 1.46, 0.25, 1.46, gold)
        block(px, 12.6, pz, 2.4, 0.6, 2.4, wood)
      }
    }
    for (const t of signs) {
      // L-shaped screens leave eight-metre openings on both axes.
      const mid = (s * (w + 4)) / 2
      block(mid, 6, t * 10, w - 4, 12, 0.52, stone)
      solid?.(x + mid, 6, z + t * 10, w - 4, 12, 0.52)
      block(s * w, 6, t * 7, 0.52, 12, 6, stone)
      solid?.(x + s * w, 6, z + t * 7, 0.52, 12, 6)
      const window = sky ? 'cloudWindow' : 'window'
      for (const face of [-1, 1]) {
        for (let k = 5; k < w; k += 2)
          place?.(
            window,
            x + s * k,
            2.96,
            z + t * 10 + face * 0.36,
            2,
            6.08,
            0.25,
          )
        for (let k = 5; k < 10; k += 2)
          place?.(
            window,
            x + s * w + face * 0.36,
            2.96,
            z + t * k,
            2,
            6.08,
            0.25,
            Math.PI / 2,
          )
      }
      for (const h of [1, 3, 9, 11]) {
        block(mid, h, t * 10, w - 4, 0.36, 0.9, wood)
        block(s * w, h, t * 7, 0.9, 0.36, 6, wood)
      }
      // Inner colonnade and suspended lanterns.
      if (!place?.('pillar', x + s * 6, 0, z + t * 5, 1.66, 13, 1.66))
        block(s * 6, 6.5, t * 5, 1, 13, 1, wood)
      solid?.(x + s * 6, 6.5, z + t * 5, 1, 13, 1)
      for (const h of [0.6, 1, 10, 11.8])
        block(s * 6, h, t * 5, 1.25, 0.22, 1.25, gold)
      for (const b of [6, 12]) {
        block(s * 4, 10, t * b, 0.09, 6, 0.09, gold)
        if (place?.('lantern', x + s * 4, 7, z + t * b, 1.3, 2.5, 1.3)) continue
        block(s * 4, 7, t * b, 1.12, 1.8, 1.12, trim)
        for (const h of [6, 8]) block(s * 4, h, t * b, 1.26, 0.22, 1.26, gold)
        block(s * 4, 5.45, t * b, 0.16, 1, 0.16, wood)
      }
    }
    block(0, 12.85, s * 10, 2 * w + 2, 0.8, 1.3, wood)
    block(0, 12.8, s * 10.8, 6, 0.94, 0.32, dark)
    for (const a of [-1.6, 0, 1.6])
      box(x + a, 12.8, z + s * 11, 0.64, 0.64, 0.25, gold, Math.PI / 4)
  }
  // Eight rays and two interlocked squares mark the crossing.
  for (let i = 0; i < 8; i++)
    box(x, 0.096, z, 0.18, 0.018, 6, gold, (i * Math.PI) / 8)
  for (const a of [0, Math.PI / 4])
    box(x, 0.11 + a * 0.01, z, 2.8, 0.012, 2.8, trim, a)
  box(x, 0.14, z, 1.55, 0.03, 1.55, gold, Math.PI / 4)
  roof(x, 13.5, z, 2 * w + 7, 26)
  function crown(a: number, y: number, size: number, h: number) {
    block(a, y + h / 2, 0, size, h, size, wood)
    for (const s of signs) {
      for (let i = -2; i <= 2; i++) {
        place?.(
          'window',
          x + a + (i * size) / 6,
          y + h * 0.175,
          z + s * (size / 2 + 0.12),
          size / 10,
          h * 0.65,
          0.13,
        )
        place?.(
          'window',
          x + a + s * (size / 2 + 0.12),
          y + h * 0.175,
          z + (i * size) / 6,
          size / 10,
          h * 0.65,
          0.13,
          Math.PI / 2,
        )
        block(
          a + (i * size) / 6,
          y + h / 2,
          (s * size) / 2,
          size / 10,
          h * 0.65,
          0.2,
          stone,
        )
        block(
          a + (s * size) / 2,
          y + h / 2,
          (i * size) / 6,
          0.2,
          h * 0.65,
          size / 10,
          stone,
        )
      }
    }
    roof(x + a, y + h, z, size + 5, size + 4)
  }
  if (sky) {
    crown(0, 17, 16, 5)
    crown(0, 25, 10, 5)
    if (!place?.('finial', x, 33.5, z, 3.2, 6, 3.2))
      for (let i = 0; i < 7; i++)
        block(
          0,
          34 + i * 0.75,
          0,
          3 - i * 0.4,
          0.76,
          3 - i * 0.4,
          i % 2 ? dark : gold,
        )
  } else {
    crown(0, 18, 12, 5)
    for (const s of signs) {
      crown(s * 13, 15, 6, 4)
      block(s * 13, 22.4, 0, 0.85, 2, 0.85, gold)
    }
  }
}
