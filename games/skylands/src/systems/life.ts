// One bounded campaign entry per slot. Other campaign flags stay with the field.
export type Life = {
  day: number
  veg: number
  coins: number
  seed: boolean
  harvested: boolean
  sold: number
  delivered: boolean
  yesterday: 'none' | 'player' | 'neighbor'
}
export type Chore = 'harvest' | 'sell' | 'seed' | 'sleep'
export const prefix = 'life1:'
export function encodeLife(s: Life) {
  return prefix + [s.day, s.veg, s.coins, +s.seed, +s.harvested, s.sold,
    +s.delivered, s.yesterday].join(':')
}
export function readLife(history: readonly string[]): Life {
  const raw = history.find(f => f.startsWith(prefix))?.slice(prefix.length)
  const m = raw?.match(/^([1-9]\d{0,8}):(0|2):(\d{1,11}):([01]):([01]):(\d{1,9}):([01]):(none|player|neighbor)$/)
  if (!m) return { day: 1, veg: 0, coins: 0, seed: true, harvested: false,
    sold: 0, delivered: false, yesterday: 'none' }
  return { day: +m[1], veg: +m[2], coins: +m[3], seed: !!+m[4],
    harvested: !!+m[5], sold: +m[6], delivered: !!+m[7], yesterday: m[8] as Life['yesterday'] }
}
export function act(s: Life, action: Chore, price = 30): Life {
  switch (action) {
    case 'harvest':
      if (!s.seed || s.harvested || s.veg) return s
      return { ...s, veg: 2, seed: false, harvested: true }
    case 'sell':
      if (s.veg !== 2 || s.delivered) return s
      return { ...s, veg: 0, sold: s.sold + 1, coins: s.coins + price, delivered: true }
    case 'seed':
      if (s.seed || s.veg || s.coins < 10) return s
      return { ...s, seed: true, coins: s.coins - 10, harvested: true }
    case 'sleep':
      return { ...s, day: s.day + 1, harvested: false, delivered: false,
        yesterday: s.delivered ? 'player' : 'neighbor' }
  }
}

export function errand(s: Life, minutes: number, gifted = false, price = 30) {
  const open = minutes >= 360 && minutes < 1080
  if (s.veg && open) return { action: 'sell', name: '溪市 · 沈掌柜', label: `交两筐青菜，收${price}文`, x: -34, z: -49 } as const
  if (gifted && !s.veg && !s.seed) return { action: 'sleep', name: '溪头村 · 桂婶回礼', label: '歇到明早，桂婶帮你补种', x: -32, z: -7 } as const
  if (!s.veg && !s.seed && open) return { action: 'seed', name: '溪市 · 沈掌柜', label: '买一包菜种，付十文', x: -34, z: -49 } as const
  if (s.seed && !s.harvested && !s.veg) return { action: 'harvest', name: '溪头村 · 自家菜畦', label: '采收两筐青菜', x: -32, z: -7 } as const
  return { action: 'sleep', name: '溪头村 · 回家', label: s.seed ? '播种歇息，睡到明早' : '市集已收摊，歇到明早', x: -32, z: -7 } as const
}
