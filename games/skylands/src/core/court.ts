import { court } from '../../data/layers/court.ts'
import type { Box, landmarks } from './landmarks.ts'
import type { Place } from './models.ts'
import type { Solid } from '../world/region.ts'

export function buildCourt(
  box: Box,
  place: Place,
  kit: ReturnType<typeof landmarks>,
  solid?: Solid,
) {
  const { x: cx, z: cz, width, depth, wings } = court
  const stone = 0xd7d1b9,
    ink = 0x203c46,
    gold = 0xe5b55c,
    red = 0x963828
  const sides = [-1, 1]
  const local: Box = (x, y, z, w, h, d, color, yaw) =>
    box(cx + x, y, z, w, h, d, color, yaw)

  // Continuous stone walks meet below each hall's floor.
  for (const x of [-34, 0, 34]) {
    const end = x === 0 ? -46 : cz + depth / 2
    local(
      x,
      0,
      (cz - depth / 2 + end) / 2,
      x === 0 ? 7 : 4.6,
      0.064,
      end - cz + depth / 2,
      stone,
    )
  }
  // Paired hall seals for combat and summons.
  for (const entry of wings.slice(0, 2))
    for (let i = 0; i < 24; i++) {
      const angle = (i * Math.PI) / 12
      for (const r of [1.55, 2.1])
        local(
          entry.x + Math.sin(angle) * r,
          0.075,
          entry.z + Math.cos(angle) * r,
          0.39,
          0.035,
          0.105,
          i % 3 === 0 ? 0xffcb59 : entry.x > 0 ? 0xb3422b : 0x12816c,
          angle,
        )
    }
  const rows = [...new Set(wings.map((h) => h.z))]
  for (const z of rows) {
    local(0, 0, z, width, 0.072, 4.6, stone)
    for (const s of sides) local(0, 0.034, z + s * 2.25, width, 0.01, 0.12, ink)
  }
  // Leave the gates open on the axes of all three lanes and four cross streets.
  function wall(x: number, z: number, length: number, across: boolean) {
    const span = (d: number) =>
      across ? ([length, d] as const) : ([d, length] as const)
    const [w, d] = span(0.6)
    local(x, 1, z, w, 2, d, 0xede0c5)
    solid?.(cx + x, 1.12, z, w, 2.24, d)
    for (const [y, thick, color] of [
      [0.2, 0.86, ink],
      [1.93, 0.75, red],
      [2.1, 1, ink],
      [2.26, 0.55, 0x37616a],
    ]) {
      const [a, b] = span(thick)
      local(x, y, z, a, 0.2, b, color)
    }
    for (const dir of sides) {
      const u = x + (across ? dir * (length / 2 - 0.38) : 0),
        v = z + (across ? 0 : dir * (length / 2 - 0.38))
      local(u, 1.16, v, 0.72, 2.32, 0.72, red)
      place('lantern', cx + u, 2.89, v, 0.65, 1.12, 0.65)
    }
  }
  for (const s of sides) {
    for (const [lo, hi] of [
      [-50, -38],
      [-30, -6],
      [6, 30],
      [38, 50],
    ])
      wall((lo + hi) / 2, cz + s * (depth / 2 - 0.5), hi - lo, true)
    for (const [lo, hi] of [
      [-84, -77],
      [-69, -58],
      [-50, -39],
      [-31, -20],
      [-12, -6],
    ])
      wall(s * (width / 2 - 0.5), (lo + hi) / 2, hi - lo, false)
    for (const z of [-9, -25, -45, -62, -79]) {
      const a = z === -25 || z === -45 ? 20 : 15
      kit.tree(
        cx + s * a,
        z,
        1.2,
        z === -45 ? 'pine' : z === -25 ? 'ginkgo' : 'plum',
      )
      kit.lamp(cx + s * 4.7, z)
      for (let j = 0; j < 14; j++) {
        const angle = j * 2.4
        place(
          j % 4 ? 'grass' : 'flowers',
          cx + s * a + Math.cos(angle) * 1.3,
          0,
          z + Math.sin(angle) * 1.3,
          1,
          1,
          1,
          angle,
        )
      }
    }
    for (const z of [-25, -45, -62]) kit.tree(cx + s * 45, z, 1.45, 'pine')
  }
  // Gold compass inlay in the northern court.
  for (let k = 0; k < 12; k++)
    local(0, 0.04, -54, 0.13, 0.012, 8, gold, (k * Math.PI) / 12)
  local(0, 0.05, -54, 2, 0.02, 2, ink, Math.PI / 4)
  local(0, 0.07, -54, 1.5, 0.02, 1.5, gold, Math.PI / 4)

  for (const { x, z, width: w, depth: d, tier } of wings) {
    const a = w / 2 - 1.65,
      b = d / 2 - 1.65,
      h = tier === 2 ? 9.2 : 7.5
    const timber = x === 0 ? ink : x < 0 ? 0x37665b : red
    local(x, 0, z, w - 1, 0.1, d - 1, 0xeee2c8)
    local(x, 0.055, z, 3.1, 0.02, d - 1, timber)
    local(x, 0.055, z, w - 1, 0.018, 3.1, timber)
    for (const s of sides) {
      local(x + 1.4 * s, 0.071, z, 0.084, 0.015, d - 1, gold)
      local(x, 0.071, z + 1.4 * s, w - 1, 0.015, 0.084, gold)
      for (const t of sides) {
        const px = x + s * a,
          pz = z + t * b
        for (const dx of [s * 2.6, s * a]) {
          place('pillar', cx + x + dx, 0, pz, 0.98, h, 0.98)
          solid?.(cx + x + dx, h / 2, pz, 0.68, h, 0.68)
        }
        const span = a - 2.6,
          mid = x + (s * (a + 2.6)) / 2
        local(mid, h / 2, pz, span, h, 0.34, stone)
        solid?.(cx + mid, h / 2, pz, span, h, 0.34)
        local(px, h / 2, z + (t * (b + 2.5)) / 2, 0.34, h, b - 2.5, stone)
        solid?.(cx + px, h / 2, z + (t * (b + 2.5)) / 2, 0.34, h, b - 2.5)
        for (const side of sides) {
          for (let j = 0; j < 2; j++)
            place(
              x < 0 ? 'cloudWindow' : 'window',
              cx + mid + ((j - 0.5) * span) / 2,
              1.4,
              pz + side * 0.23,
              span / 2,
              h - 2.4,
              0.18,
            )
          place(
            'window',
            cx + px + side * 0.23,
            1.4,
            z + (t * (b + 2.5)) / 2,
            b - 2.5,
            h - 2.4,
            0.18,
            Math.PI / 2,
          )
        }
        for (const y of [0.42, 1.32, h - 0.8]) {
          local(mid, y, pz, span, 0.26, 0.56, timber)
          local(px, y, z + (t * (b + 2.5)) / 2, 0.56, 0.26, b - 2.5, timber)
        }
        kit.lantern(cx + x + 3 * s, h - 1.36, pz + t * 0.75)
      }
      local(x, h - 0.22, z + s * b, w - 1, 0.55, 0.87, timber)
      local(x, h - 0.2, z + s * (b + 0.49), 3, 0.86, 0.16, ink)
      for (const q of [-0.8, 0, 0.8])
        local(
          x + q,
          h - 0.2,
          z + s * (b + 0.6),
          0.36,
          0.36,
          0.15,
          gold,
          Math.PI / 4,
        )
    }
    kit.roof(cx + x, h, z, w, d)
    solid?.(cx + x, h + 0.36, z, w - 0.6, 0.8, d - 0.6)
    if (tier === 2) {
      local(x, h + 3.3, z, w * 0.52, 4.2, d * 0.46, timber)
      for (const t of sides)
        for (let j = -2; j <= 2; j++) {
          local(x + j * 1.65, h + 4.1, z + t * d * 0.23, 1.18, 2, 0.21, stone)
          place(
            'window',
            cx + x + j * 1.65,
            h + 3.1,
            z + t * (d * 0.23 + 0.12),
            1.18,
            2,
            0.12,
          )
        }
      kit.roof(cx + x, h + 5.4, z, w * 0.72, d * 0.72)
    }
  }
}
