// Each stair faces the east-west road at z=0. Dimensions in metres.
export const garden = [
  { name: '听松亭', kind: 'kiosk', x: -24, z: -18, width: 9, steps: 8 },
  { name: '流云廊', kind: 'gallery', x: 24, z: -22, width: 17, steps: 10 },
  { name: '望岳阁', kind: 'tower', x: 0, z: -36, width: 13, steps: 16 },
  { name: '揽月台', kind: 'deck', x: 0, z: 32, width: 13, steps: 12 },
  { name: '西山廊', kind: 'gallery', x: -68, z: 30, width: 17, steps: 10 },
  { name: '东林亭', kind: 'kiosk', x: 68, z: 20, width: 9, steps: 8 },
] as const

export type Site = (typeof garden)[number]
export const depth = 9
export const rise = 0.15
export const tread = 0.6

export function reserved(x: number, z: number) {
  return garden.some((site) => {
    const dx = Math.abs(x - site.x)
    const distance = z * Math.sign(site.z)
    return (
      distance >= 0 &&
      distance <= Math.abs(site.z) + depth / 2 + 3 &&
      (dx < 5 || (distance > Math.abs(site.z) - 12 && dx < site.width / 2 + 3))
    )
  })
}
