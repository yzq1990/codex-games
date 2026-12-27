import * as T from 'three'

export const axle = 105
export const chainInset = 2.38
const corners = [-chainInset, chainInset]
const eyeHeight = 0.46
const pitch = 0.398

// Rounded ends and straight shanks. Adjacent links slip through each other.
function ironLink() {
  const points: T.Vector3[] = []
  for (const sign of [1, -1]) {
    for (let i = 0; i <= 6; i++) {
      const a = (i * Math.PI) / 6
      points.push(
        new T.Vector3(
          sign * 0.108 * Math.cos(a),
          sign * (0.126 + 0.108 * Math.sin(a)),
          0,
        ),
      )
    }
  }
  return new T.TubeGeometry(
    new T.CatmullRomCurve3(points, true),
    18,
    0.041,
    6,
    true,
  )
}

/** The caller translates the root with the passenger. Units are metres. */
export function createHoist() {
  const root = new T.Group()
  root.name = 'hoist'
  const iron = 0x343e49
  const bronze = 0xa05a23
  const gold = 0xf5be62
  const lacquer = 0x863324
  const jade = 0x1c5152
  const timber = new T.MeshStandardMaterial({ roughness: 0.86 })
  const metal = new T.MeshStandardMaterial({ roughness: 0.47, metalness: 0.28 })
  const parts: T.InstancedMesh[] = []
  function batch(
    name: string,
    geometry: T.BufferGeometry,
    material: T.MeshStandardMaterial,
    count: number,
  ) {
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    // Upload the four static batches together before the first approach.
    mesh.frustumCulled = false
    mesh.onAfterRender = () => {
      mesh.frustumCulled = true
    }
    parts.push(mesh)
    root.add(mesh)
    return mesh
  }

  const wood: T.Matrix4[] = []
  const paint: number[] = []
  const trim: T.Matrix4[] = []
  const colors: number[] = []
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    angle = 0,
    plank = false,
  ) {
    const matrix = new T.Matrix4()
      .makeRotationY(angle)
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z)
    if (plank) {
      wood.push(matrix)
      paint.push(color)
    } else {
      trim.push(matrix)
      colors.push(color)
    }
  }

  box(0, -0.27, 0, 5.55, 0.38, 5.55, iron)
  const boards = [0xbb7947, 0xab6234, 0xc38350, 0xb36c3a, 0xc0804c]
  for (let j = -8; j <= 8; j++) {
    box(0, -0.034, j * 0.3, 5.1, 0.135, 0.292, boards[(j + 8) % 5], 0, true)
  }
  for (const side of [-1, 1]) {
    for (const [offset, width, color] of [
      [2.675, 0.25, iron],
      [2.61, 0.035, gold],
      [2.748, 0.025, bronze],
    ]) {
      const y = color === iron ? -0.21 : 0.038
      const h = color === iron ? 0.49 : 0.014
      box(0, y, side * offset, 2 * offset + width, h, width, color)
      box(side * offset, y, 0, width, h, 2 * offset - width, color)
    }
    for (const [y, height, color] of [
      [-0.13, 0.065, bronze],
      [-0.27, 0.17, lacquer],
      [-0.39, 0.03, gold],
    ]) {
      box(0, y, side * 2.787, 4.25, height, 0.026, color)
      box(side * 2.787, y, 0, 0.026, height, 4.25, color)
    }
  }

  // Eight-point brass compass set into the deck.
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4
    const c = Math.cos(angle),
      s = Math.sin(angle)
    box(c * 0.965, 0.037, -s * 0.965, 0.055, 0.01, 0.82, bronze, angle)
    box(c * 1.066, 0.037, -s * 1.066, 0.036, 0.01, 0.89, gold, angle)
    box(
      c * 0.746,
      0.037,
      -s * 0.746,
      0.23,
      0.01,
      0.23,
      gold,
      angle + Math.PI / 4,
    )
    box(
      c * 0.746,
      0.043,
      -s * 0.746,
      0.13,
      0.004,
      0.13,
      jade,
      angle + Math.PI / 4,
    )
  }
  box(0, 0.036, 0, 0.82, 0.008, 0.82, gold, Math.PI / 4)
  box(0, 0.04, 0, 0.71, 0.004, 0.71, jade, Math.PI / 4)
  box(0, 0.044, 0, 0.43, 0.002, 0.43, gold)
  const studs = batch('rivets', new T.SphereGeometry(0.046, 8, 5), metal, 32)
  let stud = 0
  for (const x of corners)
    for (const z of corners) {
      box(x, -0.22, z, 0.832, 0.51, 0.832, iron)
      box(x, 0.071, z, 0.59, 0.077, 0.59, bronze, Math.PI / 4)
      box(x, 0.195, z, 0.36, 0.18, 0.36, iron)
      box(x, 0.299, z, 0.39, 0.05, 0.39, gold)
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          for (const d of [0.245, 0.336]) {
            studs.setMatrixAt(
              stud,
              new T.Matrix4().makeTranslation(x + a * d, 0.035, z + b * d),
            )
            studs.setColorAt(stud++, new T.Color(gold))
          }
        }
    }
  function panels(
    name: string,
    matrices: T.Matrix4[],
    palette: number[],
    material: T.MeshStandardMaterial,
  ) {
    const mesh = batch(name, new T.BoxGeometry(), material, matrices.length)
    matrices.forEach((matrix, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new T.Color(palette[i]))
    })
  }
  panels('deck', wood, paint, timber)
  panels('fittings', trim, colors, metal)

  // One draw call. Only the four terminal links feed through the upper axle.
  // Scaling the whole chain when the count changes would make nearby links jump.
  const levels = Math.ceil((axle - eyeHeight) / pitch) + 1
  const chains = batch('chains', ironLink(), metal, 4 * levels)
  chains.geometry.computeBoundingBox()
  const halfLink = chains.geometry.boundingBox!.max.y
  const color = new T.Color(0x47515e)
  let index = 0
  for (let i = 0; i < levels; i++) {
    for (const x of corners)
      for (const z of corners) {
        const angle = (Math.sign(x * z) * Math.PI) / 4 + ((i % 2) * Math.PI) / 2
        chains.setMatrixAt(
          index,
          new T.Matrix4().makeRotationY(angle).setPosition(x, i * pitch, z),
        )
        chains.setColorAt(index++, color)
      }
  }
  chains.position.y = eyeHeight
  chains.computeBoundingSphere()
  const transforms = chains.instanceMatrix
  transforms.setUsage(T.DynamicDrawUsage)
  let previous = -1
  function endLinks(level: number, scale: number) {
    const base = level * 4
    for (let i = base; i < base + 4; i++) {
      transforms.array[i * 16 + 5] = scale
      transforms.array[i * 16 + 13] = level * pitch - halfLink * (1 - scale)
    }
    transforms.addUpdateRange(base * 16, 4 * 16)
  }
  function setHeight(metres: number) {
    const distance = axle - T.MathUtils.clamp(metres, 0, 100) - eyeHeight
    const level = Math.ceil((distance - halfLink) / pitch)
    if (previous >= 0 && previous !== level) endLinks(previous, 1)
    endLinks(level, (distance - level * pitch + halfLink) / (2 * halfLink))
    previous = level
    transforms.needsUpdate = true
    chains.count = (level + 1) * 4
  }
  setHeight(100)
  return {
    root,
    setHeight,
    dispose() {
      root.removeFromParent()
      for (const mesh of parts) {
        mesh.dispose()
        mesh.geometry.dispose()
      }
      root.clear()
      timber.dispose()
      metal.dispose()
    },
  }
}
