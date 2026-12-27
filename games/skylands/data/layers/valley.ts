// Local metres. The river widens into a lake east of the settlement.
export function river(x: number) {
  const bend = Math.max(0, Math.abs(x + 44) - 13)
  const lake = Math.exp(-((x - 56) ** 2) / 550)
  const taper = Math.sqrt(
    Math.max(0, Math.min(1, (x + 108) / 6, (112 - x) / 9)),
  )
  return {
    z: -66 + Math.sin(bend * 0.085) * Math.min(6, bend * 0.17) - lake * 4,
    half: (4.5 + lake * 14 + Math.exp(-((x + 98) ** 2) / 80) * 5) * taper,
  }
}
export const valley = {
  axis: -34,
  streets: [-51, -81],
  riverStart: -108,
  riverEnd: 112,
  stairs: { start: -85, count: 200, rise: 0.12, tread: 0.26 },
  summit: { x: -34, z: -145, width: 25, depth: 16 },
}

export function villageReserve(x: number, z: number) {
  const r = river(x)
  return (
    (Math.abs(x - valley.axis) < 6 && z < 0) ||
    (x > -94 && x < 19 && z < -46 && z > -107) ||
    (x >= -112 && x <= 116 && Math.abs(z - r.z) < r.half + 4) ||
    z < -106 ||
    (Math.abs(x) > 103 && Math.abs(z) < 87)
  )
}
