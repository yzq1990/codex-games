import type { LayerId } from '../../contracts/world.ts'
import { world } from '../../data/layers/index.ts'
import { paintChart } from './chart.ts'

export const names = {
  sky: '西岭山道',
  surface: '溪水县',
  depths: '东山矿场',
}

export function heightLabel(layer: LayerId) {
  const y = world.layers[layer].originY
  return (y > 0 ? '+' : y < 0 ? '−' : '') + Math.abs(y) + ' 米'
}

type Point = { x: number; z: number }
type Mark = Point & { layer: LayerId; id: string; label: string; gate: boolean }
export function drawMap(
  canvas: HTMLCanvasElement,
  layer: LayerId,
  x: number,
  z: number,
  yaw: number,
  objectives: readonly Point[],
  marks: readonly Mark[],
  open: boolean,
  target?: Point,
) {
  const c = canvas.getContext('2d')!
  const scale = layer === 'depths' ? 3.5 : layer === 'sky' ? 1.55 : 2.25
  const u = (p: Point) => (p.x - x) * scale,
    v = (p: Point) => (p.z - z) * scale
  c.setTransform(2, 0, 0, 2, 220, 152)
  c.fillStyle = '#112f34'
  c.fillRect(-110, -76, 220, 152)
  c.save()
  c.scale(scale, scale)
  c.translate(-x, -z)
  paintChart(c, layer, open)
  c.restore()
  c.lineJoin = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold 14px system-ui'
  const used = [
    [0, 0, 11, 11],
    [-96, -60, 13, 16],
  ]
  function dot(a: number, b: number, r: number, color: string, square = false) {
    c.beginPath()
    if (square) c.rect(a - r, b - r, 2 * r, 2 * r)
    else c.arc(a, b, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
    c.strokeStyle = '#102833'
    c.lineWidth = 1.6
    c.stroke()
  }
  const near = marks
    .filter(
      (p) =>
        p.layer === layer &&
        (open || p.id !== 'cave') &&
        Math.abs(u(p)) < 105 &&
        Math.abs(v(p)) < 71,
    )
    .sort((a, b) => Math.hypot(u(a), v(a)) - Math.hypot(u(b), v(b)))
  for (const p of near) {
    used.push([u(p), v(p), 5, 5])
    dot(u(p), v(p), p.gate ? 5 : 3.6, p.gate ? '#ffd368' : '#a0eed2', p.gate)
  }
  function objective(p: Point, pinned: boolean) {
    const k = Math.max(1, Math.abs(u(p)) / 101, Math.abs(v(p)) / 67)
    const a = u(p) / k,
      b = v(p) / k
    const close = Math.hypot(a, b) < 14
    const r = close ? (pinned ? 14 : 11) : pinned ? 7 : 5
    used.push([close ? 0 : a, close ? 0 : b, r, r])
    c.beginPath()
    c.arc(close ? 0 : a, close ? 0 : b, r, 0, 2 * Math.PI)
    c.fillStyle = pinned ? '#5affee' : '#ee5331'
    c.strokeStyle = pinned ? '#5affee' : '#ffefd6'
    c.lineWidth = 2
    if (!close && !pinned) c.fill()
    else if (!pinned) c.strokeStyle = '#ff6746'
    c.stroke()
  }
  objectives.forEach((p) => objective(p, false))
  if (target) objective(target, true)
  for (const p of near) {
    const a = u(p),
      b = v(p),
      w = p.label.length * 7 + 4
    const side =
      a < 0 || ['mill', 'kitchen', 'smith', 'miner'].includes(p.id) ? -1 : 1
    for (const [dx, dy] of [
      [side, 0],
      [-side, 0],
      [0, -1],
      [0, 1],
      [side, -1],
      [-side, 1],
      [side, 1],
      [-side, -1],
      [side, -2],
      [-side, 2],
    ]) {
      const tx = Math.min(108 - w, Math.max(w - 108, a + dx * (w + 13)))
      const ty = Math.max(-65, Math.min(65, b + dy * 20))
      if (
        Math.abs(ty) > 65 ||
        used.some(
          ([px, py, pw, ph]) =>
            Math.abs(tx - px) < w + pw && Math.abs(ty - py) < 10 + ph,
        )
      )
        continue
      used.push([tx, ty, w, 10])
      c.beginPath()
      c.moveTo(a, b)
      c.lineTo(tx, ty)
      c.strokeStyle = '#ffe6af'
      c.lineWidth = 1
      c.stroke()
      c.fillStyle = '#0a2428e8'
      c.beginPath()
      c.roundRect(tx - w, ty - 9, w * 2, 18, 4)
      c.fill()
      c.fillStyle =
        target && p.x === target.x && p.z === target.z
          ? '#5affee'
          : p.gate
            ? '#ffda82'
            : '#fff5d9'
      c.fillText(p.label, tx, ty)
      break
    }
  }
  dot(-96, -61, 11, '#123438')
  c.fillStyle = '#ffe0a1'
  c.fillText('北', -96, -61)
  c.rotate(yaw)
  c.beginPath()
  c.moveTo(0, -9)
  c.lineTo(6, 7)
  c.lineTo(0, 4)
  c.lineTo(-6, 7)
  c.closePath()
  c.strokeStyle = '#102538'
  c.lineWidth = 3
  c.stroke()
  c.fillStyle = 'white'
  c.fill()
}
