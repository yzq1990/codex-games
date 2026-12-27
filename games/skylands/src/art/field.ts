import * as T from 'three'

const ink = 0x282036,
  ebony = 0x502c2a,
  wood = 0xa65632,
  brass = 0xde9443
const gold = 0xffcd65,
  ivory = 0xffeed0,
  peach = 0xffbb84,
  red = 0xca3422
const stone = 0x4b576c,
  slate = 0x303c51,
  jade = 0x239579,
  glow = 0x80fff3

/** Grounded on y=0 with the counter and faces towards +Z. One batch per finish. */
export function fieldModel(kind: string): T.Group {
  const group = new T.Group()
  group.name = 'field-' + kind
  const batches: { mat: T.Matrix4; color: T.Color }[][] = [[], []]
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    tilt = 0,
    lit = false,
  ) {
    const mat = new T.Matrix4()
      .makeRotationZ(tilt)
      .scale(new T.Vector3(w, h, d))
    mat.setPosition(x, y, z)
    batches[lit ? 1 : 0].push({ mat, color: new T.Color(color) })
  }
  const sides = [-1, 1]
  function lantern(x: number, y: number, z: number) {
    box(x, y, z, 0.29, 0.32, 0.3, red)
    box(x, y, z, 0.32, 0.23, 0.32, 0xff9e39, 0, true)
    for (const side of sides) {
      box(x, y + side * 0.17, z, 0.21, 0.05, 0.21, ebony)
      box(x + side * 0.13, y, z + 0.164, 0.024, 0.24, 0.018, red)
    }
    box(x, y - 0.27, z, 0.05, 0.16, 0.05, red)
    box(x, y - 0.23, z, 0.06, 0.05, 0.06, gold)
  }

  function person(coat: number, trim: number, hair = ink) {
    const small = kind === 'child'
    const long = kind === 'master' || kind === 'healer'
    const s = small ? 0.7 : 1
    const head = s * 1.12
    for (const i of sides) {
      box(i * 0.146 * s, 0.16 * s, 0, 0.215 * s, 0.32 * s, 0.28, slate)
      box(i * 0.146 * s, 0.07 * s, 0.04, 0.23 * s, 0.14 * s, 0.35, ink)
      box(i * 0.34 * s, 0.8 * s, 0, 0.19 * s, 0.44 * s, 0.39, coat)
      box(i * 0.34 * s, 0.61 * s, 0, 0.2 * s, 0.09 * s, 0.4, trim)
      box(i * 0.34 * s, 0.52 * s, 0.07, 0.145 * s, 0.12 * s, 0.23, peach)
      box(i * 0.147, head + 0.18, 0.267, 0.058, 0.092, 0.023, ink)
      box(i * 0.147, head + 0.27, 0.268, 0.11, 0.03, 0.024, hair, i * 0.17)
      box(i * 0.282, head + 0.232, 0.111, 0.077, 0.35, 0.32, hair)
      if (long) box(i * 0.3, head + 0.02, -0.16, 0.095, 0.65, 0.21, hair)
    }
    const hem = long ? 0.093 : 0.26 * s
    box(0, (0.67 * s + hem) / 2, 0, 0.625 * s, 0.67 * s - hem, 0.44, coat)
    box(0, hem + 0.035, 0, 0.63 * s, 0.065, 0.45, trim)
    box(0, 0.885 * s, 0, 0.54 * s, 0.47 * s, 0.41, coat)
    box(0.08 * s, 0.926 * s, 0.216, 0.09 * s, 0.457 * s, 0.034, trim, -0.63)
    box(-0.085 * s, 1.016 * s, 0.216, 0.09 * s, 0.26 * s, 0.035, trim, 0.69)
    box(0, 0.675 * s, 0, 0.59 * s, 0.131 * s, 0.47, ink)
    box(0, 0.675 * s, 0.249, 0.14, 0.1, 0.042, gold)
    box(0, head + 0.213, 0, 0.54, 0.443, 0.519, peach)
    box(0, head + 0.419, 0, 0.644, 0.166, 0.615, hair)
    box(0, head + 0.245, -0.194, 0.63, 0.43, 0.242, hair)
    box(-0.12, head + 0.314, 0.287, 0.12, 0.084, 0.054, hair)
    if (kind === 'child') {
      for (const i of sides) {
        box(i * 0.286, head + 0.47, 0, 0.21, 0.21, 0.24, hair)
        box(i * 0.286, head + 0.44, 0.127, 0.21, 0.08, 0.06, red)
      }
      box(0.48, 0.42, 0.18, 0.58, 0.05, 0.054, wood, 0.23)
      box(0.735, 0.55, 0.18, 0.03, 0.14, 0.03, ink)
      lantern(0.735, 0.72, 0.18)
    } else if (kind === 'miner') {
      box(0, head + 0.44, 0, 0.82, 0.09, 0.76, brass)
      box(0, head + 0.53, 0, 0.64, 0.14, 0.6, gold)
      box(0, head + 0.57, 0.315, 0.22, 0.22, 0.097, slate)
      box(0, head + 0.57, 0.379, 0.136, 0.136, 0.04, 0xffef9c, 0, true)
    } else if (kind === 'smith') {
      box(0, head + 0.399, 0, 0.663, 0.11, 0.639, red)
      box(0, head + 0.04, 0.266, 0.28, 0.145, 0.06, ebony)
      box(0, 0.64, 0.255, 0.38, 0.56, 0.029, 0x833821)
      for (const i of sides)
        box(i * 0.151, 0.87, 0.273, 0.04, 0.04, 0.03, brass)
    } else {
      box(0, head + 0.548, -0.051, 0.237, 0.215, 0.26, hair)
      box(0, head + 0.513, -0.051, 0.264, 0.076, 0.273, trim)
      box(0, head + 0.576, -0.051, 0.49, 0.037, 0.052, gold)
      if (kind === 'master') {
        box(0, head - 0.038, 0.255, 0.209, 0.355, 0.12, ivory)
        box(0, head - 0.232, 0.265, 0.12, 0.132, 0.1, ivory)
        for (const i of sides)
          box(
            i * 0.121,
            head + 0.066,
            0.31,
            0.19,
            0.07,
            0.053,
            ivory,
            -i * 0.28,
          )
      }
    }
  }
  function crystal(
    x: number,
    y: number,
    z: number,
    size: number,
    tilt: number,
  ) {
    const block = (up: number, w: number, h: number, c: number, lit = false) =>
      box(
        x - size * up * Math.sin(tilt),
        y + size * up * Math.cos(tilt),
        z,
        size * w,
        size * h,
        size * w,
        c,
        tilt,
        lit,
      )
    block(0.37, 0.295, 0.74, 0x278697)
    block(0.63, 0.27, 0.31, 0x55d6d3, true)
    block(0.85, 0.195, 0.14, glow, true)
    block(0.957, 0.098, 0.08, 0xd1ffed, true)
  }
  function pots(x: number, y: number, z: number, color: number) {
    box(x, y + 0.124, z, 0.215, 0.248, 0.215, color)
    box(x, y + 0.24, z, 0.166, 0.074, 0.166, gold)
    box(x, y + 0.295, z, 0.092, 0.105, 0.092, ebony)
    box(x, y + 0.14, z + 0.112, 0.095, 0.1, 0.018, ivory, 0.78)
  }
  switch (kind) {
    case 'trader':
      person(0x954123, gold)
      for (const side of sides) {
        box(side * 1.012, 1.08, -0.3, 0.092, 2.16, 0.1, ebony)
        box(side * 0.85, 0.35, 0.59, 0.124, 0.7, 0.39, wood)
        box(side * 1.012, 2.094, 0.19, 0.125, 0.124, 1.5, ebony)
      }
      box(0, 0.72, 0.59, 2.19, 0.104, 0.532, brass)
      box(0, 0.415, 0.7, 1.77, 0.54, 0.112, wood)
      for (let i = -4; i <= 4; i++) {
        const color = i % 2 ? 0xe56a31 : ivory
        box(i * 0.265, 2.225, 0.19, 0.265, 0.12, 1.66, color)
        box(i * 0.265, 2.11, 0.97, 0.265, 0.17, 0.1, color)
        box(i * 0.182, 0.416, 0.77, 0.146, 0.43, 0.04, ebony)
      }
      box(0, 0.494, 0.81, 0.548, 0.55, 0.052, 0x1f605e)
      box(0, 0.486, 0.85, 0.253, 0.253, 0.037, gold, Math.PI / 4)
      box(0, 0.486, 0.88, 0.126, 0.126, 0.037, 0x1f605e)
      pots(-0.77, 0.772, 0.551, jade)
      pots(-0.486, 0.772, 0.551, 0xc6362b)
      for (let i = 0; i < 3; i++)
        box(
          0.64,
          0.82 + 0.092 * i,
          0.62,
          0.48 - 0.056 * i,
          0.087,
          0.26,
          i === 1 ? gold : jade,
        )
      break
    case 'smith':
      person(slate, brass)
      box(0.478, 0.64, 0.183, 0.09, 0.794, 0.095, wood, -0.74)
      box(0.746, 0.955, 0.183, 0.285, 0.395, 0.25, slate, -0.74)
      box(-0.69, 0.234, 0.285, 0.59, 0.468, 0.562, wood)
      for (const y of [0.071, 0.418])
        box(-0.69, y, 0.285, 0.6, 0.07, 0.576, ink)
      box(-0.69, 0.56, 0.285, 0.34, 0.22, 0.335, slate)
      box(-0.69, 0.72, 0.285, 0.853, 0.172, 0.438, stone)
      box(-1.16, 0.759, 0.285, 0.115, 0.092, 0.22, stone)
      box(-0.724, 0.825, 0.302, 0.526, 0.059, 0.12, 0xff8a39, 0, true)
      break
    case 'healer':
      person(0x267072, 0xbcedb4)
      box(-0.16, 0.95, -0.353, 0.83, 0.741, 0.47, wood)
      for (let i = 0; i < 6; i++)
        box(-0.16, 0.648 + i * 0.13, -0.353, 0.862, 0.056, 0.505, 0xc59246)
      for (let i = 0; i < 7; i++) {
        const x = -0.34 - 0.05 * i
        box(
          x,
          1.336 + (i % 3) * 0.085,
          -0.344,
          0.112,
          0.451,
          0.14,
          i % 2 ? jade : 0x95b840,
          0.27 + i * 0.12,
        )
        if (i % 3 === 1)
          box(x - 0.133, 1.578, -0.34, 0.137, 0.119, 0.136, 0xffadcf)
      }
      pots(0.371, 0.43, 0.275, jade)
      break
    case 'master':
      person(0xeedbb9, 0x246774, ivory)
      box(0.428, 0.934, 0.075, 0.069, 1.868, 0.073, wood)
      box(0.429, 1.881, 0.075, 0.23, 0.228, 0.157, brass, Math.PI / 4)
      box(0.429, 1.881, 0.17, 0.135, 0.135, 0.04, glow, Math.PI / 4, true)
      break
    case 'child':
      person(red, ivory)
      break
    case 'miner':
      person(0x3f5785, gold)
      box(0.455, 0.697, 0.16, 0.083, 1.42, 0.085, wood, -0.32)
      box(0.672, 1.33, 0.16, 0.76, 0.139, 0.147, stone, -0.32)
      for (const side of sides)
        box(
          0.672 + side * 0.34,
          1.27 - side * 0.11,
          0.21,
          0.16,
          0.09,
          0.101,
          0xb9c8c5,
          -0.32 - side * 0.5,
        )
      break
    case 'vein':
      box(0, 0.18, 0, 1.6, 0.36, 0.81, slate)
      for (let i = -2; i <= 2; i++) {
        box(i * 0.414, 0.149, 0.147, 0.514, 0.292, 0.82, i % 2 ? stone : slate)
        crystal(
          i * 0.224,
          0.242,
          -0.13 + (i % 2) * 0.15,
          1.46 - 0.377 * Math.abs(i),
          -i * 0.37,
        )
      }
      for (let i = -2; i <= 2; i++)
        box(i * 0.284, 0.33, 0.497, 0.115, 0.09, 0.119, gold, 0.28 * i, true)
      break
    case 'shrine':
      box(0, 0.082, 0, 1.79, 0.164, 0.86, stone)
      box(0, 0.455, 0, 1.43, 0.584, 0.661, red)
      box(0, 0.8, 0, 1.83, 0.15, 0.915, ebony)
      for (const y of [0.24, 0.69]) box(0, y, 0, 1.52, 0.06, 0.711, gold)
      for (const i of sides) lantern(i * 0.634, 1.12, 0)
      for (const i of sides)
        box(i * 0.144, 0.946, 0, 0.3, 0.086, 0.37, ivory, i * 0.18)
      box(0, 1.463, 0, 0.473, 0.473, 0.232, gold, 0.785)
      box(0, 1.463, 0.125, 0.36, 0.36, 0.058, jade, 0.785)
      box(0, 1.463, 0.173, 0.196, 0.196, 0.058, glow, 0.785, true)
      break
    case 'ruin':
      for (const i of sides) {
        box(i * 1.39, 1.625, -0.44, 0.672, 3.25, 0.692, stone)
        for (const y of [0.16, 0.42, 2.78, 3.086])
          box(i * 1.39, y, -0.44, 0.87, 0.24, 0.88, slate)
        for (let k = 0; k < 4; k++)
          box(
            i * 1.39,
            0.867 + 0.47 * k,
            -0.076,
            0.167,
            0.167,
            0.091,
            glow,
            0.785,
            true,
          )
        crystal(i * 2.168, 0.17, -0.568, 0.745, -i * 0.4)
        box(i * 2.172, 0.12, -0.568, 0.86, 0.24, 0.82, stone)
      }
      box(0, 3.345, -0.44, 4.36, 0.365, 0.906, stone)
      box(0, 3.585, -0.44, 4.768, 0.142, 1.042, slate)
      box(0, 3.328, 0.049, 0.508, 0.508, 0.122, gold, 0.785)
      box(0, 3.328, 0.12, 0.291, 0.291, 0.093, glow, 0.785, true)
      box(0, 0.126, 0, 1.56, 0.252, 0.741, slate)
      box(0, 1.05, 0, 1.069, 1.77, 0.42, stone)
      box(0, 1.05, 0.228, 0.774, 1.373, 0.05, slate)
      for (let i = -2; i <= 2; i++) {
        box(
          0,
          1.055 + i * 0.228,
          0.263,
          0.477 - 0.106 * Math.abs(i),
          0.06,
          0.032,
          glow,
          0,
          true,
        )
      }
      break
    case 'cave':
      for (const sign of sides) {
        for (let n = 0; n < 4; n++) {
          const h = 3.86 - n * 0.8
          box(
            sign * (1.977 + 0.484 * n),
            h / 2,
            -1.52,
            0.956,
            h,
            3.93 - 0.319 * n,
            n % 2 ? stone : slate,
          )
          box(
            sign * (1.77 + 0.519 * n),
            h - 0.16,
            -1.52,
            1.04,
            0.391,
            3.55 - 0.33 * n,
            stone,
          )
        }
        box(sign * 1.455, 3.25, -1.69, 0.684, 0.672, 3.191, slate)
        crystal(sign * 1.53, 0.169, 0.32, 1.312, -sign * 0.388)
        box(sign * 1.53, 0.101, 0.3, 0.617, 0.202, 0.62, stone)
      }
      box(0, 1.84, -3.38, 3.65, 3.68, 0.477, ink)
      box(0, 3.838, -1.573, 4.349, 0.688, 4.17, slate)
      box(-0.237, 4.321, -1.661, 3.479, 0.382, 3.71, stone)
      for (let n = -2; n <= 2; n++)
        box(
          n * 0.518,
          3.524,
          0.319,
          0.281,
          0.42 + (n % 2) * 0.262,
          0.436,
          stone,
        )
      box(0, 0.347, -0.928, 1.28, 0.694, 0.833, wood)
      box(0, 0.746, -0.928, 1.359, 0.204, 0.864, red)
      for (const i of sides)
        box(i * 0.446, 0.441, -0.928, 0.108, 0.882, 0.911, brass)
      box(0, 0.628, -0.476, 0.264, 0.264, 0.075, gold, 0.785, true)
      break
    default:
      throw new RangeError('未知地标 ' + kind)
  }
  for (const [index, parts] of batches.entries()) {
    if (!parts.length) continue
    const paint = index
      ? new T.MeshBasicMaterial()
      : new T.MeshStandardMaterial({ roughness: 0.83 })
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), paint, parts.length)
    mesh.castShadow = mesh.receiveShadow = !index
    parts.forEach(({ mat, color }, i) => {
      mesh.setMatrixAt(i, mat)
      mesh.setColorAt(i, color)
    })
    group.add(mesh)
  }
  return group
}
