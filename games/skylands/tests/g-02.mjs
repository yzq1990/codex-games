import assert from 'node:assert/strict'
import test from 'node:test'
import { Battle } from '../src/systems/battle.ts'
const idle = {
  x: 0,
  z: 0,
  dodge: false,
  block: false,
  attack: false,
  skill: false,
}
test('格挡、闪避和横扫消耗', () => {
  const score = (block, dodge) => {
    const b = new Battle(false)
    for (let i = 0; i < 1000; i++) {
      const threat = b.warnings.some((w) => w.left < 0.15)
      b.step(1 / 60, { ...idle, block, dodge: dodge && threat })
      if (threat) {
        for (let j = 0; j < 10; j++) b.step(1 / 60, { ...idle, block })
        return b.hero.hp
      }
    }
  }
  assert.ok(score(true, false) > score(false, false))
  assert.equal(score(false, true), 150)
  const b = new Battle(true)
  assert.equal(b.hero.max, 180)
  b.step(1 / 60, { ...idle, skill: true })
  assert.equal(b.hero.mp, 65)
  b.step(1 / 60, { ...idle, skill: true })
  assert.ok(b.hero.mp >= 65 && b.hero.skill > 4)
})
test('十层连续过关，九次三选一，首领狂暴和紫圈', (t) => {
  let seed = 19
  t.mock.method(
    Math,
    'random',
    () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  )
  const b = new Battle(false)
  let count = 0,
    thorn = false,
    rage = false
  for (let i = 0; i < 60000; i++) {
    if (b.phase === 'pick') {
      assert.equal(new Set(b.choices.map((c) => c.name)).size, 3)
      b.pick(-1)
      assert.equal(b.phase, 'pick')
      const rank = [
        '惊雷',
        '疾风',
        '天罡',
        '磐石',
        '金钟',
        '长虹',
        '破军',
        '调息',
        '回春',
        '流光',
      ]
      b.pick(
        b.choices.reduce(
          (a, c, i) =>
            rank.indexOf(c.name) < rank.indexOf(b.choices[a].name) ? i : a,
          0,
        ),
      )
      count++
    }
    if (b.phase !== 'fight') break
    const h = b.hero
    const near = (w) => Math.hypot(h.x - w.x, h.z - w.z) <= w.r
    const escape = b.warnings.some((w) => !w.source && w.left < 0.55 && near(w))
    thorn ||= escape
    rage ||= b.enemies.some((e) => e.kind === 'elder' && e.hp < e.max / 2)
    b.step(1 / 60, {
      ...idle,
      x: escape ? (h.x > 2 ? -1 : 1) : 0,
      attack: true,
      skill: true,
      block: b.warnings.some((w) => w.left < 0.18 && near(w)),
      dodge: escape,
    })
    assert.ok(Math.hypot(h.x, h.z) < 12.001)
  }
  assert.equal(b.phase, 'won')
  assert.equal(count, 9)
  assert.ok(thorn && rage)
  assert.equal(new Battle(false).hero.max, 150)
})
