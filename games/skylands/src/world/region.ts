import R from '@dimforge/rapier3d-compat'
import type * as T from 'three'
import { world } from '../../data/layers/index.ts'
import type {
  Anchor,
  LayerId,
  RegionLease,
  Vec3,
} from '../../contracts/world.ts'
import type { Engine } from '../core/index.ts'

export type Solid = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  yaw?: number,
  pitch?: number,
) => void
export type Terrain = (
  layer: LayerId,
  solid: Solid,
) => T.InstancedMesh<T.BoxGeometry, T.MeshStandardMaterial>
export interface Region extends RegionLease {
  anchor: Anchor
  readonly terrain: ReturnType<Terrain>
  show(): void
}

// The two leases coexist in one physics world at their respective altitudes.
// Meshes, player controls and save coordinates stay local to the active layer.
export function prepareRegion(
  engine: Engine,
  build: Terrain,
  anchor: Anchor,
): Region {
  const { physics, scene } = engine
  const layer = world.layers[anchor.layer]
  const [x, y, z] = layer.anchors[anchor.id]
  const spawn: Vec3 = [x, y + layer.originY, z]
  const colliders: R.Collider[] = []
  let mesh: ReturnType<Terrain> | undefined
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    for (const c of colliders) physics.removeCollider(c, false)
    if (mesh) {
      mesh.removeFromParent()
      mesh.geometry.dispose()
      mesh.material.dispose()
      mesh.dispose()
    }
  }
  try {
    mesh = build(anchor.layer, (a, b, c, w, h, d, yaw = 0, pitch = 0) => {
      colliders.push(
        physics.createCollider(
          R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
            .setTranslation(a, b + layer.originY, c)
            .setRotation({
              x: Math.cos(yaw / 2) * Math.sin(pitch / 2),
              y: Math.sin(yaw / 2) * Math.cos(pitch / 2),
              z: -Math.sin(yaw / 2) * Math.sin(pitch / 2),
              w: Math.cos(yaw / 2) * Math.cos(pitch / 2),
            }),
        ),
      )
    })
    mesh.position.set(0, 0, 0)
    physics.updateSceneQueries()
    return {
      terrain: mesh,
      anchor,
      layer: anchor.layer,
      spawn,
      dispose,
      show() {
        mesh!.position.set(0,0,0)
        scene.add(mesh!)
      },
    }
  } catch (error) {
    dispose()
    throw error
  }
}
