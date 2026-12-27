import { actionCode } from '../core/settings.ts'
import * as T from 'three'
import { effectOutput, isMuted, toggleMute } from './score.ts'

type Impact = {
  type: 'slash' | 'hit' | 'hurt' | 'burst' | 'dash' | 'slam' | 'heal'
  x: number
  z: number
  value?: number
  r?: number
  yaw?: number
}
type Motion = (t: number) => void

// The thin edge is white-hot. The jade spine tapers to a point at both ends.
function crescent() {
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  for (let i = 0; i <= 48; i++) {
    const q = i / 48,
      angle = (q - 0.5) * 3.35
    for (const r of [1 - 0.32 * Math.sin(q * Math.PI), 1]) {
      vertices.push(Math.sin(angle) * r, 0, -Math.cos(angle) * r)
      colors.push(...(r === 1 ? [1, 1, 1] : [0.03, 0.55, 0.66]))
    }
    const j = i * 2
    if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  return g
}

function chimes() {
  let context: AudioContext | undefined
  let output: ReturnType<typeof effectOutput> | undefined
  const last = new Map<Impact['type'], number>()
  function unlock() {
    if (isMuted() || !window.AudioContext) return
    try {
      context ??= new AudioContext()
      output ??= effectOutput(context)
      if (context.state === 'suspended') void context.resume().catch(() => {})
    } catch {}
  }
  function play(type: Impact['type']) {
    const ctx = context
    if (isMuted() || ctx?.state !== 'running' || !output) return
    const destination = output.bus
    const now = ctx.currentTime
    if (now - (last.get(type) ?? -1) < 0.095) return
    last.set(type, now)
    function note(
      audio: AudioContext,
      start: number,
      end: number,
      length: number,
      level: number,
      form: OscillatorType = 'sine',
    ) {
      const osc = audio.createOscillator(),
        gain = audio.createGain()
      osc.type = form
      osc.frequency.setValueAtTime(start, now)
      osc.frequency.exponentialRampToValueAtTime(end, now + length)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(level, now + 0.009)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
      osc.connect(gain).connect(destination)
      osc.onended = () => {
        osc.disconnect()
        gain.disconnect()
      }
      osc.start(now)
      osc.stop(now + length)
    }
    switch (type) {
      case 'hit':
        note(ctx, 845, 455, 0.13, 0.025, 'triangle')
        break
      case 'slash':
        note(ctx, 480, 85, 0.19, 0.044, 'triangle')
        break
      case 'hurt':
        note(ctx, 210, 47, 0.22, 0.072, 'triangle')
        break
      case 'slam':
        note(ctx, 135, 32, 0.38, 0.09)
        break
      case 'dash':
        note(ctx, 145, 525, 0.15, 0.027)
        break
      case 'burst':
        note(ctx, 210, 65, 0.43, 0.09)
        note(ctx, 880, 660, 0.55, 0.035)
        break
      case 'heal':
        note(ctx, 660, 660, 0.36, 0.035)
        note(ctx, 990, 990, 0.42, 0.018)
        break
    }
  }
  function dispose() {
    output?.release()
    output = undefined
    if (context) void context.close().catch(() => {})
    context = undefined
    last.clear()
  }
  return {
    play,
    unlock,
    dispose,
    toggle() {
      const muted = toggleMute()
      if (muted) dispose()
      else unlock()
      return muted
    },
  }
}

export function strikes(scene: T.Scene, camera: T.Camera, host: HTMLElement) {
  const audio = chimes(),
    events = new AbortController()
  const root = new T.Group()
  root.name = '青木林·剑光'
  scene.add(root)
  const layer = document.createElement('div')
  layer.style.cssText =
    'position:absolute;inset:0;pointer-events:none;overflow:hidden'
  host.append(layer)
  const hint = document.createElement('div')
  hint.style.cssText =
    'position:absolute;top:20%;left:50%;transform:translateX(-50%);background:#142d29ed;color:#ffe6bc;padding:6px 14px;border-radius:6px'
  hint.hidden = true
  layer.append(hint)
  let timer = 0,
    closed = false,
    hand = 1
  window.addEventListener('pointerdown', audio.unlock, {
    signal: events.signal,
  })
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (document.querySelector('dialog[open]')) return
      if (actionCode(e.code) === 'KeyM') {
        hint.textContent = audio.toggle() ? '音效已关闭' : '音效已开启'
        hint.hidden = false
        clearTimeout(timer)
        timer = window.setTimeout(() => (hint.hidden = true), 1250)
      } else audio.unlock()
    },
    { signal: events.signal },
  )
  const scratch = new T.Object3D(),
    rgb = new T.Color()
  const pools = [
    pool(crescent(), 10, true),
    pool(new T.RingGeometry(0.95, 1, 64), 28),
    pool(new T.OctahedronGeometry(), 350),
  ]
  function pool(
    geometry: T.BufferGeometry,
    size: number,
    vertexColors = false,
  ) {
    const mesh = new T.InstancedMesh(
      geometry,
      new T.MeshBasicMaterial({
        vertexColors,
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
      size,
    )
    mesh.material.forceSinglePass = true
    mesh.frustumCulled = false
    mesh.count = 0
    root.add(mesh)
    return {
      mesh,
      draw(color: number, light: number) {
        if (mesh.count >= size) return
        scratch.updateMatrix()
        mesh.setMatrixAt(mesh.count, scratch.matrix)
        mesh.setColorAt(mesh.count++, rgb.setHex(color).multiplyScalar(light))
      },
    }
  }
  const [swords, rings, sparks] = pools
  const motions: { age: number; life: number; draw: Motion }[] = []
  function run(life: number, draw: Motion) {
    motions.push({ age: 0, life, draw })
  }
  const floats: { node: HTMLElement; point: T.Vector3; age: number }[] = []
  function emit({ type, x, z, value, r, yaw = 0 }: Impact) {
    audio.play(type)
    const green = type === 'heal',
      red = type === 'hurt' || type === 'slam'
    const tint = red
      ? 0xff6528
      : green
        ? 0x6dffa4
        : type === 'hit'
          ? 0xffbc36
          : 0x38ffea
    if (value !== undefined && ['hurt', 'heal', 'hit'].includes(type)) {
      const node = document.createElement('span')
      node.style.cssText =
        'position:absolute;left:0;top:0;font:bold 21px Georgia,serif;text-shadow:0 1px 3px #1a1005,1px 1px 2px #160c00'
      node.style.color = red ? '#ff906d' : green ? '#8bffbe' : '#ffe691'
      node.textContent =
        (green ? '+' : red ? '−' : '') + Math.round(Math.abs(value))
      layer.append(node)
      if (floats.length >= 32) floats.shift()!.node.remove()
      floats.push({
        node,
        point: new T.Vector3(x + (Math.random() - 0.5) * 0.65, 1.9, z),
        age: 0,
      })
    }
    if (type === 'slash') {
      hand *= -1
      const sign = hand
      run(0.23, (t) => {
        scratch.position.set(x, 0.86, z)
        scratch.rotation.set(
          0.05,
          yaw + sign * (0.65 - t * 1.23),
          sign * 0.18,
          'YXZ',
        )
        scratch.scale.setScalar((r ?? 2.7) * (0.72 + 0.3 * Math.sin(t * 1.89)))
        swords.draw(0xffffff, 1.25 * (1 - t * t))
        scratch.scale.multiplyScalar(0.86)
        scratch.position.y -= 0.12
        swords.draw(tint, 0.65 * (1 - t))
      })
      return
    }
    if (type === 'dash') {
      run(0.21, (t) => {
        for (let i = -2; i <= 2; i++) {
          const side = i * 0.16,
            offset = (1 - t) * (1.6 + 0.48 * (i % 2))
          scratch.position.set(
            x + Math.cos(yaw) * side + Math.sin(yaw) * offset,
            0.42 + 0.14 * (i + 2),
            z - Math.sin(yaw) * side + Math.cos(yaw) * offset,
          )
          scratch.rotation.set(0, yaw, 0)
          scratch.scale.set(0.035, 0.045, 1.85 * (1 - t))
          sparks.draw(tint, 1.3 * (1 - t))
        }
      })
      return
    }
    const wave = type === 'burst' || type === 'slam'
    if (wave || green)
      run(0.52, (t) => {
        scratch.position.set(x, 0.14, z)
        scratch.rotation.set(-Math.PI / 2, 0, 0)
        for (const k of [0.84, 1]) {
          scratch.scale.setScalar((r ?? 1.3) * k * (1 - (1 - t) ** 3))
          rings.draw(tint, 1.55 * (1 - t))
        }
      })
    const n = wave ? 32 : 9
    for (let i = 0; i < n; i++) {
      const angle = ((i + Math.random()) * Math.PI * 2) / n
      const speed = wave
        ? (r ?? 4) * (0.58 + Math.random() * 0.48)
        : 0.28 + Math.random() * 0.84
      const height = 0.38 + Math.random() * (wave ? 2.1 : 0.95)
      run((wave ? 0.48 : 0.29) + 0.22 * Math.random(), (t) => {
        const radius = (1 - (1 - t) ** 2) * speed
        scratch.position.set(
          x + Math.sin(angle) * radius,
          (wave ? 0.12 : 0.83) + height * t * (green ? 1.45 : 2.9 - 3 * t),
          z + Math.cos(angle) * radius,
        )
        scratch.rotation.set(wave ? 0.1 : t * 3.5, angle, 0, 'YXZ')
        scratch.scale
          .set(0.054, wave ? 0.45 : 0.14, 0.045)
          .multiplyScalar(1 - t)
        sparks.draw(i % 4 === 1 ? 0xfff7c4 : tint, 1.8 - t)
      })
    }
  }
  return {
    step(dt: number, hits: Impact[]) {
      if (closed) return
      for (const event of hits) emit(event)
      if (motions.length > 420) motions.splice(0, motions.length - 420)
      for (const { mesh } of pools) mesh.count = 0
      for (let i = motions.length - 1; i >= 0; i--) {
        const m = motions[i]
        if (m.age >= m.life) motions.splice(i, 1)
        else {
          m.draw(m.age / m.life)
          m.age += dt
        }
      }
      for (const { mesh } of pools)
        if (mesh.count) {
          mesh.instanceMatrix.needsUpdate = true
          if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
        }
      if (floats.length) camera.updateMatrixWorld()
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i],
          t = f.age / 0.81
        if (t >= 1) {
          f.node.remove()
          floats.splice(i, 1)
          continue
        }
        f.age += dt
        const p = scratch.position.copy(f.point).project(camera)
        f.node.style.left = (p.x + 1) * 50 + '%'
        f.node.style.top = (1 - p.y) * 50 + '%'
        f.node.style.transform =
          'translate(-50%,' +
          (-15 - 49 * t) +
          'px) scale(' +
          (1 + 0.34 * Math.exp(-8 * t)) +
          ')'
        f.node.style.opacity = String(
          Math.abs(p.z) > 1 ? 0 : Math.min(1, (1 - t) * 3),
        )
      }
    },
    dispose() {
      if (closed) return
      closed = true
      events.abort()
      clearTimeout(timer)
      audio.dispose()
      motions.length = floats.length = 0
      layer.remove()
      root.removeFromParent()
      for (const { mesh } of pools) {
        mesh.geometry.dispose()
        mesh.material.dispose()
        mesh.dispose()
      }
      root.clear()
    },
  }
}
