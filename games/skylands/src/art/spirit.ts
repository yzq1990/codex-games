import * as T from 'three'

// One grid unit is 2 cm. Moving parts pivot in their own local grid.
const trim = [0xfffdf0, 0x46f19b, 0x51bcff, 0xbf83ff, 0xffcf44, 0xff424a]
const cream = 0xfff4d7,
  shadow = 0xb7d2de,
  ink = 0x212137,
  amber = 0xffb637
const sides = [-1, 1]

export function spirit(fox: boolean, rank: number): T.Group {
  const root = new T.Group()
  root.name = fox ? '猎犬' : '信鸽'
  const jewel = trim[rank] ?? trim[0]
  const matrices: T.Matrix4[] = [],
    paints: number[] = []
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
    matrices.push(
      new T.Matrix4()
        .makeRotationX(tilt)
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y, z),
    )
    paints.push(color)
  }
  function part() {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ roughness: 0.8 }),
      matrices.length,
    )
    matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, new T.Color(paints[i]))
    })
    mesh.scale.setScalar(0.02)
    root.add(mesh)
    matrices.length = paints.length = 0
    return mesh
  }
  if (fox) {
    const fur = 0xb8804a,
      ginger = 0x7a553c
    box(0, -1, 0, 14, 13, 25, fur)
    box(0, -6, -4, 13, 5, 19, cream)
    box(0, 0, -10, 17, 16, 5, ink)
    box(0, 0, -10, 18, 17, 3, jewel)
    box(0, -8, -14, 4, 6, 4, amber)
    box(0, 5, -17, 21, 17, 15, fur)
    box(0, 0, -20, 20, 7, 10, cream)
    box(0, 1, -26, 10, 6, 6, cream)
    box(0, 4, -29, 5, 3, 3, ink)
    box(0, 13, -18, 5, 2, 7, ink)
    box(0, 14, -18, 3, 2, 5, jewel)
    for (const s of sides) {
      box(s * 10, 8, -16, 5, 13, 8, ink)
      box(s * 6, 6, -25, 3, 5, 2, ink)
      box(s * 6, 7, -26, 1, 1, 1, cream)
      box(s * 11, 1, -17, 4, 6, 10, cream)
      for (const z of [-6, 10]) {
        box(s * 5, -8, z, 5, 6, 7, ginger)
        box(s * 5, -11, z + 3, 5, 5, 7, ink, 0.25)
      }
    }
    part()
    box(0, 1, 3, 8, 9, 10, ginger, -0.5)
    box(0, 5, 9, 6, 6, 12, fur, -0.6)
    box(0, 9, 14, 5, 6, 6, cream, -0.6)
    box(0, 13, 17, 4, 5, 5, cream, -0.6)
    const tail = part()
    tail.position.set(0, -0.02, 0.2)
    root.userData.animate = (t: number) => {
      tail.rotation.y = 0.48 * Math.sin(4 * t)
      tail.rotation.x = 0.13 * Math.cos(8 * t)
    }
  } else {
    box(0, 0, 2, 12, 12, 24, cream)
    box(0, -4, 4, 11, 6, 17, shadow)
    box(0, 3, -11, 10, 11, 10, shadow, 0.48)
    box(0, 8, -14, 10, 10, 10, ink)
    box(0, 7, -20, 4, 3, 4, amber)
    box(0, 7, -22, 2, 2, 3, 0xdf741a)
    box(0, 3, 1, 8, 8, 10, ink)
    box(0, 7, 1, 5, 2, 8, jewel)
    box(0, 2, 16, 10, 6, 12, ink, -0.18)
    for (const s of sides) {
      box(s * 5, 9, -15, 1, 2, 2, cream)
      box(s * 3, -4, 12, 2, 2, 6, ink)
      box(s * 3, -4, 14, 2, 2, 3, amber)
    }
    part()
    const wings = sides.map((s) => {
      box(s * 6, 0, 1, 12, 4, 17, cream)
      box(s * 14, 1, 0, 9, 4, 14, cream)
      for (let i = 0; i < 4; i++) {
        const x = s * (13 + i * 4)
        box(x, 1, 8 - i * 2, 4, 3, 16, ink)
        box(x, 2, 1 - i * 2, 4, 3, 4, jewel)
        box(x, 2, -4 - i * 2, 4, 3, 6, cream)
      }
      const wing = part()
      wing.position.set(s * 0.085, 0.035, 0)
      return wing
    })
    root.userData.animate = (t: number) => {
      const flap = 0.22 + 0.52 * Math.sin(6 * t)
      wings[0].rotation.z = -flap
      wings[1].rotation.z = flap
    }
  }
  return root
}
