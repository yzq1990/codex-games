import { destinations } from './folk.ts'
import { yardPlaces } from './yard.ts'
import { sites, routes } from '../../data/entities/field.ts'
import { names } from '../core/map.ts'
import { garden } from '../../data/layers/garden.ts'
import { world, islands } from '../../data/layers/index.ts'

export const stops = Object.entries({
  ...yardPlaces,
  river: destinations.river,
  kitchen: destinations.kitchen,
}).map(([id, p]) => ({ ...p, id, layer: 'surface' as const }))

const short: Record<string, string> = {
  meadow: '村口',
  market: '收菜摊',
  mill: '石磨坊',
  yard: '小院',
  stall: '南市',
  river: '望溪桥',
  kitchen: '灶台',
  smith: '铁匠',
  trader: '杂货',
  healer: '药师',
  master: '云松观',
  miner: '矿师',
  cave: '洞窟',
  grotto: '矿道口',
}
const gates = world.portals.map(({ from, to }) => {
  const [x, , z] = world.layers[from.layer].anchors[from.id]
  return { id: from.id, x, z, layer: from.layer, name: names[to.layer] }
})
// Adjacent wayposts share the summit and the two eastern gate labels.
export const marks = [...gates, ...sites, ...stops, ...routes]
  .filter((p) => !['summit', 'trail', 'updraftLanding'].includes(p.id))
  .map((p) => ({
    ...p,
    label: short[p.id] ?? p.name,
    gate: gates.some((g) => g.id === p.id),
  }))

export const localMarks = [
  ...marks,
  ...garden.map((p) => ({
    ...p,
    id: p.kind,
    layer: 'surface' as const,
    label: p.name,
    gate: false,
  })),
  ...islands
    .slice(1)
    .map(([x], i) => ({
      id: 'bridge' + i,
      layer: 'sky' as const,
      x: (x + islands[i][0]) / 2,
      z: 0,
      label: i ? '东石桥' : '西石桥',
      gate: false,
    })),
]

// Label centres in the 520×380 atlas. Leader lines keep dense stops selectable.
const labels: Record<string, [number, number]> = {
  master: [195, 30],
  child: [135, 129],
  river: [271, 177],
  smith: [62, 187],
  trader: [273, 211],
  healer: [355, 181],
  market: [92, 224],
  stall: [266, 244],
  mill: [112, 259],
  yard: [261, 278],
  kitchen: [128, 292],
  meadow: [199, 348],
  updraft: [75, 338],
  caveMouth: [365, 335],
  miner: [95, 258],
  grotto: [72, 326],
  exit: [452, 324],
  ruin: [345, 163],
  vein1: [122, 217],
  vein2: [402, 217],
  cave: [338, 55],
}
export function atlasLabels(
  layer: keyof typeof world.layers,
  wide: boolean,
  open: boolean,
  u: (x: number) => number,
  v: (z: number) => number,
  pin?: string,
) {
  return marks
    .filter(
      (p) =>
        p.layer === layer &&
        (p.id !== 'cave' || open) &&
        (layer !== 'sky' ||
          (wide
            ? ['camp', 'ridge', 'drop'].includes(p.id)
            : !['ridge', 'drop'].includes(p.id))),
    )
    .map((p) => {
      const x = u(p.x),
        y = v(p.z)
      const [a, b] = labels[p.id] ?? [
        x,
        y + (p.id === 'camp' || p.id === 'drop' ? 28 : -22),
      ]
      const w = p.label.length * 8 + 9
      const color = pin === p.id ? '#ff9968' : p.gate ? '#ffcf72' : '#ffe4ae'
      const attr = p.gate ? '' : `data-track="${p.id}"`
      return `<g ${attr}><title>${p.name}</title>
        <path d="M${x} ${y}L${a} ${b}" stroke="${color}" stroke-width="1.6"/>
        <rect x="${x - 5}" y="${y - 5}" width="10" height="10" rx="${p.gate ? 0 : 5}" fill="${color}" stroke="#102b2f"/>
        <rect x="${a - w}" y="${b - 12}" width="${w * 2}" height="24" rx="5" fill="#122f32" stroke="${color}"/>
        <text x="${a}" y="${b + 6}" font-size="16" fill="${color}" text-anchor="middle">${p.label}</text></g>`
    })
    .join('')
}
