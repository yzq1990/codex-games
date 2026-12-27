// All times are in seconds. A new run clears the last cast to null.
export function ready(last: number | null, now: number, cooldown: number): boolean {
  if (!Number.isFinite(now) || !Number.isFinite(cooldown) || cooldown < 0) {
    throw new RangeError('Expected a finite time and a non-negative finite cooldown');
  }
  if (last === null) return true;
  if (!Number.isFinite(last)) throw new RangeError('Expected a finite last cast time or null');
  return now >= last + cooldown;
}
