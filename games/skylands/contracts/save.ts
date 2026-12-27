import type { Collection } from './collection.ts'
import type { Anchor, Vec3 } from './world.ts'
export interface SnapshotV1 {
  readonly version: 1
  readonly safeAnchor: Anchor
  readonly position: Vec3
  readonly yaw: number
  readonly openedChests: readonly string[]
  readonly visitedRegions: readonly string[]

  /** Unique, ordered decisions, discoveries and purchases after chapter one. */
  readonly campaign?: readonly string[]
  /** Seconds played in this file and UTC millisecond timestamp of its last save. */
  readonly played?: number
  readonly savedAt?: number
  readonly collection?: Collection
  /** Stable chapter action IDs in completion order. Older snapshots omit this. */
  readonly events?: readonly string[]
}
export type LoadResult =
  | { status: 'ok'; data: SnapshotV1 }
  | { status: 'empty' | 'invalid' | 'unavailable' | 'unsupported' }
export interface SaveStore {
  load(): LoadResult
  write(data: SnapshotV1): 'saved' | 'unavailable'
  clear(): void
}
