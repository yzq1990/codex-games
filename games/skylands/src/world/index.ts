import type { Portal, RegionLease, WorldLoader } from '../../contracts/world.ts'

/** commit must publish synchronously and leave the previous scene intact if it throws. */
export function createJourney(
  initial: RegionLease,
  loader: WorldLoader,
  validate: (candidate: RegionLease) => boolean,
  commit: (candidate: RegionLease) => void,
  transit?: (from: RegionLease, to: RegionLease, signal: AbortSignal) => Promise<void>,
) {
  let active = initial
  let pending: AbortController | undefined
  let disposed = false

  async function travel(portal: Portal): Promise<boolean> {
    if (disposed || pending || portal.from.layer !== active.layer) return false
    pending = new AbortController()
    const previous = active
    let candidate: RegionLease | undefined
    try {
      candidate = await loader.prepare(portal.to, pending.signal)
      if (disposed || candidate === previous || candidate.layer !== portal.to.layer) return false
      if (!validate(candidate) || disposed) return false
      if (transit && portal.mode !== 'cave') {
        await transit(previous, candidate, pending.signal)
        if (disposed || !validate(candidate)) return false
      }
      commit(candidate)
      if (disposed) return false
      active = candidate
      return true
    } catch {
      return false
    } finally {
      // Retire only the unpublished lease, including a late result after cancellation.
      try {
        if (active !== previous) previous.dispose()
        else if (candidate !== previous) candidate?.dispose()
      } finally {
        pending = undefined
      }
    }
  }

  return {
    get active() { return active },
    travel,
    dispose() {
      if (disposed) return
      disposed = true
      pending?.abort()
      active.dispose()
    },
  }
}
