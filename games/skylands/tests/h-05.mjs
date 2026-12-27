import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../src/systems/battle.ts'
import { bonuses, equip, fresh, upgrade } from '../src/systems/collection.ts'
test('兵器、武艺和随从在黑风寨共同生效', () => {
  const c = fresh()
  c.levels.fill(1)
  c.shards = 2
  for (const id of [0, 12, 25]) equip(c, id)
  upgrade(c, 0)
  const b = new Battle(true, bonuses(c))
  assert.equal(b.hero.max, 187)
  const e = b.enemies[0]
  e.z = b.hero.z - 1
  const attack = {
    x: 0,
    z: 0,
    dodge: false,
    block: false,
    skill: false,
    attack: true,
  }
  b.step(1 / 60, attack)
  assert.equal(e.max - e.hp, 16)
  b.step(1 / 60, { ...attack, skill: true })
  assert.equal(e.max - e.hp, 16 + 44)
  for (const id of [11, 23, 34]) equip(c, id)
  const stats = bonuses(c)
  assert.equal(stats.haste, 18)
  assert.equal(stats.fox, 24)
  assert.equal(stats.regen, 6)
  const next = new Battle(false, stats)
  const target = next.enemies[0]
  target.z = next.hero.z - 1
  for (let i = 0; i < 51; i++) next.step(1 / 60, attack)
  assert.equal(target.max - target.hp, 14 * 3 + 24)
})
