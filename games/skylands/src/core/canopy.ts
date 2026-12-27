import type { Box, landmarks } from './landmarks.ts'
import type { Solid } from '../world/region.ts'
import { chainInset, axle } from './hoist.ts'
import { world } from '../../data/layers/index.ts'

// Built into the island, never parented to the moving deck.
export function canopy(
  x: number,
  z: number,
  box: Box,
  kit: ReturnType<typeof landmarks>,
  solid?: Solid,
) {
  const beam = 0x753925,
    jade = 0x215357,
    gold = 0xe5b255
  const y = axle - world.layers.sky.originY
  const signs = [-1, 1]
  for (const s of signs) {
    const edge = s * 3.43
    box(x + edge, y + 0.23, z, 0.44, 0.5, 7.6, beam)
    box(x, y + 0.23, z + edge, 7.6, 0.5, 0.44, beam)
    box(x + edge, y - 0.06, z, 0.46, 0.1, 7.6, gold)
    box(x, y - 0.06, z + edge, 7.6, 0.1, 0.46, gold)
    box(x + s * chainInset, y + 0.19, z, 0.38, 0.38, 7, jade)
    for (const t of signs) {
      const px = x + edge,
        pz = z + t * 3.43
      kit.pillar(px, 0, pz, y)
      solid?.(px, y / 2, pz, 0.55, y, 0.55)
      box(px, y - 0.32, pz, 0.86, 0.19, 0.86, jade)
      kit.lantern(px, y - 0.68, z + t * 3.96)
      const a = x + s * chainInset,
        b = z + t * chainInset
      box(a, y, b, 0.62, 0.24, 0.62, 0x38424a)
      box(a, y - 0.13, b, 0.43, 0.08, 0.43, gold)
    }
  }
  box(x, y + 0.48, z, 7.9, 0.16, 7.9, jade)
  kit.roof(x, y + 0.58, z, 9.3, 9)
  solid?.(x, y + 0.72, z, 8.45, 0.74, 8.45)
}
