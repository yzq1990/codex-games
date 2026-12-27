import R from '@dimforge/rapier3d-compat'
import type { Character, Pose } from '../../contracts/runtime.ts'
import type { Vec3 } from '../../contracts/world.ts'

const halfHeight = 0.85
const radius = 0.32
const gap = 0.015
const speed = 6
const jumpSpeed = 8
const gravity = 24
const slope = Math.PI / 4
// Rapier 0.12 may include standalone sensors with the flag alone.
const solid = (candidate: R.Collider) => !candidate.isSensor()
const upright = { x: 0, y: 0, z: 0, w: 1 }

// Foot coordinates in metres. The owner steps the world once after each fixed tick.
export function createCharacter(
  world: R.World,
  spawn: Vec3,
): Character & { dispose(): void } {
  const shape = new R.Capsule(halfHeight - radius, radius)
  let collider: R.Collider | undefined
  function landing([x, y, z]: Vec3): Vec3 | undefined {
    if (![x, y, z].every(Number.isFinite)) return
    const probe = new R.Ray({ x, y: y + 0.1, z }, { x: 0, y: -1, z: 0 })
    const hit = world.castRayAndGetNormal(
      probe,
      0.2,
      true,
      undefined,
      undefined,
      collider,
      undefined,
      solid,
    )
    if (!hit || hit.normal.y < Math.cos(slope)) return
    // Lift the rounded foot just enough to clear a sloped surface.
    const floor =
      probe.origin.y - hit.toi + (radius + gap) / hit.normal.y - radius
    const center = { x, y: floor + halfHeight, z }
    if (
      world.intersectionWithShape(
        center,
        upright,
        shape,
        undefined,
        undefined,
        collider,
        undefined,
        solid,
      )
    )
      return
    return [x, floor, z]
  }

  const initial = landing(spawn)
  if (!initial) throw new RangeError('角色出生点不可站立')
  let safe = initial
  let position = safe
  let supportHeight = safe[1]
  let grounded = true
  let vx = 0,
    vy = 0,
    vz = 0,
    yaw = 0
  let disposed = false
  const body = world.createCollider(new R.ColliderDesc(shape))
  collider = body
  const controller = world.createCharacterController(gap)
  controller.setMaxSlopeClimbAngle(slope)
  controller.setMinSlopeSlideAngle(slope)
  controller.enableSnapToGround(0.18)

  function place([x, y, z]: Vec3) {
    position = [x, y, z]
    body.setTranslation({ x, y: y + halfHeight, z })
  }

  function reset() {
    supportHeight = safe[1]
    place(safe)
    vx = vy = vz = 0
    grounded = true
  }
  reset()

  // Avoid pressing into a wall and the floor in the same sweep: Rapier
  // can consume the entire motion resolving the two contacts at a corner.
  function stride(velocity: number, axis: 'x' | 'z', dt: number) {
    const [x, y, z] = position
    if (!velocity) return 0
    const sign = Math.sign(velocity)
    const reach = radius + gap + Math.abs(velocity * dt)
    const ray = new R.Ray(
      { x, y: y + halfHeight, z },
      {
        x: axis === 'x' ? sign : 0,
        y: 0,
        z: axis === 'z' ? sign : 0,
      },
    )
    const hit = world.castRayAndGetNormal(
      ray,
      reach,
      true,
      undefined,
      undefined,
      body,
      undefined,
      solid,
    )
    if (!hit || hit.normal[axis] * sign > -0.999) return velocity * dt
    return sign * Math.max(0, hit.toi - radius - gap)
  }

  return {
    canStand: (point) => !!landing(point),
    warp(point) {
      safe = landing(point) ?? safe
      reset()
    },
    step(input, dt): Pose {
      const [right, forward] = input.move
      const scale =
        (input.sprint ? 10.5 : speed) / Math.max(1, Math.hypot(right, forward))
      const control = grounded ? 1 : Math.min(1, dt * 10)
      vx += (right * scale - vx) * control
      vz += (-forward * scale - vz) * control
      if (right || forward) yaw = Math.atan2(-right, forward)
      if (grounded && input.jumpPressed) vy = jumpSpeed
      vy = Math.max(-30, vy - gravity * dt)

      const [x, y, z] = position
      controller.computeColliderMovement(
        body,
        { x: stride(vx, 'x', dt), y: vy * dt, z: stride(vz, 'z', dt) },
        undefined,
        undefined,
        solid,
      )
      const delta = controller.computedMovement()
      // Large flat colliders can accumulate downward sweep error on a diagonal.
      // Keep the swept horizontal displacement and verify support at the new foot.
      const floor =
        grounded && vy <= 0 && delta.y < 0
          ? landing([x + delta.x, y, z + delta.z])
          : undefined
      place([
        x + delta.x,
        Math.max(y + delta.y, floor?.[1] ?? -Infinity),
        z + delta.z,
      ])
      grounded =
        vy <= 0 &&
        (controller.computedGrounded() ||
          (!!floor && position[1] <= floor[1] + gap))
      if (grounded || (vy > 0 && delta.y < vy * dt - 0.001)) vy = 0
      vx = delta.x / dt
      vz = delta.z / dt
      // Walking downhill from a high checkpoint is not a fall.
      if (position[1] < supportHeight - 8) reset()
      else if (grounded) supportHeight = position[1]
      return { position, velocity: [vx, vy, vz], yaw, grounded }
    },
    dispose() {
      if (disposed) return
      disposed = true
      world.removeCharacterController(controller)
      world.removeCollider(body, false)
    },
  }
}
