import { Battle } from '../../src/systems/battle.ts'
import { fresh, draw, equip, bonuses, catalog } from '../../src/systems/collection.ts'
function rng(s) {
  return () => ((s = Math.imul(s,1664525) + 1013904223 >>> 0) / 4294967296)
}
const random = Math.random
try {
  for (const p of [-1,0,1,2]) {
    const c = fresh()
    const id = p < 0 ? -1 : Math.max(...draw(c,p,10,rng(42)))
    if (p >= 0) equip(c,id)
    Math.random = rng(22)
    const b = new Battle(false,bonuses(c))
    let i = 0, bursts = 0
    while (i < 60000 && b.phase === 'fight') {
      const w = b.warnings.filter(w => w.left < .15)
      const events = b.step(1/60, {
        attack:true, skill:true, block:w.length > 0,
        dodge:w.some(w => !w.source), x:0, z:0
      })
      if (events.some(e => e.type === 'burst')) bursts++
      i++
      if (b.phase === 'pick') b.pick(0)
    }
    console.log(catalog[id]?.name ?? '空装备', b.phase, b.floor,
      (i/60).toFixed(2)+'s', b.hero.hp+' HP', bursts+' casts')
  }
} finally {
  Math.random = random
}
