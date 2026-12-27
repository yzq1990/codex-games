import { limits, type Collection } from '../../contracts/collection.ts'
export type { Collection }
export const pools = ['兵刃', '武学', '随行']
export const qualities = ['粗制', '常制', '精制', '上乘', '名家', '传世']
const names = [
  '松纹剑 逐风刃 碧溪剑 听雨刃 寒星剑 追云刃 金阙剑 疾雷刃 赤霄剑 破晓刃 天河剑 无影刃',
  '扫叶式 调息法 拦江式 养息功 分浪式 归燕步 连环刀 清心篇 回马枪 游龙步 破阵刀 行军诀',
  '黄猎犬 灰信鸽 黑背犬 白信鸽 斑猎犬 雨点鸽 细猎犬 青颈鸽 虎斑犬 皂羽鸽 山猎犬 金眼鸽',
]
export const catalog = names.flatMap((s, pool) =>
  s
    .split(' ')
    .map((name, i) => ({
      name,
      id: pool * 12 + i,
      pool,
      rank: Math.floor(i / 2),
    })),
)
export function fresh(stones = 0): Collection {
  return {
    stones,
    shards: 0,
    free: true,
    levels: Array(36).fill(0),
    slots: [-1, -1, -1],
    pity: pools.map(() => [0, 0, 0]),
  }
}
const prices = [60,120,200,320,480,720]
export function price(id:number) {
 if(!Number.isInteger(id)||!catalog[id])throw Error('没有这件货物')
 return prices[catalog[id].rank]
}

export function purchase(c:Collection, id:number) {
 if(id===-1){
  if(!c.free)throw Error('行装已领过')
  c.free=false
  for(const [index,item] of [0,12,24].entries()){
   c.levels[item]=Math.max(1,c.levels[item])
   if(c.slots[index]===-1)c.slots[index]=item
  }
  c.shards+=4
  return
 }
 const cost=id===-2?60:price(id)
 if(c.levels[id])throw Error('已持有，请到背包装备或强化')
 if(c.stones<cost)throw Error('碎银不足，可前往黑风寨获赏')
 c.stones-=cost
 if(id===-2)c.shards+=4
 else c.levels[id]=1
}

// Historical simulation API. No random purchases are exposed in the shop.
export function draw(
  c: Collection,
  pool: number,
  count: number,
  random = Math.random,
) {
  if (!Number.isInteger(pool) || !pools[pool] || ![1, 10].includes(count))
    throw Error('无效的旧版请求')
  const cost = count === 1 ? 100 : c.free ? 0 : 900
  if (c.stones < cost) throw Error('碎银不足，可前往黑风寨获赏')
  const result: number[] = []
  c.stones -= cost
  if (count === 10) c.free = false
  const pity = c.pity[pool]
  for (let i = 0; i < count; i++) {
    const roll = random() * 1000
    let rank = [450, 750, 910, 980, 998, 1000].findIndex((v) => roll < v)
    for (let j = 0; j < limits.length; j++)
      if (pity[j] + 1 >= limits[j]) rank = Math.max(rank, 3 + j)
    for (let j = 0; j < 3; j++) pity[j] = rank >= j + 3 ? 0 : pity[j] + 1
    const id = pool * 12 + rank * 2 + Math.floor(random() * 2)
    if (c.levels[id]) c.shards += [1, 2, 3, 5, 8, 12][rank]
    else c.levels[id] = 1
    result.push(id)
  }
  return result
}
export function equip(c: Collection, id: number) {
  if (!c.levels[id]) throw Error('尚未获得')
  c.slots[catalog[id].pool] = id
}
export function upgrade(c: Collection, id: number) {
  const level = c.levels[id]
  if (!level || level >= 5) throw Error('未持有或已满级')
  if (c.shards < level * 2) throw Error('精铁不足，可前往兵器坊购买')
  c.shards -= level * 2
  c.levels[id]++
}
const labels = [
  '普攻伤害',
  '攻击速度',
  '横扫伤害',
  '每秒恢复体力',
  '每三剑追加伤害',
  '生命上限',
]
function value(id: number, level: number) {
  const index = catalog[id].pool * 2 + (id % 2)
  const power = catalog[id].rank + level
  return { index, amount: power * [1, 3, 4, 1, 4, 7][index] }
}
export function bonus(id: number, level: number) {
  const { index, amount } = value(id, Math.max(1, level))
  if (index === 3) return `每秒恢复体力 +${amount} · 横扫冷却 −${cooldownReduction(amount)}%`
  return labels[index] + ' +' + amount + (index === 1 ? '%' : '')
}
export function bonuses(c: Collection) {
  const stats = [0, 0, 0, 0, 0, 0]
  for (const id of c.slots)
    if (id >= 0) {
      const { index, amount } = value(id, c.levels[id])
      stats[index] = amount
    }
  const [attack, haste, burst, regen, fox, life] = stats
  return { attack, haste, burst, regen, fox, life }
}

export function cooldownReduction(regen: number) {
  return regen * 4
}

// Each pair in a rank has the same scaling within its own effect family.
export const styles = [
  { name: '连斩', prefer: [1, 0, 0] },
  { name: '续航', prefer: [0, 1, 1] },
]
export function recommend(c: Collection, style: number) {
  return styles[style].prefer.map((family, pool) => {
    const score = (id: number) => catalog[id].rank + c.levels[id]
    return catalog
      .filter(item => item.pool === pool && c.levels[item.id])
      .map(item => item.id)
      .sort((a, b) =>
        Number(b % 2 === family) - Number(a % 2 === family) ||
        score(b) - score(a) ||
        Number(b === c.slots[pool]) - Number(a === c.slots[pool])
      )[0] ?? -1
  })
}
