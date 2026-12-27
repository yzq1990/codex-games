import * as T from 'three'

export function stickAxes(axes: readonly number[]) {
  const [x, y] =
    axes.length >= 4 ? [axes[2], axes[3]] : [axes[0] ?? 0, axes[1] ?? 0]
  const radius = Math.hypot(x, y)
  if (radius <= 0.15) return [0, 0]
  const gain = Math.min(1, (radius - 0.15) / 0.85) / radius
  return [x * gain, y * gain]
}

export function liftLook(canvas: HTMLCanvasElement) {
  const abort = new AbortController()
  const options = { signal: abort.signal }
  const stick = document.createElement('div')
  stick.id = 'lift-stick'
  stick.setAttribute('aria-label', '拖动摇杆环顾四周')
  stick.innerHTML = '<span></span><b>环视</b>'
  stick.hidden = true
  canvas.closest('main')!.append(stick)
  const knob = stick.querySelector('span')!
  let pointer: number | undefined,
    dx = 0,
    dy = 0,
    yaw = 0,
    pitch = 0
  function reset() {
    if (pointer !== undefined && stick.hasPointerCapture(pointer))
      stick.releasePointerCapture(pointer)
    pointer = undefined
    dx = dy = 0
    knob.style.transform = ''
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== pointer) return
    const rect = stick.getBoundingClientRect()
    dx = (e.clientX - rect.left - rect.width / 2) / 32
    dy = (e.clientY - rect.top - rect.height / 2) / 32
    const length = Math.max(1, Math.hypot(dx, dy))
    dx /= length
    dy /= length
    knob.style.transform = 'translate(' + dx * 32 + 'px,' + dy * 32 + 'px)'
  }
  stick.addEventListener(
    'pointerdown',
    (e) => {
      if (pointer !== undefined) return
      pointer = e.pointerId
      stick.setPointerCapture(pointer)
      move(e)
    },
    options,
  )
  stick.addEventListener('pointermove', move, options)
  for (const event of [
    'pointerup',
    'pointercancel',
    'lostpointercapture',
  ] as const)
    stick.addEventListener(
      event,
      (e) => {
        if (e.pointerId === pointer) reset()
      },
      options,
    )
  window.addEventListener('blur', reset, options)
  const rotate = (x: number, y: number) => {
    yaw += x
    pitch = T.MathUtils.clamp(pitch + y, -0.76, 0.53)
  }
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!stick.hidden && canvas.hasPointerCapture(e.pointerId))
        rotate(e.movementX * 0.006, e.movementY * 0.004)
    },
    options,
  )
  return {
    show() {
      yaw = pitch = 0
      stick.hidden = false
    },
    hide() {
      reset()
      stick.hidden = true
    },
    step(dt: number) {
      let x = dx,
        y = dy
      if (!x && !y) {
        for (const pad of navigator.getGamepads?.() ?? []) {
          if (!pad) continue
          ;[x, y] = stickAxes(pad.axes)
          if (x || y) break
        }
      }
      rotate(x * dt * 2.35, y * dt * 1.08)
      if (x || y)
        knob.style.transform = 'translate(' + x * 32 + 'px,' + y * 32 + 'px)'
      else knob.style.transform = ''
      return { yaw, pitch }
    },
    dispose() {
      abort.abort()
      stick.remove()
    },
  }
}
