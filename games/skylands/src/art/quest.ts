import { model } from '../core/models.ts'
import * as T from 'three'

export type MarkerKind =
  | 'elder'
  | 'villager'
  | 'jade'
  | 'herb'
  | 'tablet'
  | 'ore'
  | 'altar'
  | 'seal'
  | 'chest'

// Shared for the chapter lifetime. Each object owns only its instance data.
const cube = new T.BoxGeometry()
const paint = new T.MeshStandardMaterial({ roughness: 0.85 })
const ink = 0x202638,
  white = 0xfff3df,
  gold = 0xffba34,
  red = 0xcc3421
const stone = 0x4a5a67,
  jade = 0x00b790,
  mint = 0x92ffe2

/** Local origin at ground level. Faces +Z towards the starting camera. */
export function createMarker(kind: MarkerKind): T.Group {
  const group = new T.Group()
  group.name = kind
  const parts: { matrix: T.Matrix4; color: T.Color }[] = []
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    tilt = 0,
  ) {
    const matrix = new T.Matrix4()
      .makeRotationZ(tilt)
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z)
    parts.push({ matrix, color: new T.Color(color) })
  }
  const sides = [-1, 1]
  let top = 1
  switch (kind) {
    case 'elder':
    case 'villager': {
      const elder = kind === 'elder'
      const coat = elder ? 0x26508d : 0x9b532d
      const trim = elder ? 0x6bcbee : 0xf2bd68
      const hair = elder ? white : ink
      for (const side of sides) {
        box(side * 0.16, 0.15, 0, 0.24, 0.3, 0.36, ink)
        box(side * 0.39, 0.79, 0, 0.24, 0.46, 0.43, trim)
        box(side * 0.39, 0.55, 0, 0.17, 0.16, 0.24, 0xe9af85)
      }
      box(0, 0.45, 0, 0.74, 0.44, 0.49, coat)
      box(0, 0.87, 0, 0.61, 0.43, 0.45, coat)
      box(0, 0.69, 0, 0.68, 0.12, 0.52, ink)
      box(0, 0.69, 0.27, 0.15, 0.12, 0.04, gold)
      box(0, 1.32, 0, 0.62, 0.52, 0.56, 0xf3b782)
      box(0, 1.53, -0.03, 0.73, 0.18, 0.68, hair)
      for (const side of sides) {
        box(0.15 * side, 1.31, 0.29, 0.065, 0.08, 0.035, ink)
        box(0.31 * side, 1.36, -0.06, 0.1, 0.42, 0.48, hair)
      }
      if (elder) {
        box(0, 1.11, 0.32, 0.44, 0.17, 0.13, white)
        box(0, 0.92, 0.36, 0.22, 0.35, 0.12, white)
        box(0, 1.7, -0.12, 0.32, 0.2, 0.28, white)
        box(0, 1.63, -0.12, 0.38, 0.07, 0.32, gold)
        box(0.55, 0.69, 0.12, 0.085, 1.38, 0.085, 0x603524)
        box(0.55, 1.41, 0.12, 0.14, 0.2, 0.14, jade)
      } else {
        for (let i = 0; i < 4; i++) {
          const size = 1.14 - i * 0.26
          box(
            0,
            1.54 + 0.085 * i,
            0,
            size,
            0.09,
            size,
            i % 2 ? 0xeabc62 : 0xce8735,
          )
        }
        box(0, 1.03, 0.25, 0.7, 0.13, 0.18, red)
      }
      top = 1.85
      break
    }
    case 'jade':
      box(0, 0.065, 0, 0.72, 0.13, 0.72, stone)
      box(0, 0.16, 0, 0.51, 0.08, 0.51, gold)
      box(0, 0.71, 0, 0.55, 0.55, 0.27, jade, Math.PI / 4)
      box(0, 0.71, 0, 0.3, 0.3, 0.3, mint, Math.PI / 4)
      top = 1.1
      break
    case 'herb':
      box(0, 0.06, 0, 0.66, 0.12, 0.51, 0x644032)
      box(0, 0.42, 0, 0.09, 0.76, 0.09, 0x145434)
      for (const side of sides) {
        box(0.24 * side, 0.32, 0, 0.56, 0.18, 0.27, 0x167745, 0.5 * side)
        box(0.17 * side, 0.54, 0.04, 0.47, 0.15, 0.23, 0xa4ee44, 0.8 * side)
      }
      box(0, 0.79, 0, 0.43, 0.19, 0.43, 0xf44089)
      box(0, 0.91, 0, 0.22, 0.14, 0.22, 0xffb0ce)
      break
    case 'tablet':
      box(0, 0.14, 0, 1.24, 0.28, 0.75, stone)
      box(0, 0.83, 0, 0.88, 1.25, 0.42, ink)
      box(0, 1.49, 0, 1.04, 0.16, 0.61, stone)
      box(0, 1.62, 0, 0.66, 0.13, 0.48, stone)
      for (const side of sides)
        box(0.32 * side, 0.88, 0.22, 0.04, 1, 0.04, gold)
      for (const y of [0.56, 0.86, 1.16])
        box(0, y, 0.23, 0.15, 0.15, 0.04, mint, Math.PI / 4)
      top = 1.7
      break
    case 'ore':
      box(0, 0.12, 0, 0.95, 0.24, 0.72, stone)
      box(0, 0.65, 0, 0.32, 1, 0.33, 0xb43ff2)
      box(0, 1.16, 0, 0.22, 0.22, 0.22, 0xffbfff, Math.PI / 4)
      for (const side of sides)
        box(side * 0.31, 0.46, 0.1, 0.25, 0.66, 0.32, 0x9054ff, -side * 0.37)
      top = 1.32
      break
    case 'altar':
    case 'seal': {
      const seal = kind === 'seal'
      const color = seal ? red : jade
      box(0, 0.09, 0, 1.58, 0.18, 1.58, stone)
      box(0, 0.21, 0, 1.31, 0.1, 1.31, gold)
      box(0, 0.38, 0, 1.15, 0.25, 1.15, ink)
      for (const x of sides)
        for (const z of sides) {
          box(0.61 * x, 0.51, 0.61 * z, 0.18, 0.62, 0.18, color)
          box(0.61 * x, 0.84, 0.61 * z, 0.22, 0.13, 0.22, gold)
        }
      box(0, 1, 0, 0.61, 0.61, 0.47, color, seal ? 0 : Math.PI / 4)
      box(0, 1, 0, 0.29, 0.29, 0.49, gold, Math.PI / 4)
      if (seal) box(0, 1.4, 0, 0.33, 0.21, 0.34, gold)
      top = seal ? 1.52 : 1.43
      break
    }
    case 'chest':
      box(0, 0.37, 0, 1.17, 0.74, 0.79, 0x8c2918)
      box(0, 0.77, 0, 1.08, 0.18, 0.71, red)
      box(0, 0.53, 0, 1.2, 0.09, 0.83, ink)
      for (const side of sides) box(0.4 * side, 0.44, 0, 0.12, 0.88, 0.84, gold)
      box(0, 0.51, 0.45, 0.22, 0.23, 0.1, gold)
      box(0, 0.52, 0.51, 0.06, 0.1, 0.02, ink)
      top = 0.9
      break
  }
  const replacement = model(kind)
  if (replacement) {
    parts.length = 0
    if (kind === 'elder' || kind === 'villager')
      replacement.rotation.y = Math.PI
    group.add(replacement)
  }
  box(0, top + 0.38, 0, 0.2, 0.2, 0.2, gold)
  box(0, top + 0.78, 0, 0.19, 0.45, 0.19, gold)
  const mesh = new T.InstancedMesh(cube, paint, parts.length)
  parts.forEach(({ matrix, color }, index) => {
    mesh.setMatrixAt(index, matrix)
    mesh.setColorAt(index, color)
  })
  group.add(mesh)
  return group
}
