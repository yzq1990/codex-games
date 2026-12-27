import { river, valley } from '../../data/layers/valley.ts'
import type { LayerId, Vec3 } from '../../contracts/world.ts'
import { islands, radii, world } from '../../data/layers/index.ts'

export const names = {
  sky: '西岭山道',
  surface: '溪水县',
  depths: '东山矿场',
}

export function heightLabel(layer: LayerId) {
  const y = world.layers[layer].originY
  return (y > 0 ? '+' : y < 0 ? '−' : '') + Math.abs(y) + ' 米'
}

export function drawMap(
  canvas: HTMLCanvasElement,
  layer: LayerId,
  x: number,
  z: number,
  yaw: number,
  objectives: readonly { x: number; z: number }[] = [],
) {
  const ctx = canvas.getContext('2d')!
  const centers: readonly Vec3[] = layer === 'sky' ? islands : [[0, 0, 0]]
  const halfSpan = Math.max(...centers.map(([a]) => Math.abs(a))) + radii[layer]
  const scale = Math.min(102 / halfSpan, 68 / radii[layer])
  ctx.setTransform(2, 0, 0, 2, 220, 152)
  ctx.clearRect(-110, -76, 220, 152)
  ctx.beginPath()
  for (const [a, , b] of centers) ctx.lineTo(a * scale, b * scale)
  ctx.lineWidth = 5
  ctx.strokeStyle = '#cf9c63'
  ctx.stroke()
  for (const [a, , b] of centers) {
    ctx.beginPath()
    ctx.arc(a * scale, b * scale, radii[layer] * scale, 0, 2 * Math.PI)
    ctx.fillStyle = layer === 'depths' ? '#68628c' : '#377569'
    ctx.fill()
  }
  if (layer === 'surface') {
    ctx.save()
    ctx.scale(scale, scale)
    ctx.beginPath()
    for (const side of [-1, 1]) {
      for (let i = 0; i <= valley.riverEnd - valley.riverStart; i += 2) {
        const a = side < 0 ? valley.riverStart + i : valley.riverEnd - i
        const r = river(a)
        ctx.lineTo(a, r.z + side * r.half)
      }
    }
    ctx.closePath()
    ctx.fillStyle = '#62cede'
    ctx.fill()
    ctx.fillStyle = '#eedbae'
    ctx.fillRect(valley.axis - 2.3, valley.summit.z, 4.6, -valley.summit.z)
    for (const b of valley.streets) ctx.fillRect(-88, b - 1.7, 100, 3.4)
    ctx.fillStyle = '#ffba79'
    ctx.fillRect(valley.axis - 10, valley.summit.z - 7, 20, 14)
    ctx.restore()
  }
  for (const route of world.portals.filter((p) => p.from.layer === layer)) {
    const [a, , b] = world.layers[layer].anchors[route.from.id]
    ctx.fillStyle = '#ffda76'
    ctx.fillRect(a * scale - 4, b * scale - 4, 8, 8)
    ctx.font = 'bold 12px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText(names[route.to.layer].slice(0, 2), a * scale, b * scale - 9)
  }
  for (const point of objectives) {
    ctx.beginPath()
    ctx.arc(point.x * scale, point.z * scale, 5, 0, Math.PI * 2)
    ctx.fillStyle = '#c43f23'
    ctx.fill()
    ctx.lineWidth = 1.7
    ctx.strokeStyle = '#fff0b7'
    ctx.stroke()
  }
  ctx.translate(x * scale, z * scale)
  ctx.rotate(yaw)
  ctx.beginPath()
  ctx.moveTo(0, -8)
  ctx.lineTo(5, 6)
  ctx.lineTo(0, 4)
  ctx.lineTo(-5, 6)
  ctx.closePath()
  ctx.strokeStyle = '#102538'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = 'white'
  ctx.fill()
}
