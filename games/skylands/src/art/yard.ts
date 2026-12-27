import * as T from 'three'
import type { Box, landmarks } from '../core/landmarks.ts'
import type { Solid } from '../world/region.ts'
import { worldMinutes } from '../effects/weather.ts'

type YardView = {
  meal?: number
  duck: boolean
  house: boolean
  crop: 0 | 1 | 2 | 3
  nest: number
  fed: boolean
  sales: number
}
const timber = 0x663422,
  straw = 0xd49a40,
  bamboo = 0xaf7837,
  gold = 0xffd363
const vermilion = 0xbe3526,
  ink = 0x262330,
  flax = 0xffe5b8
const signs = [-1, 1]
const millX = -30.9, millZ = -28
const stallX = -37.75,
  stallZ = -38.65
const fieldX = -30.3,
  fieldZ = -20.65

// Between the four-metre road and the existing raised tea pavilion.
export function yardBuildings(
  box: Box,
  kit: ReturnType<typeof landmarks>,
  solid?: Solid,
) {
  // Roadside griddle and stone mill under an indigo striped awning.
  box(millX,.53,millZ,1.62,1.06,2.74,timber)
  box(millX,1.08,millZ,1.83,.13,2.97,bamboo)
  for (const side of signs) {
    const z = millZ + 1.28*side
    box(millX+.7,1.55,z,.16,3.1,.16,timber)
    box(millX,2.89,z,2.42,.14,.16,timber)
    kit.lantern(millX-.98,2.5,z)
  }
  for(let i=-4;i<=4;i++){
    const z = millZ + i*.38
    const dye = i%2 ? 0x245356 : 0x46817c
    box(millX,3,z,2.55,.13,.38,dye)
    box(millX-1.2,2.82,z,.12,.33,.38,dye)
    box(millX-1.2,2.65,z,.13,.06,.38,gold)
  }
  for(let i=0;i<4;i++){
    const angle = i*Math.PI/4
    box(millX,1.27,millZ-.65,1.18,.25,.5,0x777777,angle)
    box(millX,1.52,millZ-.65,1.08,.22,.45,0xb2aa96,angle)
    box(millX,1.18,millZ+.7,1.22,.1,.51,ink,angle)
  }
  box(millX,1.78,millZ-.65,.14,.38,.14,timber)
  box(millX-.32,1.93,millZ-.65,.81,.12,.12,bamboo)
  solid?.(millX, 0.55, millZ, 1.65, 1.1, 2.75)
  const x = -29.6,
    z = -17
  box(fieldX, 0.042, -18.67, 3.15, 0.085, 6.88, 0xae884e)
  // Low split-cane fences, with an opening by the stone step.
  for (const side of signs) {
    const edge = -18.67 + side * 3.41
    for (let i = 0; i < 13; i++) {
      const a = fieldX + (i - 6) * 0.256
      box(a, 0.36, edge, 0.1, 0.65 + (i % 2) * 0.11, 0.1, bamboo)
      box(a, 0.58, edge, 0.115, 0.04, 0.115, straw)
    }
    for (const h of [0.25, 0.49]) box(fieldX, h, edge, 3.23, 0.085, 0.1, timber)
  }
  for (let i = 0; i < 9; i++) {
    const p = -15.26 - i * 0.839
    box(-28.74, 0.37, p, 0.11, 0.74, 0.11, bamboo)
    for (const h of [0.25, 0.58]) box(-28.74, h, p, 0.13, 0.064, 0.135, straw)
  }
  for (const h of [0.25, 0.58]) box(-28.74, h, -18.62, 0.08, 0.07, 6.8, timber)
  for (const edge of [-15.26, -18.96, -22.04]) {
    box(-31.84, 0.43, edge, 0.13, 0.86, 0.13, timber)
    box(-31.84, 0.85, edge, 0.17, 0.09, 0.17, straw)
  }
  box(-31.88, 0.065, -17.67, 0.67, 0.08, 1.43, 0xb6a996)

  // Little raised coop. The dark entrance faces the lane.
  solid?.(x, 0.85, z, 1.55, 1.7, 2.14)
  for (const side of signs) {
    for (const sign of signs) {
      box(x + 0.61 * side, 0.79, z + 0.93 * sign, 0.15, 1.56, 0.15, timber)
    }
    for (let i = 0; i < 7; i++) {
      box(
        x,
        0.4 + i * 0.159,
        z + 0.92 * side,
        1.28,
        0.149,
        0.12,
        i % 2 ? bamboo : straw,
      )
    }
    for (let i = 0; i < 5; i++) {
      const a = x + side * (0.13 + i * 0.217)
      box(
        a,
        1.95 - i * 0.118,
        z,
        0.245,
        0.234,
        2.56,
        i % 2 ? 0xd6a347 : 0xc48734,
      )
      for (let j = -4; j <= 4; j++) {
        box(a, 1.94 - i * 0.118, z + j * 0.28, 0.271, 0.202, 0.048, 0xb17632)
      }
    }
    for (let i = 0; i < 4; i++)
      box(
        x - 0.63,
        0.88,
        z + side * (0.36 + i * 0.158),
        0.086,
        0.94,
        0.115,
        bamboo,
      )
  }
  box(x, 0.4, z, 1.76, 0.16, 2.08, timber)
  box(x, 1.31, z, 1.78, 0.16, 2.15, timber)
  box(x - 0.55, 0.85, z, 0.06, 0.82, 0.73, 0x3d2b26)
  box(x, 2, z, 0.19, 0.24, 2.71, timber)
  for (let i = 0; i < 4; i++)
    box(x - 0.82 - i * 0.14, 0.4 - i * 0.08, z, 0.16, 0.07, 0.61, straw)
  const basket = (a: number, y: number, b: number, width: number) => {
    for (let i = 0; i < 4; i++)
      box(
        a,
        y + i * 0.065,
        b,
        width + i * 0.04,
        0.069,
        width + i * 0.04,
        i % 2 ? bamboo : straw,
      )
  }
  basket(-30.04, 0.12, -15.7, 0.54)
  box(-30.04, 0.344, -15.7, 0.53, 0.04, 0.53, timber)
  box(-31.48, 0.18, -18.6, 0.65, 0.19, 0.43, timber)
  for (const s of signs)
    box(-31.48, 0.29, -18.6 + s * 0.19, 0.69, 0.11, 0.061, bamboo)
  for (let i = -2; i <= 2; i++) {
    box(
      fieldX + i * 0.58,
      0.129,
      fieldZ,
      0.49,
      0.148,
      2.78,
      i % 2 ? 0x88543c : 0x815133,
    )
    for (let k = -3; k <= 3; k++)
      box(
        fieldX + i * 0.58 + 0.072,
        0.197,
        fieldZ + k * 0.389,
        0.18,
        0.03,
        0.151,
        0x6a3c26,
        0.36 * k,
      )
  }

  // A teal cotton canopy with a cream scalloped valance, visible from the south.
  const a = stallX,
    b = stallZ
  solid?.(a, 1.33, b, 3.43, 2.66, 1.63)
  for (const s of signs) {
    box(a + s * 1.55, 1.3, b, 0.143, 2.6, 0.143, timber)
    box(a + s * 1.55, 2.51, b, 0.168, 0.16, 2.27, bamboo)
    for (const h of [0.2, 0.8])
      box(a + s * 1.49, h, b, 0.18, 0.38, 1.55, timber)
    kit.lantern(a + s * 1.54, 1.89, b + 0.89)
  }
  box(a, 0.48, b, 3.09, 0.83, 1.41, timber)
  box(a, 0.896, b, 3.47, 0.11, 1.65, bamboo)
  for (let i = -6; i <= 6; i++) {
    const u = a + i * 0.28,
      tone = i % 3 === 0 ? flax : 0x217c79
    box(u, 0.58, b + 0.724, 0.284, 0.55, 0.07, tone)
    for (let k = -3; k <= 3; k++)
      box(
        u,
        2.865 - Math.abs(k) * 0.103,
        b + k * 0.32,
        0.284,
        0.15,
        0.333,
        tone,
      )
    box(u, 2.404, b + 1.083, 0.284, 0.31 + 0.07 * Math.abs(i % 2), 0.09, tone)
    box(u, 2.28, b + 1.134, 0.283, 0.036, 0.021, straw)
  }
  box(a, 2.94, b, 3.91, 0.108, 0.117, timber)
  for (let i = -1; i <= 1; i++) basket(a + i * 0.96, 0.985, b + 0.11, 0.66)
}

// Keep the six outfits in the same order as the visitors in quote().
function customer(box: Box, visitor: number) {
  const a = stallX,
    b = stallZ
  const coat = [0x24675b, 0x9d3f67, 0x2a587f, 0xde6b32, 0xb53927, 0x665282][
    visitor
  ]
  const trim = [0xe3bc7e, 0xffe5b8, 0x82b0be, 0x344c4a, 0xffd363, 0xdab39b][
    visitor
  ]
  const u = a + 0.83,
    v = b + 1.66
  for (const side of signs) {
    box(u + side * 0.136, 0.19, v, 0.19, 0.38, 0.29, ink)
    box(u + side * 0.316, 0.847, v - 0.083, 0.15, 0.42, 0.28, coat)
    box(u + side * 0.316, 0.649, v - 0.135, 0.138, 0.117, 0.15, 0xe19f71)
  }
  box(u, 0.56, v, 0.605, 0.57, 0.45, 0x414369)
  box(u, 0.918, v, 0.541, 0.394, 0.426, coat)
  box(u, 0.754, v, 0.569, 0.084, 0.454, trim)
  box(u, 1.335, v - 0.064, 0.48, 0.443, 0.467, 0xe19f71)
  box(u, 1.454, v + 0.074, 0.537, 0.43, 0.367, ink)
  box(u, 1.58, v, 0.557, 0.147, 0.551, ink)
  box(u - 0.365, 0.461, v - 0.095, 0.247, 0.334, 0.328, trim)
  if (visitor === 2) {
    for (let k = 0; k < 4; k++)
      box(
        u,
        1.638 + 0.086 * k,
        v,
        1.055 - 0.234 * k,
        0.09,
        1.055 - 0.234 * k,
        k % 2 ? straw : bamboo,
      )
  } else if (visitor === 1 || visitor === 3) {
    box(u, 1.7, v + 0.094, 0.243, 0.194, 0.2, ink)
    box(u, 1.66, v + 0.11, 0.54, 0.047, 0.092, vermilion)
    box(u + 0.226, 1.66, v + 0.11, 0.111, 0.114, 0.131, trim)
  } else {
    box(u, 1.633, v, 0.601, 0.154, 0.562, trim)
    box(u, 1.739, v, 0.425, 0.092, 0.427, visitor === 0 ? ink : trim)
  }
}

function bird(box: Box, duck: boolean) {
  const feather = duck ? 0xfff0d5 : 0xbc5227
  const wing = duck ? 0xe7c98d : 0x75331b
  for (const s of signs) {
    box(s * 0.092, 0.15, 0, 0.078, 0.222, 0.087, 0xde761e)
    box(s * 0.092, 0.064, 0.061, 0.1, 0.059, 0.175, 0xf69f2b)
    box(s * 0.189, 0.364, -0.035, 0.105, 0.223, 0.372, wing)
    box(s * 0.126, 0.644, 0.248, 0.038, 0.062, 0.062, ink)
  }
  box(0, 0.34, 0, 0.36, 0.32, 0.552, feather)
  box(0, 0.471, -0.28, 0.204, 0.136, 0.211, duck ? feather : 0x1d4342)
  box(0, 0.593, 0.207, 0.254, 0.294, 0.239, feather)
  box(0, 0.578, 0.389, 0.159, 0.084, duck ? 0.218 : 0.14, 0xff9b12)
  if (!duck) {
    box(0, 0.767, 0.204, 0.091, 0.125, 0.229, vermilion)
    box(0, 0.483, 0.333, 0.092, 0.132, 0.08, vermilion)
  }
}

export function attachYard(root: T.InstancedMesh) {
  const meshes: T.InstancedMesh[] = []
  const batch = (name: string, build: (box: Box) => void) => {
    const cubes: Parameters<Box>[] = []
    build((...args) => cubes.push(args))
    const mesh = new T.InstancedMesh(root.geometry, root.material, cubes.length)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = 'yard-' + name
    cubes.forEach(([x, y, z, w, h, d, color, yaw = 0], i) => {
      mesh.setMatrixAt(
        i,
        new T.Matrix4()
          .makeRotationY(yaw)
          .scale(new T.Vector3(w, h, d))
          .setPosition(x, y, z),
      )
      mesh.setColorAt(i, new T.Color(color))
    })
    mesh.computeBoundingSphere()
    meshes.push(mesh)
    root.add(mesh)
    return mesh
  }
  const pancakes = batch('pancakes', (box) => {
    for (let i=0;i<3;i++) for (let j=0;j<4;j++)
      box(0,1.31+i*.115,0,.84,.11,.36,i===2?gold:straw,j*Math.PI/4)
    for (const side of signs) box(.18*side,1.61,.12*side,.14,.025,.07,0xa35821)
  })
  const buyer = batch('customer', (box) => customer(box, 2))
  let lastVisitor = -1
  function dress(visitor: number) {
    if (visitor === lastVisitor) return
    let count = 0
    customer((x, y, z, w, h, d, color) => {
      buyer.setMatrixAt(
        count,
        new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
      )
      buyer.setColorAt(count++, new T.Color(color))
    }, visitor)
    buyer.count = count
    buyer.instanceMatrix.needsUpdate = true
    buyer.instanceColor!.needsUpdate = true
    lastVisitor = visitor
  }
  const goods = batch('goods', (box) => {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++)
          box(
            stallX + i * 0.96 + j * 0.18,
            1.266,
            stallZ + 0.11 + k * 0.18,
            0.156,
            0.201,
            0.16,
            [0xfcca4a, flax, 0x7faa37][i + 1],
            0.33 * k,
          )
  })
  const hen = batch('hen', (box) => bird(box, false))
  const duck = batch('duck', (box) => bird(box, true))
  const eggs = batch('eggs', (box) => {
    for (let i = -1; i <= 1; i++)
      for (const s of signs)
        box(
          -30.04 + i * 0.154,
          0.413,
          -15.7 + s * 0.094,
          0.129,
          0.165,
          0.131,
          flax,
        )
  })
  const feed = batch('feed', (box) => {
    for (let i = -2; i <= 2; i++)
      box(-31.48 + i * 0.12, 0.296, -18.6, 0.107, 0.082, 0.257, gold)
  })
  const house = batch('house', (box) => {
    // Red silk knots and paired door scrolls on the original thatched dwelling.
    for (const s of signs) {
      const x = -40.1 + s * 0.93
      box(x, 1.471, -13.06, 0.244, 1.918, 0.05, vermilion)
      for (let i = 0; i < 5; i++)
        box(x, 0.86 + i * 0.302, -13.022, 0.115, 0.135, 0.04, gold)
      const z = -15.58 + s * 1.47
      box(-36.748, 2.424, z, 0.348, 0.55, 0.342, vermilion)
      for (const sign of signs)
        box(-36.748, 2.424 + sign * 0.26, z, 0.287, 0.068, 0.278, gold)
      box(-36.748, 2.013, z, 0.062, 0.248, 0.071, vermilion)
    }
    box(-40.1, 2.618, -13.053, 2.257, 0.267, 0.07, vermilion)
    box(-36.88, 1.633, -15.58, 0.09, 0.641, 0.64, vermilion)
    box(-36.818, 1.633, -15.58, 0.058, 0.283, 0.273, gold)
  })
  const crop = batch('crop', (box) => {
    // Append seed heads last, so one buffer covers all three growth stages.
    for (const heads of [false, true]) {
      for (let i = -2; i <= 2; i++)
        for (let j = -3; j <= 3; j++) {
          const x = i * 0.58,
            z = j * 0.389,
            h = 0.69 + 0.067 * Math.cos(i * j + 0.41 * j)
          if (heads) {
            box(x, h + 0.113, z, 0.158, 0.279, 0.149, gold)
            box(x + 0.092, h + 0.164, z, 0.091, 0.164, 0.101, straw)
          } else {
            box(x, h / 2, z, 0.069, h, 0.067, 0x708830)
            for (const s of signs)
              box(
                x + s * 0.107,
                h * (0.53 + s * 0.134),
                z,
                0.182,
                0.096,
                0.147,
                0x97ac40,
                s * 0.5,
              )
          }
        }
    }
  })
  const mature = crop.count
  crop.position.set(fieldX, 0.204, fieldZ)
  root.userData.yard = (state: YardView, time: number, day = 1) => {
    const { house: owned, sales, fed, crop: stage } = state
    const limit = owned ? 5 : 3
    const minute = worldMinutes()
    buyer.visible = minute >= 360 && minute < 1080 && sales < limit
    if (buyer.visible) dress((day - 1 + sales) % 6)
    goods.count = Math.max(0, 27 - Math.ceil((27 * sales) / limit))
    goods.visible = goods.count > 0 && buyer.visible
    pancakes.visible = state.meal === 1 || (state.meal === 2 && minute < 1080)
    if (pancakes.visible) {
      if (state.meal === 1) pancakes.position.set(millX,0,millZ+.7)
      else pancakes.position.set(stallX,.13,stallZ+.4)
    }
    house.visible = owned
    feed.visible = fed
    eggs.count = Math.min(6, state.nest)
    eggs.visible = eggs.count > 0
    crop.visible = stage > 0
    crop.count = stage === 3 ? mature : (mature * 3) / 5
    crop.scale.y = [0, 0.21, 0.57, 1][stage]
    duck.visible = state.duck
    const stride = 0.8 * time
    hen.position.set(
      -31.14 + 0.318 * Math.sin(stride),
      0.074 + 0.03 * Math.abs(Math.sin(4 * stride)),
      -16.83 + 0.773 * Math.cos(stride),
    )
    hen.rotation.y = Math.atan2(Math.cos(stride), -Math.sin(stride) * 2.4)
    hen.rotation.x = 0.22 * Math.max(0, Math.sin(stride * 2))
    duck.position.set(
      -30 + 0.492 * Math.sin(stride),
      0.08 + 0.03 * Math.abs(Math.cos(4 * stride)),
      -18.45 + 0.199 * Math.cos(stride),
    )
    duck.rotation.y = Math.atan2(Math.cos(stride), -0.4 * Math.sin(stride))
  }
  root.userData.yard(
    { duck: false, house: false, crop: 0, nest: 0, fed: false, sales: 0 },
    0,
  )
  root.addEventListener('dispose', () => {
    delete root.userData.yard
    for (const mesh of meshes) {
      mesh.removeFromParent()
      mesh.dispose()
    }
  })
}
