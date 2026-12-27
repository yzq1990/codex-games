import { climate } from '../effects/weather.ts'

// Stocks count trade lots (two baskets of greens or two portions of millet).
// A watered crop keeps its bonus even if harvested on a later day.
export const marketPrefix = 'market1:'
const capacity = { vegetables: 3, sell: 3, soup: 3, egg: 6, grain: 8, seeds: 1, bonus: 1 }
export type Market = typeof capacity
const keys = Object.keys(capacity) as (keyof Market)[]
export function readMarket(history: readonly string[]): Market {
  const raw = history.find(s => s.startsWith(marketPrefix))?.slice(marketPrefix.length)
  if (raw && /^\d(:\d){6}$/.test(raw)) {
    const parts = raw.split(':').map(Number)
    if (keys.every((k,i) => parts[i] <= capacity[k]))
      return Object.fromEntries(keys.map((k,i) => [k,parts[i]])) as Market
  }
  return {vegetables:0, sell:0, soup:0, egg:1, grain:3, seeds:1, bonus:0}
}
export function encodeMarket(m: Market) {
  return marketPrefix + keys.map(k => m[k]).join(':')
}
export function prices(m: Market, minute: number) {
  const rain = climate(Math.floor(minute),'surface').weather === '雨'
  return {
    rain,
    vegetables:30 - 2*m.vegetables,
    sell:12 - m.sell - Number(rain),
    soup:26 - 2*m.soup + (rain ? 4 : 0),
    egg:(m.egg===0 ? 2 : m.egg>1 ? -2 : 0) - Number(rain),
    grain:(m.grain<3 ? 2 : m.grain>4 ? -2 : 0) + Number(rain),
  }
}
export function room(m:Market, item:keyof Market) {
  return capacity[item]-m[item]
}
// Only commit this candidate alongside an accepted player transaction.
export function supply(m:Market, action:string, minute:number, delivered:boolean):Market | undefined {
  switch (action) {
    case 'sleep':
    case 'rest':
      // Player deliveries already entered the ledger. Otherwise the neighbor
      // brings two lots at close. Households consume one lot of greens.
      return {...m, vegetables:Math.min(2,Math.max(0,m.vegetables+(delivered?0:2)-1)),
        sell:Math.max(0,m.sell-2), soup:Math.max(0,m.soup-2),
        grain:Math.max(0,m.grain-2)+2, egg:Math.max(0,m.egg-2)+1, seeds:1}
    case 'buy': return m.grain ? {...m,grain:m.grain-1} : undefined
    case 'seed':
    case 'seeds': return m.seeds ? {...m,seeds:0} : undefined
    case 'water': return {...m,bonus:Number(prices(m,minute).rain)}
    case 'sow':
    case 'reap': return {...m,bonus:0}
    case 'sell':
    case 'vegetables':
    case 'soup':
    case 'egg':
    case 'grain':
      return room(m,action) ? {...m,[action]:m[action]+1} : undefined
    default: return m
  }
}
