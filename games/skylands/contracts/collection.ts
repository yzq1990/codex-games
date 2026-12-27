// Stable item IDs: three pools of twelve. Append-only within each save version.
export type Collection = {
  stones: number
  shards: number
  free: boolean
  levels: number[]
  slots: number[]
  pity: number[][]
}
export const limits = [10, 50, 100]
export function validCollection(value: unknown): value is Collection {
  if (!value || typeof value !== 'object') return false
  const c = value as Collection
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0
  const list = (
    v: unknown,
    n: number,
    valid: (x: number, i: number) => boolean,
  ) => Array.isArray(v) && v.length === n && Array.from(v).every(valid)
  return (
    typeof c.free === 'boolean' &&
    nat(c.stones) &&
    nat(c.shards) &&
    list(c.levels, 36, (n) => nat(n) && n <= 5) &&
    list(
      c.slots,
      3,
      (id, pool) =>
        id === -1 ||
        (nat(id) && Math.floor(id / 12) === pool && c.levels[id] > 0),
    ) &&
    Array.isArray(c.pity) &&
    c.pity.length === 3 &&
    Array.from(c.pity).every((row) =>
      list(
        row,
        3,
        (n, i) => nat(n) && n < limits[i] && (!i || n >= row[i - 1]),
      ),
    )
  )
}
