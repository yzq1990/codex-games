import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'

const {checks, suites} = JSON.parse(readFileSync('studio.json', 'utf8'))
const group = process.argv[2]
assert(['current', 'compat', 'legacy'].includes(group), '需指定登记的验收组')
assert(suites[group].length > 0, '验收组为空')
const files = suites[group].map(key => {
  assert.match(key, /^[a-z0-9]+-[a-z0-9]+$/)
  const file = 'tests/' + key + '.mjs'
  assert.deepEqual(checks[key], ['node', '--test', file])
  return file
})
console.log(group, files.length, '个登记检查')
const result = spawnSync(process.execPath, ['--test', '--test-concurrency=2', ...files], {stdio:'inherit'})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
