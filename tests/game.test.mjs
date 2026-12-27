import test from 'node:test';
import assert from 'node:assert/strict';
import { pick } from '../shared/draw.mjs';
import { ready } from '../shared/skills.mjs';
import { heroes } from '../examples/trial/src/heroes/catalog.mjs';

test('角色顺序、名称、冷却符合设计，技能 ID 非空且唯一', () => {
  assert.deepEqual(heroes.map(h => [h.id, h.name, h.cooldownSeconds]), [
    ['ember', '烬羽', 4], ['frost', '凛川', 7], ['moss', '苔铃', 10],
  ]);
  for (const hero of heroes) {
    assert.equal(typeof hero.skillId, 'string');
    assert.ok(hero.skillId.trim());
  }
  assert.equal(new Set(heroes.map(h => h.skillId)).size, 3);
});

test('抽取在左右边界归属正确，重复抽取不消耗卡池', () => {
  const delta = Number.EPSILON;
  for (const [roll, expected] of [
    [0, 'ember'], [1/3 - delta, 'ember'], [1/3, 'frost'],
    [2/3 - delta, 'frost'], [2/3, 'moss'], [1 - delta, 'moss'],
  ]) {
    assert.equal(pick(heroes, roll).id, expected);
    assert.equal(pick(heroes, roll).id, expected);
  }
  assert.equal(heroes.length, 3);
});

test('均匀输入网格在不同大小的卡池中均分', () => {
  for (const size of [1, 3, 5]) {
    const pool = Array.from({ length: size }, (_, i) => i);
    const counts = Array(size).fill(0);
    for (let i = 0; i < 300; ++i) counts[pick(pool, (i + 0.5) / 300)]++;
    assert.deepEqual(counts, Array(size).fill(300 / size));
  }
});

test('拒绝空卡池与越界、非数值的随机输入', () => {
  assert.throws(() => pick([], 0));
  for (const roll of [-0.001, 1, 2, NaN, Infinity, -Infinity, null, undefined, '0.2']) {
    assert.throws(() => pick(heroes, roll), String(roll));
  }
});

test('首次释放、同秒重复、到期前后和重开', () => {
  for (const { cooldownSeconds: cd } of heroes) {
    assert.equal(ready(null, 0, cd), true);
    for (const start of [0, 12]) {
      assert.equal(ready(start, start, cd), false);
      assert.equal(ready(start, start + cd - 0.001, cd), false);
      assert.equal(ready(start, start + cd, cd), true);
      assert.equal(ready(start, start + cd + 0.001, cd), true);
    }
    assert.equal(ready(null, 0, cd), true);
  }
});
