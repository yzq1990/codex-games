/** Meters, seconds, Y up. Each active layer uses a local origin. */
export type LayerId = 'sky' | 'surface' | 'depths'
export type Vec3 = readonly [x:number, y:number, z:number]
export interface Anchor { readonly layer:LayerId; readonly id:string }
export interface LayerDef {
  readonly id:LayerId
  readonly altitude:readonly [min:number,max:number]
  readonly originY:number
  readonly gravity:number
  readonly ambientLight:number
  readonly anchors:Readonly<Record<string,Vec3>>
  readonly regions:readonly string[]
}
export interface Portal {
  readonly id:string
  readonly from:Anchor
  readonly to:Anchor
  readonly mode:'fall'|'launch'|'cave'
}
export interface WorldDef {
  readonly layers:Readonly<Record<LayerId,LayerDef>>
  readonly portals:readonly Portal[]
  readonly start:Anchor
}
export interface RegionLease {
  readonly layer:LayerId
  readonly spawn:Vec3
  /** Idempotent. Release owned colliders, scene nodes and resource references. */
  dispose():void
}
export interface WorldLoader {
  prepare(target:Anchor, signal:AbortSignal):Promise<RegionLease>
}
