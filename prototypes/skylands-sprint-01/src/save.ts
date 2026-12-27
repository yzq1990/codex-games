const key = 'skylands.save.v1'
const layers = ['sky', 'surface', 'depths'] as const
export type Layer = typeof layers[number]
export type Save = { layer: Layer; x: number; z: number; stars: Layer[] }

function isLayer(value: unknown): value is Layer {
  return layers.some(layer => layer === value)
}

function normalize(value: unknown): Save | null {
  if (!value || typeof value !== 'object') return null
  const { layer, x, z, stars } = value as Partial<Save>
  if (!isLayer(layer) || typeof x !== 'number' || !Number.isFinite(x)
      || typeof z !== 'number' || !Number.isFinite(z)
      || !Array.isArray(stars) || !stars.every(isLayer)) return null
  return { layer, x, z, stars: [...new Set(stars)] }
}

export function readSave(): Save | null {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? null : normalize(JSON.parse(raw))
  } catch {
    return null
  }
}

export function writeSave(s: Save): void {
  const clean = normalize(s)
  if (!clean) return
  try {
    localStorage.setItem(key, JSON.stringify(clean))
  } catch {
    // Browsers may deny storage or exhaust their quota. Keep the current run playable.
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // Storage is optional, including during a restart.
  }
}
