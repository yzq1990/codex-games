import { Battle } from '../../src/systems/battle.ts'
export function decide(b) {
  const h = b.hero
  const threat = b.warnings.some(
    (w) => w.left < 0.18 && Math.hypot(h.x - w.x, h.z - w.z) <= w.r,
  )
  const thorn = b.warnings.some(
    (w) =>
      !w.source && w.left < 0.55 && Math.hypot(h.x - w.x, h.z - w.z) <= w.r,
  )
  return {
    x: thorn ? (h.x > 2 ? -1 : 1) : 0,
    z: 0,
    attack: true,
    skill: true,
    block: threat,
    dodge: thorn,
  }
}
export function best(choices) {
  const order = [
    '惊雷',
    '疾风',
    '天罡',
    '磐石',
    '金钟',
    '长虹',
    '破军',
    '聚灵',
    '回春',
    '流光',
  ]
  return choices.reduce(
    (a, c, i) =>
      order.indexOf(c.name) < order.indexOf(choices[a].name) ? i : a,
    0,
  )
}
export function run() {
  const b = new Battle(false)
  let f = 0
  const cards = []
  for (; f < 60000; f++) {
    if (b.phase === 'pick') {
      const i = best(b.choices)
      cards.push(b.choices[i].name)
      b.pick(i)
    }
    if (b.phase !== 'fight') break
    b.step(1 / 60, decide(b))
  }
  return [b.floor, b.phase, Math.round(f / 60), b.hero.hp, cards.join(' ')]
}
if (import.meta.main) for (let i = 0; i < 10; i++) console.log(...run())
