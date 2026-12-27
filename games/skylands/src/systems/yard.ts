// A single bounded campaign row. Net excludes other livelihoods and quest rewards.
export type Yard = {
  grain: number
  crop: 0 | 1 | 2 | 3
  fed: boolean
  duck: boolean
  house: boolean
  nest: number
  eggs: number
  sales: number
  orders: number
  net: number
  ties: number[]
  meal: 0 | 1 | 2 // available, packed, delivered today
}
export type Work =
  | 'sow' | 'water' | 'reap' | 'feed' | 'collect' | 'rest'
  | 'bake' | 'deliver' | 'duck' | 'house' | 'buy' | 'egg' | 'grain'

export const yardPrefix = 'yard1:'
export function encodeYard(y: Yard) {
  return yardPrefix + [y.grain, y.crop, +y.fed, +y.duck, +y.house,
    y.nest, y.eggs, y.sales, y.orders, y.net, y.ties.join(''), y.meal].join(':')
}

export function readYard(history: readonly string[]): Yard {
  const raw = history.find(row => row.startsWith(yardPrefix))?.slice(yardPrefix.length)
  const m = raw?.match(/^(\d{1,11}):([0-3]):([01]):([01]):([01]):(\d{1,10}):(\d{1,10}):([0-5]):(\d{1,10}):(-?\d{1,12})(?::([0-3]{6})(?::([012]))?)?$/)
  if (!m || (+m[8] > 3 && !+m[5])) {
    return {grain:3, crop:0, fed:false, duck:false, house:false, nest:0, eggs:0, sales:0, orders:0, net:0, meal:0, ties:[0,0,0,0,0,0]}
  }
  return {grain:+m[1], crop:+m[2] as Yard['crop'], fed:!!+m[3], duck:!!+m[4],
    house:!!+m[5], nest:+m[6], eggs:+m[7], sales:+m[8], orders:+m[9], net:+m[10], meal:Number(m[12] ?? 0) as Yard['meal'], ties:Array.from(m[11] ?? '000000', Number)}
}

export const yardPlaces = {
  mill: { x:-34, z:-28, radius:3, name:'溪头村 · 石磨坊', label:'磨谷摊蛋饼，送往南市' },
  yard: { x:-34, z:-18, name:'溪头村 · 农家小院', label:'种谷、养禽、安家' },
  stall: { x:-34, z:-39, name:'县门外 · 自家摊位', label:'摆摊卖谷和蛋' },
}
export function yardAt(x:number, z:number) {
  const {x:mx,z:mz,radius} = yardPlaces.mill
  if (Math.hypot(x-mx,z-mz) < radius) return 'mill'
  if (Math.hypot(x+34,z+18) < 3 || Math.hypot(x+30,z+18.8) < 3.6) return 'yard'
  if (Math.hypot(x+34,z+39) < 3.3 || Math.hypot(x+37.7,z+39) < 3) return 'stall'
}
export const isOpen = (minute:number) => minute >= 360 && minute < 1080

// Reloading or reopening the stall cannot reroll the customer's preference.
// Stable order: saves and the market's customer models use these indices.
export const customers = [
  ['米铺田叔','grain','正缺谷子熬早粥，给我称两份。','上回的谷子熬出了米油，再给我称两份。'],
  ['面摊孙嫂','egg','给我一枚鲜蛋，客人等着吃汤面呢。','上回那碗卧蛋面，客人今天又来点了！'],
  ['船家老许','grain','明早开船，得备两份谷子当口粮。','上回那袋谷子，一路吃到了府城。'],
  ['茶坊柳娘','egg','茶客爱吃卤蛋，匀我一枚吧。','你家的蛋煨上半日，最能吃进茶香。'],
  ['糕点师傅','egg','新蒸一笼蛋糕，正少一枚蛋。','上回的蛋打得蓬松，糕刚出笼就卖光了。'],
  ['养鸽人周伯','grain','雏鸽学飞了，买两份谷子犒劳它们。','鸽子认得你家的谷子，一撒就飞回来了。'],
] as const
const thanks = [
  '这饼蘸着米汤，正好垫垫肚子。','这一锅面还没卖完，多亏你送饭来。',
  '饼包得严实，带上船正合适。','配一盏新茶，我也能歇一歇了。',
  '火候好，饼边焦香，里头还嫩。','我留一点饼屑，回去哄鸽子。',
]
export const grainCost = 16
export function quote(y:Yard, day:number, favor:number, delta: {egg:number;grain:number;rain?:boolean} = {egg:0,grain:0}) {
  const index = (day - 1 + y.sales) % customers.length
  const [customer,wants,first,again] = customers[index]
  const visits = y.ties[index]
  const line = visits ? again : first
  const extra = (favor >= 2 ? 2 : 0) + (y.orders >= 3 ? 1 : 0)
  return { customer, thanks:thanks[index], wants, visits, line, index, limit: y.house ? 5 : 3,
    meal: 30 + visits * 2 + (delta.rain ? 4 : 0),
    egg: 10 + delta.egg + extra + (wants === 'egg' ? 5 : 0),
    grain: 6 + delta.grain + extra + (wants === 'grain' ? 4 : 0) }
}

export function work(y:Yard, action:Work, coins:number, day:number, favor:number, delta: {egg:number;grain:number;rain?:boolean} = {egg:0,grain:0}, bonus = 0) {
  const unchanged = {yard:y,cost:0}
  function change(patch:Partial<Yard>, cost=0) {
    if (cost > 0 && coins < cost) return unchanged
    const yard = {...y,...patch, net:y.net-cost}
    // Reject overflow before it can produce an unreadable yard1 row.
    if (Math.abs(yard.net) >= 1e12 || yard.grain >= 1e11 ||
        Math.max(yard.eggs,yard.nest,yard.orders) >= 1e10) return unchanged
    return {yard,cost}
  }
  switch (action) {
    case 'sow':
      return y.crop || !y.grain ? unchanged : change({grain:y.grain-1,crop:1})
    case 'water':
      return y.crop === 1 ? change({crop:2}) : unchanged
    case 'reap':
      return y.crop === 3 ? change({grain:y.grain+(y.house?7:5)+bonus,crop:0}) : unchanged
    case 'feed': {
      const ration = y.duck ? 2 : 1
      return y.fed || y.grain < ration ? unchanged : change({grain:y.grain-ration,fed:true})
    }
    case 'collect':
      return y.nest ? change({eggs:y.eggs+y.nest,nest:0}) : unchanged
    case 'buy':
      return change({grain:y.grain+2},grainCost)
    case 'duck':
      return y.duck || y.fed ? unchanged : change({duck:true},24)
    case 'house':
      return y.house ? unchanged : change({house:true},100)
    case 'rest':
      return change({crop:y.crop===2?3:y.crop,fed:false,sales:0,meal:y.meal===1?1:0,
        nest:y.nest+(y.fed?(y.duck?3:1):0)})
    case 'bake':
      return y.meal || y.grain < 2 || !y.eggs ? unchanged :
        change({grain:y.grain-2, eggs:y.eggs-1, meal:1})
    case 'deliver': {
      const q = quote(y,day,favor,delta)
      if (y.meal !== 1 || y.sales >= q.limit) return unchanged
      const ties = [...y.ties]
      ties[q.index] = Math.min(3, q.visits+1)
      return change({meal:2, sales:y.sales+1, ties}, -q.meal)
    }
    case 'egg':
    case 'grain': {
      const q = quote(y,day,favor,delta)
      if (y.sales>=q.limit || (action==='egg' ? !y.eggs : y.grain<2)) return unchanged
      const ties = [...y.ties]
      if (action === q.wants) ties[q.index] = Math.min(3, q.visits+1)
      return change({ties, eggs:y.eggs-Number(action==='egg'),grain:y.grain-(action==='grain'?2:0),
        sales:y.sales+1, orders:y.orders+Number(action===q.wants)}, -q[action])
    }
  }
}
