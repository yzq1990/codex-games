import { islands, world } from '../../data/layers/index.ts'
import type { LayerId } from '../../contracts/world.ts'
import type { MarkerKind } from '../art/quest.ts'

export interface Target {
  id: string
  kind: MarkerKind
  name: string
  layer: LayerId
  x: number
  z: number
}

const east = islands[2]
const landing = world.layers.sky.anchors.updraftLanding

export const targets: Target[] = [
  {
    id: 'elder',
    kind: 'elder',
    layer:'surface',x:-35.4,z:-1.3,name:'驿丞周伯'
  },
  {id:'jade1',kind:'jade',layer:'surface',x:-22,z:0,name:'破车旁的货签'},
  {id:'jade2',kind:'jade',layer:'surface',x:0,z:0,name:'路中的货签'},
  {id:'jade3',kind:'jade',layer:'surface',x:22,z:0,name:'沾泥的货签'},
  {
    id: 'villager',
    kind: 'villager',
    layer: 'surface',
    x: 34,
    z: -1.4,
    name: '采药人阿芷',
  },
  {
    id: 'herb1',
    kind: 'herb',
    layer: 'surface',
    x: -16,
    z: 1,
    name: '西林止血草',
  },
  {
    id: 'herb2',
    kind: 'herb',
    layer: 'surface',
    x: 16,
    z: -1,
    name: '东林止血草',
  },
  {
    id: 'tablet',
    kind: 'tablet',
    layer: 'depths',
    x: -29,
    z: -1.4,
    name: '矿场路牌',
  },
  { id: 'ore1', kind: 'ore', layer: 'depths', x: -15, z: -1, name: '仓库出货账页' },
  { id: 'ore2', kind: 'ore', layer: 'depths', x: 0, z: 1, name: '山寨收货账页' },
  {
    id: 'altar',
    kind: 'altar',
    layer: 'depths',
    x: 16,
    z: 0,
    name: '矿场暗柜',
  },
  {
    id: 'seal',
    kind: 'seal',
    layer: 'sky',
    x: landing[0],
    z: landing[2] - 1.65,
    name: '京东关巡检',
  },
  {
    id: 'letter',
    kind: 'chest',
    layer: 'surface',
    x: 0,
    z: -10,
    name: '遗失的药箱',
  },
  {
    id: 'thanks',
    kind: 'villager',
    layer: 'surface',
    x: 34,
    z: -1.4,
    name: '采药人阿芷',
  },
  {
    id: 'wind',
    kind: 'chest',
    layer: 'sky',
    x: east[0],
    z: east[2] + 16,
    name: '关外行囊',
  },
  { id: 'moon', kind: 'chest', layer: 'depths', x: 0, z: 14, name: '矿工遗箱' },
]

export const quests = [
  { title:'初入江湖', goal:'与西驿的驿丞周伯交谈',ids:['elder'],xp:100 },
  { title:'失踪的商队',goal:'沿官道向东查找三枚货签',ids:['jade1','jade2','jade3'],xp:150 },
  { title:'目击者',goal:'向东口的采药人阿芷打听车队下落',ids:['villager'],xp:100 },
  { title:'救人要紧',goal:'沿官道向西采两株止血草',ids:['herb1','herb2'],xp:150 },
  { title:'矿场寻踪',goal:'从县东矿口进入，查看矿工留下的路牌',ids:['tablet'],xp:100 },
  { title:'密账疑云',goal:'找齐两张账页，打开矿场暗柜',ids:['ore1','ore2','altar'],xp:300 },
  { title:'京关递状',goal:'经西驿西侧山道入京，向京东关巡检呈交证据',ids:['seal'],xp:100 },
]
export const inscription='押车人藏在北巷。账柜左扣有一道刀痕，先左后右，切勿硬撬。'
export const dialogue: Record<string,[string,string]>={
 elder:['昨夜，往京城送赈粮的车队没来换马。天亮才有一匹空鞍的马跑回驿里。你熟悉这条路，能沿官道向东找找货签吗？','接下委托'],
 villager:['这三枚货签上都有县仓的印！我见几个伤员逃进东山矿场，怕是有人劫了粮车。你往西找两株止血草带去，我去报官。路北有我落下的药箱，也劳你留心。','记下线索'],
 tablet:[inscription,'抄下暗记'],
 altar:['你替车夫包扎了伤口。他指认两张账页上的私印，指给你看藏有原始运单的暗柜。你先动哪一边？','先拨左扣'],
 seal:['巡检核对了货签和运单。县仓管事私换赈粮，又买通黑风寨截车灭口。押车人已经获救。这是入宫腰牌，带上案卷，去西面的皇城请旨追赃。','呈交货签，领取腰牌'],
 thanks:['正是这只药箱！师父手写的药方还在。收下这几钱碎银吧。','归还药箱']
}

// Only valid actions become part of the canonical history. Replay derives
// inventory and progression together so reloading cannot duplicate rewards.
export function progress(history: readonly string[]) {
  const events: string[] = []
  const bag: Record<string, number> = {}
  let stage = 0,
    xp = 0
  const add = (item: string, n = 1) => {
    bag[item] = (bag[item] ?? 0) + n
    if (!bag[item]) delete bag[item]
  }
  function available() {
    const ids = (quests[stage]?.ids ?? []).filter((id) => !events.includes(id))
    if (ids.includes('ore1') || ids.includes('ore2'))
      ids.splice(ids.indexOf('altar'), 1)
    if (stage >= 3 && !events.includes('thanks'))
      ids.push(events.includes('letter') ? 'thanks' : 'letter')
    if (stage === 7)
      for (const id of ['wind', 'moon']) if (!events.includes(id)) ids.push(id)
    return ids
  }
  for (const id of history) {
    if (!available().includes(id)) continue
    events.push(id)
    if (id.startsWith('jade')) add('货签')
    if (id.startsWith('ore')) add('账页')
    if (id.startsWith('herb')) add('止血草')
    if (id === 'letter') add('药箱')
    if (id === 'thanks') {
      add('药箱', -1)
      add('碎银', 8)
    }
    if (id === 'wind' || id === 'moon') {
      add('碎银', 10)
      add('铜钱', 100)
    }
    if (id === 'altar') {
      add('止血草', -2)
      add('账页', -2)
    }
    if (id === 'seal') add('货签', -3)
    const quest = quests[stage]
    if (quest && quest.ids.every((step) => events.includes(step))) {
      xp += quest.xp
      add('铜钱', 20 * (stage + 1))
      stage++
    }
  }
  const active = available()
  return {
    stage,
    xp,
    events,
    bag,
    level: 1 + Math.floor(xp / 100),
    realm: stage === 7 ? '义士' : '乡民',
    active: targets.filter((t) => active.includes(t.id)),
  }
}
export type Progress = ReturnType<typeof progress>
