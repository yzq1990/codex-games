import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'

const read = path => JSON.parse(readFileSync(path, 'utf8'))
const {roles, checks, suites} = read('studio.json')
const tasks = readdirSync('tasks').filter(n => n.endsWith('.json')).map(n => read('tasks/' + n))
const groups = ['current', 'compat', 'legacy']

test('任务有明确负责人、验收条件和独立行为测试入口', () => {
  assert(tasks.length > 0)
  assert.deepEqual(new Set(tasks.map(t => t.check)), new Set(Object.keys(checks)))
  for (const task of tasks) {
    assert(roles[task.owner])
    assert(task.acceptance.length > 0)
    if (task.id === 'QA-ARCHITECTURE') {
      assert.equal(task.owner, 'qa')
      assert.equal(task.check, 'architecture')
      assert.deepEqual(checks.architecture, ['npm', 'test'])
      for (const file of ['tests/architecture.mjs', 'tests/agent-routing.py', 'tests/suites.mjs']) {
        assert(task.write.includes(file))
        assert(readFileSync(file, 'utf8').trim())
      }
      continue
    }
    const group = groups.find(g => task.id === 'QA-' + g.toUpperCase())
    if (group) {
      assert.equal(task.owner, 'qa')
      assert.equal(task.check, 'qa-' + group)
      assert.deepEqual(checks[task.check], ['node', 'tests/suites.mjs', group])
    } else {
      assert.deepEqual(checks[task.check], ['node', '--test', 'tests/' + task.id.toLowerCase() + '.mjs'])
    }
    if (task.status !== 'proposed') assert(readFileSync(checks[task.check][group ? 1 : 2], 'utf8').trim())
  }
})

test('分组互斥且完整，每个生效的测试都有 QA 写入任务', () => {
  const grouped = new Set()
  assert.deepEqual(Object.keys(suites).sort(), [...groups].sort())
  for (const group of groups) {
    const qa = tasks.find(t => t.id === 'QA-' + group.toUpperCase())
    assert(qa && suites[group].length)
    for (const key of suites[group]) {
      assert(!grouped.has(key), '重复分组 ' + key)
      grouped.add(key)
      const file = 'tests/' + key + '.mjs'
      assert.deepEqual(checks[key], ['node', '--test', file])
      assert(qa.read.includes(file) || qa.write.includes(file), '组任务缺少 ' + file)
      assert(tasks.some(t => t.owner === 'qa' && t.write.includes(file)), '未登记 QA 写范围 ' + file)
    }
  }
  const registered = tasks.filter(t => t.status !== 'proposed' && checks[t.check][1] === '--test')
  assert.deepEqual(grouped, new Set(registered.map(t => t.check)))
  for (const t of registered) {
    if (/^(LIFE|FOLK|YARD)-/.test(t.id)) assert(suites.current.includes(t.check))
  }
  for (const key of ['d-02', 'd-03', 'r-02', 's1-04', 's1-05']) assert(suites.compat.includes(key))
  for (const key of ['d-01', 'd-04', 'd-05', 'r-06', 'r-07', 'v-02']) assert(suites.legacy.includes(key))
  const {scripts} = read('package.json')
  assert.equal(scripts['test:game'], 'npm run test:current && npm run test:compat')
  for (const group of groups) assert.equal(scripts['test:' + group], 'node tests/suites.mjs ' + group)
})

test('复用工作室检查真实队列、六项交接、并发与权限', () => {
  const result = spawnSync('python3.12', ['-B', 'tests/agent-routing.py'], {encoding:'utf8'})
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr || result.stdout)
  console.log(result.stdout.trim())
})
