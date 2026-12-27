'use strict'
const origin = 'skylands://game/'

// Only the entry point and the flat, versioned Vite asset directory are public.
// Match the original path before URL processing can remove ".." segments.
function resolveAsset(url) {
  if (typeof url !== 'string' || !url.startsWith(origin)) return null
  const path = url.slice(origin.length).split(/[?#]/, 1)[0]
  if (path === '' || path === 'index.html') return 'index.html'
  if (path === 'icon.png') return path
  return /^assets\/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(js|css|glb|svg|png|jpg|webp|woff2|wasm)$/.test(path)
    ? path
    : null
}
const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  glb: 'model/gltf-binary',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  woff2: 'font/woff2',
  wasm: 'application/wasm',
}
module.exports = { origin, resolveAsset, types }
