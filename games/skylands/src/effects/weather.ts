import type { LayerId } from '../../contracts/world.ts'

const wrap = (n: number) =>
  Number.isFinite(n) ? ((n % 1440) + 1440) % 1440 : 480
let current = 480

export function setWorldMinutes(n: number) {
  current = wrap(n)
}

export function worldMinutes() {
  return current
}

function fade(a: number, b: number, n: number) {
  const t = Math.max(0, Math.min(1, (n - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// The same deterministic weather is observed on both sides of the lift.
// Independent ramps avoid jumps in exposure at period boundaries or midnight.
export function climate(n: number, layer: LayerId) {
  const minutes = wrap(n)
  const hour = minutes / 60
  const period =
    hour < 5 || hour >= 19
      ? '夜晚'
      : hour < 7
        ? '黎明'
        : hour < 17
          ? '白昼'
          : '黄昏'
  const daylight = fade(4.9, 7.4, hour) * (1 - fade(16.8, 19.3, hour))
  const twilight = 4 * daylight * (1 - daylight)
  const exposed = layer !== 'depths'
  const rain = exposed ? fade(12.5, 13.5, hour) * (1 - fade(14.5, 16, hour)) : 0
  const fog = exposed
    ? fade(3.5, 5.1, hour) * (1 - fade(5.9, 7.4, hour)) + rain * 0.6
    : 0
  const weather = !exposed
    ? '洞中'
    : rain > 0.1
      ? '雨'
      : fog > 0.15
        ? '雾'
        : '晴'
  return { minutes, period, weather, daylight, twilight, rain, fog }
}
