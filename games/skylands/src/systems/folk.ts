import { act, type Life } from './life.ts'

export type Folk = {
  fish: number
  soup: number
  favor: number
  caught: number
  gifted: boolean
}
export type Trade = 'fish' | 'sell' | 'cook' | 'gift' | 'soup' | 'rest' | 'vegetables' | 'seeds'
export const folkPrefix = 'folk1:'
export function readFolk(history: readonly string[]): Folk {
  const value = history.find(id => id.startsWith(folkPrefix))?.slice(folkPrefix.length)
  const m = value?.match(/^(\d{1,10}):(\d{1,10}):(\d{1,9}):([0-3]):([01])$/)
  return m
    ? { fish: +m[1], soup: +m[2], favor: +m[3], caught: +m[4], gifted: !!+m[5] }
    : { fish: 0, soup: 0, favor: 0, caught: 0, gifted: false }
}
export function encodeFolk(f: Folk) {
  return folkPrefix + [f.fish, f.soup, f.favor, f.caught, +f.gifted].join(':')
}

// Both parts of an exchange are saved in the same slot write.
export function trade(life: Life, folk: Folk, action: Trade, price = {sell:12,soup:26,vegetables:30}) {
  const unchanged = { life, folk }
  switch (action) {
    case 'fish':
      if (folk.caught >= 3) return unchanged
      return { life, folk: { ...folk, fish: folk.fish + 1, caught: folk.caught + 1 } }
    case 'sell':
      if (!folk.fish) return unchanged
      return { life: { ...life, coins: life.coins + price.sell }, folk: { ...folk, fish: folk.fish - 1 } }
    case 'cook':
      if (!folk.fish || life.veg !== 2) return unchanged
      return { life: { ...life, veg: 0 }, folk: { ...folk, fish: folk.fish - 1, soup: folk.soup + 2 } }
    case 'gift':
      if (!folk.soup || folk.gifted) return unchanged
      return { life, folk: { ...folk, soup: folk.soup - 1, favor: folk.favor + 1, gifted: true } }
    case 'soup':
      if (!folk.soup) return unchanged
      return { life: { ...life, coins: life.coins + price.soup }, folk: { ...folk, soup: folk.soup - 1 } }
    case 'rest': {
      const morning = act(life, 'sleep')
      if (folk.gifted && !morning.seed && !morning.veg) morning.seed = true
      return { life: morning, folk: { ...folk, gifted: false, caught: 0 } }
    }
    case 'vegetables':
      return { life: act(life, 'sell',price.vegetables), folk }
    case 'seeds':
      return { life: act(life, 'seed'), folk }
  }
}

export const destinations = {
  river: { x: -34, z: -60, name: '望溪桥 · 垂钓', label: '等浮漂下沉，及时提竿' },
  kitchen: { x: -34, z: -12, name: '桂婶家的灶台', label: '一尾鱼、两筐菜煮两碗汤' },
  market: { x: -34, z: -49, name: '溪市 · 沈掌柜', label: '卖鱼、卖汤或买种' },
}
export type Place = keyof typeof destinations
export function stallAt(x: number, z: number, minutes: number, folk: Folk): Place | undefined {
  const near = (place: Place, r: number) =>
    Math.hypot(destinations[place].x - x, destinations[place].z - z) <= r
  if (near('kitchen', 2.7) || Math.hypot(x+36.8,z+12) <= 2.8) return 'kitchen'
  if (near('river', 3.4) || Math.hypot(x+30.6,z+60.6) <= 2.8) return 'river'
  if ((folk.fish || folk.soup) && minutes >= 360 && minutes < 1080 && near('market', 3.8))
    return 'market'
}
