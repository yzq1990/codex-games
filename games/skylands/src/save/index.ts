import { validCollection } from '../../contracts/collection.ts'
import type { LoadResult, SaveStore, SnapshotV1 } from '../../contracts/save.ts'

// No binaries belong in a save. Bound work before parsing a file or a storage entry.
export const MAX_SAVE_CHARS = 256 * 1024
const reserved = new Set(['__proto__', 'constructor', 'prototype'])

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function id(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 128 &&
    /^[\p{L}\p{N}._:-]+$/u.test(value) &&
    !reserved.has(value)
  )
}

function ids(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.length <= 2048 && Array.from(value).every(id)
  )
}

// Anchor existence and collision checks belong to the active world on restore.
function snapshot(value: unknown): SnapshotV1 | undefined {
  if (!record(value) || value.version !== 1) return
  const {
    safeAnchor,
    position,
    yaw,
    openedChests,
    visitedRegions,
    events,
    campaign,
    played,
    savedAt,
    collection,
  } = value
  if (!record(safeAnchor) || !id(safeAnchor.id)) return
  const { layer } = safeAnchor
  if (layer !== 'sky' && layer !== 'surface' && layer !== 'depths') return
  if (
    !Array.isArray(position) ||
    position.length !== 3 ||
    !Array.from(position).every(Number.isFinite)
  )
    return
  if (typeof yaw !== 'number' || !Number.isFinite(yaw)) return
  if (!ids(openedChests) || !ids(visitedRegions)) return
  if (collection !== undefined && !validCollection(collection)) return
  if (events !== undefined && !ids(events)) return
  if (
    campaign !== undefined &&
    (!ids(campaign) || new Set(campaign).size !== campaign.length)
  )
    return
  if (
    played !== undefined &&
    (typeof played !== 'number' ||
      !Number.isFinite(played) ||
      played < 0 ||
      played > Number.MAX_SAFE_INTEGER)
  )
    return
  if (
    savedAt !== undefined &&
    (typeof savedAt !== 'number' ||
      !Number.isSafeInteger(savedAt) ||
      savedAt < 0 ||
      savedAt > 8.64e15)
  )
    return
  return {
    version: 1,
    ...(collection === undefined
      ? {}
      : {
          collection: {
            stones: collection.stones,
            shards: collection.shards,
            free: collection.free,
            levels: [...collection.levels],
            slots: [...collection.slots],
            pity: collection.pity.map((row) => [...row]),
          },
        }),
    safeAnchor: { layer, id: safeAnchor.id },
    position: [position[0], position[1], position[2]],
    yaw,
    openedChests: [...new Set(openedChests)],
    visitedRegions: [...new Set(visitedRegions)],
    // Replay order matters. The story decides which actions are valid.
    ...(events === undefined ? {} : { events: [...events] }),
    ...(campaign === undefined ? {} : { campaign: [...campaign] }),
    ...(played === undefined ? {} : { played }),
    ...(savedAt === undefined ? {} : { savedAt }),
  }
}

export function parseSave(raw: string | null): LoadResult {
  if (raw === null) return { status: 'empty' }
  if (typeof raw !== 'string' || raw.length > MAX_SAVE_CHARS)
    return { status: 'invalid' }
  try {
    const value: unknown = JSON.parse(raw, (key, v) => {
      if (reserved.has(key)) throw Error('非法字段')
      return v
    })
    if (
      record(value) &&
      typeof value.version === 'number' &&
      value.version !== 1
    )
      return { status: 'unsupported' }
    const data = snapshot(value)
    return data ? { status: 'ok', data } : { status: 'invalid' }
  } catch {
    return { status: 'invalid' }
  }
}

export function openSlot(slot: number, storage?: Storage) {
  if (!Number.isInteger(slot) || slot < 1 || slot > 3)
    throw new RangeError('存档槽位必须在 1 到 3 之间')
  // Leave the original key untouched so an old installation continues in slot 1.
  const key = slot === 1 ? 'skylands.save' : 'skylands.save.' + slot
  const previous = key + '.backup'
  // Reading localStorage itself may throw in a restricted browser context.
  const backend = () => storage ?? globalThis.localStorage
  const unreadable = Symbol()
  let observed: string | null | undefined | typeof unreadable
  function read(name: string): LoadResult {
    try {
      const raw = backend().getItem(name)
      if (name === key) observed = raw
      return parseSave(raw)
    } catch {
      // Never replace a previously unreadable file with a fresh session.
      if (name === key) observed = unreadable
      return { status: 'unavailable' }
    }
  }

  // Web Storage makes a single setItem atomic. Stage the backup first so
  // quota errors never destroy the playable file. Never remove before overwrite.
  function commit(
    action: 'write' | 'restart' | 'restore',
    input?: SnapshotV1,
  ): boolean {
    try {
      const store = backend()
      const raw = store.getItem(key)
      // A different window may have advanced this slot since we entered it.
      if (observed !== undefined && observed !== raw) return false
      const current = parseSave(raw)
      if (
        current.status === 'unsupported' ||
        (current.status === 'invalid' && action !== 'restore')
      )
        return false
      const saved = store.getItem(previous)
      const backup = parseSave(saved)
      if (backup.status === 'unsupported') return false
      let next: string | null
      if (action === 'restore') {
        if (backup.status !== 'ok') return false
        next = saved
      } else if (action === 'restart') {
        next = null
      } else {
        const data = snapshot(input)
        if (!data) return false
        next = JSON.stringify(data)
        if (next.length > MAX_SAVE_CHARS) return false
      }
      if (next === raw) {
        observed = raw
        return true
      }
      const rotate = current.status === 'ok' && raw !== null && saved !== raw
      if (rotate) store.setItem(previous, raw)
      try {
        if (store.getItem(key) !== raw) return false
        if (next === null) store.removeItem(key)
        else store.setItem(key, next)
      } catch {
        // Restore the previous backup when possible, unless another window wrote.
        if (
          rotate &&
          store.getItem(key) === raw &&
          store.getItem(previous) === raw
        ) {
          if (saved === null) store.removeItem(previous)
          else store.setItem(previous, saved)
        }
        return false
      }
      observed = next
      return true
    } catch {
      return false
    }
  }

  return {
    load: () => read(key),
    backup: () => read(previous),
    write: (data: SnapshotV1): 'saved' | 'unavailable' =>
      commit('write', data) ? 'saved' : 'unavailable',
    clear() {
      commit('restart')
    },
    restart: () => commit('restart'),
    restore: () => commit('restore'),
  }
}

export function createSaveStore(storage?: Storage): SaveStore {
  return openSlot(1, storage)
}
