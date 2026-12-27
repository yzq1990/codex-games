import test from 'node:test'
import assert from 'node:assert/strict'
import { climate, setWorldMinutes, worldMinutes } from '../src/effects/weather.ts'

test('昼夜天气按游戏时钟循环，雨不会进入地下',t=>{
  const morning=climate(480,'surface')
  const rain=climate(840,'surface')
  const night=climate(1200,'surface')
  const cave=climate(840,'depths')
  t.diagnostic(JSON.stringify({morning,rain,night,cave}))
  assert.match(morning.weather,/晴/)
  assert.match(rain.weather,/雨/)
  assert.doesNotMatch(cave.weather,/雨/)
  assert.match(night.period,/夜|晚|戌/)
  assert.notEqual(morning.period,night.period)
  assert.equal(climate(1440+840,'surface').weather,rain.weather)
  const original=worldMinutes()
  try {
    for(const minute of [0,480,840,1200,1439]) {
      setWorldMinutes(minute)
      assert.equal(worldMinutes(),minute)
    }
  }finally{setWorldMinutes(original)}
})
