// The caller supplies one uniform roll per draw and retains the result for reveal and play.
export function pick<T>(items: readonly T[], roll: number): T {
  if (!Array.isArray(items)) throw new TypeError("items must be an array");
  if (!items.length) throw new RangeError("items must not be empty");
  if (typeof roll !== "number") throw new TypeError("roll must be a number");
  if (!(roll >= 0 && roll < 1)) throw new RangeError("roll must be in [0, 1)");
  return items[Math.floor(roll * items.length)];
}
