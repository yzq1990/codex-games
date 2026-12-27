import * as T from 'three'
import type { Box, landmarks } from '../core/landmarks.ts'
import type { Solid } from '../world/region.ts'

const wood = 0x693b26, straw = 0xd4a34d, soot = 0x282932, skin = 0xf2b57d
const sides = [-1, 1]
const stoveX = -37.15, stoveZ = -11.6

// 桂婶 wears an apron, the fisherman a woven hat and indigo jacket.
function resident(box: Box, x: number, z: number, fishing: boolean) {
  const coat = fishing ? 0x275978 : 0xb94234
  const trim = fishing ? 0x79afac : 0xffce79
  const direction = fishing ? -1 : 1
  const part: Box = (a, y, b, w, h, d, color) =>
    box(x + a + direction * b * 0.42, y, z + b - direction * a * 0.42, w, h, d, color, direction * 0.4)
  for (const s of sides) {
    part(s * 0.14, 0.22, 0, 0.19, 0.44, 0.24, 0x3d3944)
    part(s * 0.14, 0.08, 0.04, 0.23, 0.14, 0.34, soot)
    part(s * 0.36, 0.87, 0, 0.21, 0.46, 0.34, coat)
    part(s * 0.36, 0.66, 0, 0.22, 0.08, 0.35, trim)
    part(s * 0.36, 0.59, 0.08, 0.15, 0.13, 0.21, skin)
    part(s * 0.12, 1.37, 0.26, 0.055, 0.084, 0.03, soot)
  }
  part(0, 0.77, 0, 0.59, 0.81, 0.42, coat)
  part(0, 0.73, 0, 0.61, 0.095, 0.46, trim)
  part(0, 1.4, 0, 0.52, 0.47, 0.5, skin)
  part(0, 1.61, 0, 0.57, 0.17, 0.55, soot)
  if (fishing) {
    for (let i = 0; i < 4; i++)
      part(0, 1.69 + i * 0.09, 0, 1.04 - i * 0.24, 0.1, 1.04 - i * 0.24, i % 2 ? straw : 0xbc8839)
    part(0, 1.2, 0.19, 0.29, 0.16, 0.19, soot)
  } else {
    part(0, 0.54, 0.24, 0.48, 0.46, 0.055, 0xf8e3bc)
    part(0, 0.96, 0.23, 0.32, 0.35, 0.055, 0xf8e3bc)
    part(0, 1.77, -0.12, 0.3, 0.2, 0.31, soot)
    part(0, 1.7, -0.12, 0.35, 0.07, 0.33, trim)
    part(-0.23, 1.69, 0.02, 0.15, 0.14, 0.14, 0xfa6545)
  }
}

export function riverLife(box: Box, kit: ReturnType<typeof landmarks>, solid?: Solid) {
  const x = stoveX, z = stoveZ
  resident(box, -36.36, -12.65, false)
  solid?.(x, 0.54, z, 1.36, 1.08, 1.18)
  box(x, 0.34, z, 1.36, 0.68, 1.18, 0x947766)
  box(x, 0.34, z + 0.6, 0.86, 0.51, 0.04, soot)
  for (let i = -1; i <= 1; i++) {
    box(x + i * 0.22, 0.17, z + 0.76, 0.15, 0.14, 0.63, wood, i * 0.18)
    box(x + i * 0.2, 0.31, z + 0.64, 0.16, i ? 0.24 : 0.39, 0.1, i ? 0xff6122 : 0xffca35)
  }
  box(x, 0.71, z, 1.46, 0.13, 1.27, 0x646364)
  box(x, 0.9, z, 0.88, 0.32, 0.82, soot)
  box(x, 1.08, z, 1.05, 0.14, 0.98, 0x41454b)
  box(x, 1.16, z, 0.89, 0.03, 0.82, 0xffdf96)
  for (const s of sides) {
    box(x + s * 0.59, 1.04, z, 0.21, 0.09, 0.27, soot)
    box(x + s * 0.17, 1.19, z + s * 0.16, 0.26, 0.05, 0.11, 0x639536, s * 0.4)
  }

  // South bank, east of the stone bridge parapet.
  resident(box, -30.6, -60.6, true)
  const basket = -29.66
  for (let i = 0; i < 7; i++) {
    const span = 0.64 - Math.abs(2 - i) * 0.06
    box(basket, 0.06 + i * 0.1, -60.4, span, 0.1, span, i % 2 ? 0xa26025 : straw)
  }
  box(basket, 0.717, -60.4, 0.31, 0.022, 0.31, wood)
  for (let i = 0; i < 20; i++) {
    box(-30.99, 0.6 + i * 0.09, -60.47 - i * 0.2, 0.07, 0.12, 0.25, i % 5 ? straw : wood)
  }
  box(-30.99, 1.25, -64.27, 0.022, 2.12, 0.022, 0xf7e4c4)
  box(-30.99, 0.17, -64.27, 0.13, 0.2, 0.13, 0xf34c28)

  // A moored skiff with a bamboo awning and raised bow.
  const a = -28, b = -65
  solid?.(a, 0.33, b, 4.6, 0.66, 1.5)
  for (let i = -5; i <= 5; i++) {
    const edge = Math.max(0, Math.abs(i) - 3)
    box(a + i * 0.46, 0.17, b, 0.46, 0.35, 1.49 - edge * 0.38, i % 2 ? wood : 0x85512e)
    for (const s of sides)
      box(a + i * 0.46, 0.5, b + s * (0.68 - edge * 0.19), 0.47, 0.39 + edge * 0.19, 0.14, wood)
  }
  for (const s of sides) {
    box(a + s * 1.33, 0.56, b, 0.32, 0.1, 1.33, straw)
    for (const j of sides)
      box(a + s * 0.83, 1.01, b + j * 0.65, 0.1, 1.05, 0.1, wood)
  }
  for (let i = -3; i <= 3; i++)
    box(a, 1.88 - i * i * 0.046, b + i * 0.25, 2.23, 0.22, 0.26, i % 2 ? straw : 0xb6803b)
  kit.lantern(a - 1, 1.23, b + 0.48)
}

export function soupSteam(root: T.InstancedMesh) {
  const steam = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({
    color: 0xfff2dd, transparent: true, opacity: 0.42, depthWrite: false,
  }), 9)
  steam.name = 'soup-steam'
  steam.position.set(stoveX, 1.18, stoveZ)
  steam.instanceMatrix.setUsage(T.DynamicDrawUsage)
  steam.boundingSphere = new T.Sphere(new T.Vector3(0, 0.88, 0), 1.45)
  root.add(steam)
  root.addEventListener('dispose', () => {
    steam.removeFromParent()
    steam.geometry.dispose()
    steam.material.dispose()
    steam.dispose()
  })
  const pose = new T.Matrix4()
  return (time: number) => {
    for (let i = 0; i < steam.count; i++) {
      const t = (time * 0.53 + i / steam.count) % 1
      const size = 0.23 * Math.sin(Math.PI * t)
      pose.makeScale(size, size * 1.35, size)
      pose.setPosition(0.23 * Math.sin(i * 4 + t * 6) - t * 0.3, t * 1.64, Math.cos(i * 3) * 0.2)
      steam.setMatrixAt(i, pose)
    }
    steam.instanceMatrix.needsUpdate = true
  }
}
