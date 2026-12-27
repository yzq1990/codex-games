import type { PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import type { World } from '@dimforge/rapier3d-compat'
import type { Anchor,LayerId,Portal,Vec3 } from './world.ts'

export interface EngineContext {
  readonly renderer:WebGLRenderer
  readonly scene:Scene
  readonly camera:PerspectiveCamera
  readonly physics:World
  dispose():void
}
export interface PlayerInput {
  readonly move:readonly [right:number,forward:number]
  readonly look:readonly [yawDelta:number,pitchDelta:number]
  readonly jumpPressed:boolean
  readonly sprint?:boolean
  readonly interactPressed:boolean
}
export interface Pose {
  readonly position:Vec3
  readonly velocity:Vec3
  readonly yaw:number
  readonly grounded:boolean
}
export interface Character {
  step(input:PlayerInput,dtSeconds:number):Pose
  canStand(position:Vec3):boolean
  warp(position:Vec3):void
}
export type Journey =
  | {phase:'explore';layer:LayerId}
  | {phase:'loading';portal:Portal;previous:Anchor}
  | {phase:'recover';safe:Anchor;reason:string}
export type EntityKind='tree'|'house'|'chest'|'landmark'
export interface Placement {
  readonly id:string
  readonly layer:LayerId
  readonly kind:EntityKind
  readonly position:Vec3
  readonly collision:'none'|'solid'|'trigger'
}
