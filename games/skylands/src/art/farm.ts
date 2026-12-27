import type { Box, landmarks } from '../core/landmarks.ts'
import type { Solid } from '../world/region.ts'

const walnut = 0x523327, bamboo = 0xbe8849, stone = 0x83867d
const sides = [-1, 1]

/** Smallholding beside the northbound road. Beds and birds are passable. */
export function farmstead(box: Box, kit: ReturnType<typeof landmarks>, solid?: Solid) {
  const x = -40.1, z = -15.6
  box(x, 0.18, z, 6.3, 0.36, 4.8, stone)
  box(x, 1.59, z, 6, 2.6, 4.5, 0xe3c58d)
  solid?.(x, 1.48, z, 6.2, 2.96, 4.7)
  const front = z + 2.27
  box(x, 1.37, front, 1.5, 2.14, 0.12, walnut)
  for (let i = 0; i < 6; i++)
    box(x + (i - 2.5) * 0.23, 1.38, front + 0.08, 0.21, 2.03, 0.07, 0x935c35)
  box(x, 0.12, front + 0.38, 2.1, 0.24, 0.78, stone)
  box(x, 2.72, front, 6.35, 0.26, 0.27, walnut)
  for (const s of sides) {
    box(x + 3 * s, 1.52, front, 0.18, 2.8, 0.21, walnut)
    box(x + 0.87 * s, 1.52, front, 0.17, 2.8, 0.24, walnut)
    box(x + 1.92 * s, 1.77, front, 1.21, 1.18, 0.16, 0xffcf76)
    for (let j = -2; j <= 2; j++)
      box(x + 1.92 * s + j * 0.28, 1.77, front + 0.1, 0.065, 1.2, 0.09, walnut)
    for (const y of [1.2, 1.78, 2.33])
      box(x + 1.92 * s, y, front + 0.12, 1.29, 0.09, 0.12, walnut)
    kit.lantern(x + 2.82 * s, 2.19, front + 0.53)
  }
  // Uneven straw eaves, weighted ridge and tied bundles.
  for (let i = 0; i < 9; i++) {
    const width = 7.6 - i * 0.18, depth = 6.3 - i * 0.69
    box(x, 2.91 + i * 0.21, z, width, 0.29, depth, i % 2 ? 0xc89041 : 0xe1af58)
    if (i === 0) for (let j = -18; j <= 18; j++)
      box(x + j * 0.2, 2.79, z + 3.09, 0.18, 0.22 + 0.13 * Math.sin(j * 7), 0.21, 0xb07b37)
  }
  box(x, 4.75, z, 6.57, 0.26, 0.53, walnut)
  for (let i = -3; i <= 3; i++)
    box(x + i, 4.76, z, 0.12, 0.31, 0.56, bamboo)

  // Stone well with a suspended bucket and winding handle.
  const wx = -37.94, wz = -6.31
  solid?.(wx, 0.49, wz, 1.8, 0.98, 1.8)
  box(wx, 0.49, wz, 1.46, 0.16, 1.46, 0x286470)
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const y = i * 0.24 + 0.12
      const tone = [stone, 0xada795, 0x777c71, 0xc8bd9e][i]
      box(wx + s * 0.78, y, wz, 0.32, 0.235, 1.88, tone)
      box(wx, y, wz + s * 0.78, 1.24, 0.235, 0.32, tone)
    }
    box(wx + s * 0.78, 1.56, wz, 0.16, 1.54, 0.18, walnut)
  }
  box(wx, 2.12, wz, 2.17, 0.14, 0.14, bamboo)
  box(wx - 1.1, 1.98, wz, 0.09, 0.39, 0.11, walnut)
  box(wx - 1.23, 1.82, wz, 0.32, 0.08, 0.08, bamboo)
  box(wx, 1.81, wz, 0.04, 0.64, 0.04, bamboo)
  box(wx, 1.36, wz, 0.39, 0.39, 0.39, 0x9c612b)
  for (const y of [1.22, 1.5]) box(wx, y, wz, 0.41, 0.05, 0.41, walnut)

  box(-30, 0.043, -6.2, 3.48, 0.085, 4.43, 0x755234)
  for (const s of sides) {
    box(-30 + s * 1.74, 0.11, -6.2, 0.11, 0.21, 4.48, bamboo)
    box(-30, 0.11, -6.2 + s * 2.21, 3.56, 0.21, 0.11, bamboo)
  }
  for (let i = 0; i < 4; i++) {
    const a = -31.26 + 0.84 * i
    box(a, 0.11, -6.2, 0.71, 0.14, 4.2, 0x96623b)
    for (let j = 0; j < 6; j++) {
      const b = -4.45 - j * 0.7
      box(a, 0.25, b, 0.3, 0.2, 0.28, 0xe2e7a3)
    }
  }

  function bird(a: number, b: number, duck: boolean, s: number) {
    const body = duck ? 0xfff4ce : 0xc87534
    for (const side of sides) {
      box(a, 0.14, b + side * 0.087, 0.055, 0.23, 0.055, 0xe18520)
      box(a, 0.32, b + side * 0.16, 0.35, 0.19, 0.12, duck ? 0xe4dabb : 0x84412a)
    }
    box(a, 0.32, b, 0.53, 0.31, 0.34, body)
    box(a - s * 0.26, 0.46, b, 0.14, duck ? 0.12 : 0.28, 0.25, duck ? body : 0x21484d)
    box(a + s * 0.22, 0.54, b, 0.23, 0.32, 0.23, body)
    box(a + s * 0.24, 0.61, b, 0.05, 0.05, 0.25, 0x221915)
    box(a + s * 0.39, 0.54, b, duck ? 0.22 : 0.13, 0.066, 0.15, 0xf2a02e)
    if (!duck) box(a + s * 0.21, 0.75, b, 0.21, 0.13, 0.095, 0xd03321)
  }
  bird(-36.44, -5.43, false, 1)
  bird(-37.18, -7.92, false, -1)
  bird(-31.73, -10.41, true, -1)
  bird(-30.76, -11.07, true, 1)
}

export function cabbageLeaves(box: Box) {
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 6; j++) {
      const a = -31.26 + i * 0.84, b = -4.45 - j * 0.7
      const y = 0.39 + 0.04 * Math.sin(i * 11 + j * 7)
      box(a, y, b, 0.34, 0.34, 0.32, 0xb4da56, i + j)
      for (const s of sides) {
        box(a + s * 0.18, y - 0.05, b, 0.19, 0.24, 0.4, 0x54933a, s * 0.27)
        box(a, y - 0.03, b + s * 0.17, 0.32, 0.22, 0.16, 0x7dbc36, s * 0.38)
      }
    }
  }
}
