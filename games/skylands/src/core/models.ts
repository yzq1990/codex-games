import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const library = new Map<string, T.BufferGeometry>()
export async function loadModels() {
  const loader = new GLTFLoader()
  const urls = [
    new URL('../../assets/models/architecture.glb', import.meta.url),
    new URL('../../assets/models/nature.glb', import.meta.url),
    new URL('../../assets/models/travellers.glb', import.meta.url),
  ]
  const files = await Promise.all(urls.map((url) => loader.loadAsync(url.href)))
  for (const file of files) {
    file.scene.updateMatrixWorld()
    file.scene.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
      const geometry = node.geometry as T.BufferGeometry
      if (!geometry.hasAttribute('color'))
        throw Error('Missing vertex color: ' + node.name)
      geometry.applyMatrix4(node.matrixWorld)
      library.set(node.name, geometry)
      node.material.dispose()
    })
  }
}
export function model(name: string) {
  const geo = library.get(name)
  if (!geo) return
  const mesh = new T.InstancedMesh(
    geo.clone(),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
    1,
  )
  mesh.name = name
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export type Place = (
  name: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  angle?: number,
) => boolean

// Keep instance buffers constant in size. Only refresh the visible range after moving.
export function scenery(trial: boolean) {
  const groups = new Map<string, T.Matrix4[]>()
  const place: Place = (name, x, y, z, w, h, d, angle = 0) => {
    if (!library.has(name)) return false
    const list = groups.get(name) ?? []
    list.push(
      new T.Matrix4()
        .makeRotationY(angle)
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y, z),
    )
    groups.set(name, list)
    return true
  }
  function attach(root: T.InstancedMesh) {
    const batches: T.InstancedMesh[] = []
    const updates: ((x: number, z: number) => void)[] = []
    for (const [name, list] of groups) {
      const tree = ['pine', 'plum', 'ginkgo'].includes(name)
      const small = ['grass', 'flowers'].includes(name)
      if (!trial && small) continue
      function batch(key: string) {
        const geo = library.get(key)!.clone()
        const mesh = new T.InstancedMesh(
          geo,
          new T.MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.86,
            side: T.DoubleSide,
            emissive:
              key === 'crystal'
                ? 0x10706d
                : key === 'lantern'
                  ? 0x5b1b03
                  : 0x000000,
          }),
          list.length,
        )
        if (small) {
          const wind = { value: 0 }
          mesh.material.onBeforeCompile = (shader) => {
            shader.uniforms.wind = wind
            shader.vertexShader =
              'uniform float wind;\n' +
              shader.vertexShader.replace(
                '#include <begin_vertex>',
                `
              #include <begin_vertex>
              transformed.x += .09*position.y*sin(wind+instanceMatrix[3].x*.73+instanceMatrix[3].z*.41);
            `,
              )
          }
          mesh.userData.animate = (time: number) => {
            wind.value = time * 1.9
          }
        }
        mesh.name = key
        mesh.frustumCulled = false
        mesh.receiveShadow = trial
        mesh.castShadow = trial && !small && !key.endsWith('Far')
        batches.push(mesh)
        root.add(mesh)
        return mesh
      }
      if (!trial) {
        const mesh = batch(tree ? name + 'Far' : name)
        list.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
        continue
      }
      const near = batch(name)
      const far = tree ? batch(name + 'Far') : undefined
      const max = small ? 28 : tree ? 125 : 178
      updates.push((x, z) => {
        near.count = 0
        if (far) far.count = 0
        for (const m of list) {
          const e = m.elements,
            dist = (e[12] - x) ** 2 + (e[14] - z) ** 2
          if (dist > max * max) continue
          const target = far && dist > 29 ** 2 ? far : near
          target.setMatrixAt(target.count++, m)
        }
        near.instanceMatrix.needsUpdate = true
        if (far) far.instanceMatrix.needsUpdate = true
      })
    }
    let lastX = Infinity,
      lastZ = Infinity
    root.userData.refresh = (camera: T.Camera) => {
      const { x, z } = camera.position
      if (Math.hypot(lastX - x, lastZ - z) < 2) return
      lastX = x
      lastZ = z
      for (const update of updates) update(x, z)
    }
    root.addEventListener('dispose', () => {
      for (const mesh of batches) {
        mesh.dispose()
        mesh.geometry.dispose()
        ;(mesh.material as T.Material).dispose()
      }
      delete root.userData.refresh
    })
  }
  return { place, attach }
}
