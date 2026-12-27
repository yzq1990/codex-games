import { court } from '../layers/court.ts'
import { world } from '../layers/index.ts'
import type { LayerId } from '../../contracts/world.ts'

export type Site = {
  id: string
  name: string
  layer: LayerId
  x: number
  z: number
  kind: string
  detail: string
  y?: number
}
const halls = [
  ['grove', '讨伐黑风寨'],
  ['cards', '选购兵器'],
  ['forge', '淬火磨剑'],
  ['oracle', '校勘农书'],
  ['crane', '捎信上山'],
  ['phoenix', '礼俗问答'],
  ['moonHall', '夜间采药'],
  ['star', '白昼测影'],
  ['north', '交回四份记录'],
]
export const sites: Site[] = [
  {
    id: 'main',
    name: court.main.name,
    x: court.x,
    z: court.main.z,
    kind: 'shrine',
    layer: 'sky',
    detail: '领取巡访文书',
  },
  ...court.wings.map((h, i) => ({
    id: halls[i][0],
    name: h.name,
    x: court.x + h.x,
    z: h.z,
    layer: 'sky' as const,
    kind: 'shrine',
    detail: halls[i][1],
  })),
  {
    id: 'trader',
    kind: 'trader',
    name: '杂货商 · 钱婆婆',
    layer: 'surface',
    x: -27,
    z: -51,
    detail: '铜钱换碎银',
  },
  {
    id: 'smith',
    kind: 'smith',
    name: '铁匠 · 石九',
    layer: 'surface',
    x: -47,
    z: -52,
    detail: '委托 · 失温的炉火',
  },
  {
    id: 'healer',
    kind: 'healer',
    name: '药师 · 青禾',
    layer: 'surface',
    x: -21,
    z: -52,
    detail: '调制护心散',
  },
  {
    id: 'child',
    kind: 'child',
    name: '阿灯',
    layer: 'surface',
    x: -36,
    z: -81,
    detail: '委托 · 桥头的灯',
  },
  {
    id: 'master',
    kind: 'master',
    name: '云松观 · 玄素',
    layer: 'surface',
    x: -34,
    z: -144,
    y: 24,
    detail: '拜师学拳',
  },
  {
    id: 'miner',
    kind: 'miner',
    name: '矿师 · 钟叔',
    layer: 'depths',
    x: -22,
    z: -1.6,
    detail: '借矿镐、打听遗迹',
  },
  {
    id: 'vein1',
    kind: 'vein',
    name: '赤铜脉',
    layer: 'depths',
    x: -14,
    z: -14,
    detail: '采集赤铜',
  },
  {
    id: 'vein2',
    kind: 'vein',
    name: '寒铁脉',
    layer: 'depths',
    x: 14,
    z: -14,
    detail: '采集寒铁',
  },
  {
    id: 'ruin',
    kind: 'ruin',
    name: '回声石门',
    layer: 'depths',
    x: 0,
    z: -25,
    detail: '辨认碑文、解开石门',
  },
  {
    id: 'cave',
    kind: 'cave',
    name: '石门后的洞窟',
    layer: 'depths',
    x: 0,
    z: -44,
    detail: '寻找长明灯芯',
  },
]
export const routes = [
  ['sky', 'camp', '西岭驿'],
  ['sky', 'ridge', '石梁岭'],
  ['sky', 'updraftLanding', '山道关口'],
  ['surface', 'meadow', '溪水村口'],
  ['surface', 'market', '县集收菜摊'],
  ['surface', 'summit', '云松观'],
  ['surface', 'trail', '东山道口'],
  ['depths', 'grotto', '地下矿道'],
].map(([key, id, name]) => {
  const layer = key as LayerId
  const [x, y, z] = world.layers[layer].anchors[id]
  return { layer, id, name, x, y, z }
})
