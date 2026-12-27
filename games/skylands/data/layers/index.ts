import type { Vec3, WorldDef } from '../../contracts/world.ts'

// Nominal walkable radii in metres, independent of portal positions.
export const cellSize = Math.sqrt(10)
export const gridRadius = { sky: 36, surface: 55, depths: 45 } as const
export const radii = {
  sky: gridRadius.sky * cellSize,
  surface: gridRadius.surface * cellSize,
  depths: gridRadius.depths * cellSize,
}
const spacing = Math.round(2 * radii.sky + 16)

// Bridge order matches sky.regions. Coordinates mark the walking surface.
export const islands: readonly Vec3[] = [
  [-spacing, 0, 0],
  [0, 0, 0],
  [spacing, 0, 0],
]

export const world: WorldDef = {
  start: { layer: 'surface', id: 'meadow' },
  layers: {
    sky: {
      id: 'sky',
      altitude: [60, 160],
      originY: 100,
      gravity: -9.81,
      ambientLight: 1,
      regions: ['windward', 'cloud-bridge', 'watchtower'],
      anchors: {
        camp: islands[0],
        ridge: islands[1],
        drop: islands[2],
        updraftLanding: [islands[2][0] - 6, 0, islands[2][2]],
      },
    },
    surface: {
      id: 'surface',
      altitude: [-10, 60],
      originY: 0,
      gravity: -9.81,
      ambientLight: 0.8,
      regions: ['pine-clearing'],
      anchors: {
        market: [-34, 0, -49],
        summit: [-34, 24, -141],
        meadow: [-34, 0, 0],
        updraft: [-40, 0, 0],
        caveMouth: [40, 0, 0],
        trail: [34, 0, 0],
      },
    },
    depths: {
      id: 'depths',
      altitude: [-80, -10],
      originY: -40,
      gravity: -9.81,
      ambientLight: 0.3,
      regions: ['crystal-loop'],
      anchors: {
        grotto: [-30, 0, 0],
        exit: [30, 0, 0],
      },
    },
  },
  portals: [
    {
      id: 'sky-fall',
      mode: 'fall',
      from: { layer: 'sky', id: 'drop' },
      to: { layer: 'surface', id: 'meadow' },
    },
    {
      id: 'sky-return',
      mode: 'launch',
      from: { layer: 'surface', id: 'updraft' },
      to: { layer: 'sky', id: 'updraftLanding' },
    },
    {
      id: 'cave-entry',
      mode: 'cave',
      from: { layer: 'surface', id: 'caveMouth' },
      to: { layer: 'depths', id: 'grotto' },
    },
    {
      id: 'cave-return',
      mode: 'cave',
      from: { layer: 'depths', id: 'exit' },
      to: { layer: 'surface', id: 'trail' },
    },
  ],
}
