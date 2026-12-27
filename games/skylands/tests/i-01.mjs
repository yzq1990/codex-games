import assert from 'node:assert/strict'
import test from 'node:test'
import { Battle } from '../src/systems/battle.ts'
import { bonuses, equip, fresh } from '../src/systems/collection.ts'

const idle = { x: 0, z: 0, attack: false, skill: false, block: false, dodge: false }
const dt = 1 / 60

test('相同施法输入下，清心篇使第二次剑阵提前约 0.8 秒', () => {
  function secondCast(id) {
    const c = fresh()
    if (id >= 0) {
      c.levels[id] = 1
      equip(c, id)
    }
    const b = new Battle(false, bonuses(c))
    const cast = { ...idle, skill: true }
    b.step(dt, cast)
    const cooldown = b.hero.skill
    for (let i = 1; i <= 310; i++) {
      if (b.step(dt, cast).some(e => e.type === 'burst')) {
        assert.ok(Math.abs(i * dt - cooldown) <= dt + 1e-8)
        return cooldown
      }
    }
    assert.fail('未释放第二次剑阵')
  }
  assert.equal(secondCast(-1), 5)
  assert.equal(secondCast(19), 4.2)
})

test('格挡仅作用于普通攻击，受击保护不触发闪避提示', () => {
  const b = new Battle(false)
  const hit = { x: 0, z: 3, left: dt, duration: 1, r: 2, power: 10 }
  function resolve(source, input) {
    b.warnings = [{ ...hit, source }]
    return b.step(dt, { ...idle, ...input }).find(e => e.type === 'slam').defense
  }
  assert.equal(resolve(b.enemies[0], { block: true }), 'block')
  assert.equal(b.hero.hp, 148)
  assert.equal(resolve(undefined, {}), undefined)
  for (let i = 0; i < 30; i++) b.step(dt, idle)
  assert.equal(resolve(undefined, { block: true }), undefined)
  assert.equal(b.hero.hp, 138)
  assert.equal(resolve(undefined, { dodge: true }), 'dodge')
  assert.equal(b.hero.hp, 138)
})
