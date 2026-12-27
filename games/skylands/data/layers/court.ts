import { islands } from './index.ts'

// Local origin on the bridge axis at camp. All dimensions are metres.
export const court = {
  x: islands[0][0],
  z: -45,
  width: 100,
  depth: 80,
  main: { name: '大朝殿', x: 0, z: -35, width: 31, depth: 26 },
  wings: [
    ['演武场', '皇家库房'],
    ['兵器坊', '藏书阁'],
    ['驿馆', '礼部'],
    ['太医院', '司天监'],
  ]
    .flatMap(([west, east], row) =>
      [west, east].map((name, index) => ({
        name,
        x: index === 0 ? -34 : 34,
        z: -16 - row * 19,
        width: row === 1 ? 19 : 16,
        depth: 13,
        tier: row === 1 ? 2 : 1,
      })),
    )
    .concat({ name: '御书房', x: 0, z: -73, width: 22, depth: 15, tier: 2 }),
}
export function inCourt(x: number, z: number, padding = 0) {
  return (
    Math.abs(x - court.x) <= court.width / 2 + padding &&
    Math.abs(z - court.z) <= court.depth / 2 + padding
  )
}
