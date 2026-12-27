import { islands, radii } from '../../data/layers/index.ts'
import { court } from '../../data/layers/court.ts'
import { garden } from '../../data/layers/garden.ts'
import { valley, river } from '../../data/layers/valley.ts'
import type { LayerId } from '../../contracts/world.ts'

// Both renderers use the same paths in world metres, north at negative z.
type Shape = { d: string; color: string; width: number; path?: Path2D }
function terrain(layer: LayerId, open = false) {
  const shapes: Shape[] = []
  function add(d: string, color: string, width = 0) {
    shapes.push({ d, color, width })
  }
  function box(x: number, z: number, w: number, h: number, color = '#bc885d') {
    add(`M${x - w / 2} ${z - h / 2}h${w}v${h}h${-w}Z`, color)
  }
  const rock = layer === 'depths'
  for (const [x] of layer === 'sky' ? islands : [[0]]) {
    for (const inset of [0, 3, 9]) {
      const r = radii[layer] - inset
      const d = `M${x - r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
      add(d, rock ? '#39394c' : layer === 'sky' ? '#355b56' : '#27554a')
      add(d, rock ? '#756581' : '#55907b', 1)
    }
  }
  // The circular trail is interrupted by the settlement and courtyard.
  for (const [x] of layer === 'sky' ? islands : [[0]]) {
    const r = radii[layer] * 0.57
    const arc =
      layer === 'surface' || x === court.x
        ? `M${x - r} 0a${r} ${r} 0 0 0 ${2 * r} 0`
        : `M${x - r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
    add(arc, rock ? '#817486' : '#8a8a62', 3)
  }
  if (layer !== 'sky')
    box(0, 0, 2 * radii[layer], 3, rock ? '#847584' : '#ab976c')
  function road(d: string, w = 4) {
    add(d, rock ? '#67596a' : '#866749', w + 1)
    add(d, rock ? '#b49784' : '#d6b978', w)
  }
  if (layer === 'surface') {
    const banks: string[] = []
    for (const side of [-1, 1]) {
      for (let i = 0; i <= valley.riverEnd - valley.riverStart; i += 2) {
        const x = side < 0 ? valley.riverStart + i : valley.riverEnd - i
        const r = river(x)
        banks.push(x + ' ' + (r.z + side * r.half))
      }
    }
    const water = 'M' + banks.join('L') + 'Z'
    add(water, '#72c3be', 1.7)
    add(water, '#247d91')
    for (let x = 38; x <= 74; x += 9) {
      const r = river(x)
      add(`M${x} ${r.z - 3}q2 -1 4 0t4 0m-4 5q2 -1 4 0t4 0`, '#66b5bc', 0.7)
    }
    for (const g of garden) {
      road(`M${g.x} 0V${g.z}`, 2)
      box(g.x, g.z, g.width, 9)
    }
    for (const z of valley.streets) {
      road(`M-88 ${z}H12`, 3)
      for (const x of [-79, -63, -50, -14, 4]) box(x, z - 8, 11, 7, '#936754')
    }
    const { axis, stairs, summit } = valley
    road('M-45 0H45')
    road(`M${axis} 0V${summit.z}`, 4.6)
    for (let i = 0; i < stairs.count; i += 8)
      box(axis, stairs.start - i * stairs.tread, 5, 0.6, '#886243')
    box(axis, -66, 6, 12, '#905e42')
    for (let z = -71; z <= -61; z++) box(axis, z, 5, 0.74, '#ffe0a5')
    box(axis, summit.z, summit.width, summit.depth)
    for (let i = 0; i < 4; i++) box(-30 + i, -7, 0.65, 4, '#9aaa58')
    box(-54, -30, 16, 12, '#926354')
    for (const [x, z] of [
      [-38, -12],
      [-29, -18],
      [-38, -28],
      [-38, -39],
    ])
      box(x, z, 4, 4)
  } else if (layer === 'sky') {
    const end = islands[2][0]
    road(`M${-end - radii.sky} 0H${end + radii.sky}`, 6)
    for (const [x] of islands.slice(1)) {
      box(x + (x > 0 ? 9 : -5), -6, 6, 5)
      box(x + 17, -5, 7, 6)
    }
    for (const sign of [-1, 1]) {
      for (let i = -8; i <= 8; i += 2)
        box((sign * end) / 2 + i, 0, 1, 7, '#91634c')
    }
    box(court.x, court.z, court.width, court.depth, '#516959')
    for (const a of [-34, 0, 34]) road(`M${court.x + a} 0V-73`)
    for (const h of [court.main, ...court.wings]) {
      road(`M${court.x - 34} ${h.z}h68`, 3)
      box(court.x + h.x, h.z, h.width, h.depth, '#ad6751')
      box(court.x + h.x, h.z, h.width, 1, '#f1c68d')
    }
  } else {
    road('M-33 0H33M-22 0L-14 -14H14L22 0')
    const end = open ? -44 : -25
    road('M0 0V' + end, 5)
    for (let z = -1; z > end; z -= 1.6) box(0, z, 2.5, 0.55, '#66504c')
    add(`M-.8 0V${end}M.8 0V${end}`, '#f9dcba', 0.27)
    for (const x of [-32, -23, 12, 20]) box(x, -5, 2, 1.5)
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 5; i++)
        box(sign * (6 + i * 3), -20 - i * 2, 4, 3, '#564c62')
      box(sign * 14, -14, 4, 4, sign < 0 ? '#ec9153' : '#87cae5')
      box(sign * 3, -25, 2, 3)
    }
    if (!open) box(0, -25, 5, 1.5, '#cf7b56')
  }
  return shapes
}
const charts = {
  surface: terrain('surface'),
  sky: terrain('sky'),
  depths: terrain('depths'),
}
const unlocked = terrain('depths', true)
function chart(layer: LayerId, open: boolean) {
  return layer === 'depths' && open ? unlocked : charts[layer]
}
export function chartSVG(layer: LayerId, open: boolean) {
  return chart(layer, open)
    .map(
      ({ d, color, width }) =>
        `<path d="${d}" ${width ? `fill="none" stroke="${color}" stroke-width="${width}"` : `fill="${color}"`}/>`,
    )
    .join('')
}
export function paintChart(
  ctx: CanvasRenderingContext2D,
  layer: LayerId,
  open: boolean,
) {
  for (const s of chart(layer, open)) {
    const path = (s.path ??= new Path2D(s.d))
    if (s.width) {
      ctx.strokeStyle = s.color
      ctx.lineWidth = s.width
      ctx.stroke(path)
    } else {
      ctx.fillStyle = s.color
      ctx.fill(path)
    }
  }
}
