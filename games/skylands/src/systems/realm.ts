import { actionCode } from '../core/settings.ts'
import { spirit } from '../art/spirit.ts'
import { bonuses, catalog, fresh } from './collection.ts'
import * as T from 'three'
import type { Engine } from '../core/index.ts'
import { buildActor } from '../core/actor.ts'
import { grove, monster } from '../art/grove.ts'
import { strikes } from '../effects/strikes.ts'
import { Battle } from './battle.ts'

function release(root: T.Object3D) {
  const assets = new Set<T.Material | T.BufferGeometry>()
  root.traverse((o) => {
    if (o instanceof T.InstancedMesh) o.dispose()
    if (o instanceof T.Mesh) {
      assets.add(o.geometry)
      for (const mat of [o.material].flat()) assets.add(mat)
    }
  })
  assets.forEach((a) => a.dispose())
  root.removeFromParent()
}
function telegraph() {
  const group = new T.Group()
  for (const [inner, alpha] of [
    [0, 0.22],
    [0.96, 0.94],
    [0.92, 0.78],
  ]) {
    const mesh = new T.Mesh(
      new T.RingGeometry(inner, 1, 64),
      new T.MeshBasicMaterial({
        color: inner === 0.92 ? 0xffdb64 : 0xff3819,
        transparent: true,
        depthWrite: false,
        opacity: alpha,
      }),
    )
    mesh.rotation.x = -Math.PI / 2
    group.add(mesh)
  }
  return group
}
export function openRealm(
  engine: Engine,
  hasRelic: () => boolean,
  reward: (floor: number) => boolean,
  exit: () => void,
  collection = fresh(),
  boon = { attack: 0, life: 0, burst: 0, regen: 0 },
) {
  const stats = bonuses(collection)
  stats.attack += boon.attack
  stats.life += boon.life
  stats.regen += boon.regen
  stats.burst += boon.burst
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(53, engine.camera.aspect, 0.1, 180)
  const unload = grove(scene)
  const fogDensity = scene.fog instanceof T.FogExp2 ? scene.fog.density : 0
  const avatar = buildActor(scene)
  const { actor, boots, shadow } = avatar
  const [weapon, , companion] = collection.slots
  const pet =
    companion < 0 ? null : spirit(companion % 2 === 0, catalog[companion].rank)
  if (pet) scene.add(pet)
  const blade =
    weapon < 0
      ? 0xbffff8
      : [0xeeeeee, 0x7bff94, 0x6dd6ff, 0xd099ff, 0xffcd55, 0xff634a][
          catalog[weapon].rank
        ]
  const sword = new T.Group()
  for (const [len, width, offset, color] of [
    [1.42, 0.095, -0.9, blade],
    [0.1, 0.41, -0.2, 0xffc253],
    [0.48, 0.095, 0, 0x59302c],
  ]) {
    const piece = new T.Mesh(
      new T.BoxGeometry(width, 0.08, len),
      new T.MeshBasicMaterial({ color }),
    )
    piece.position.z = offset
    sword.add(piece)
  }
  sword.position.set(0.38, 0.74, -0.19)
  actor.add(sword)
  const guard = new T.Mesh(
    new T.SphereGeometry(1.22, 24, 14),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.26,
      color: 0x74feff,
      depthWrite: false,
    }),
  )
  guard.position.y = 0.87
  actor.add(guard)
  const root = document.createElement('section')
  root.id = 'grove'
  root.innerHTML = `<div class="life"><b>行者</b><span></span><meter max="1"></meter><meter max="100"></meter></div>
 <div class="stage"><small>演武场　/　黑风寨</small><strong></strong><div class="steps"></div></div>
 <button class="pause">Ⅱ　暂停</button><div class="moves"><span>WASD　移动</span><span>左键　挥剑</span><span>右键　格挡</span><span class="roll"></span><span class="cast"></span><span>M　音效</span></div>
 <div class="defense" hidden></div>
 <div class="danger" hidden>重斩破防　·　离开紫圈</div><div class="panel" hidden></div>`
  document.body.append(root)
  engine.encounter = { scene, camera }
  const get = (s: string) => root.querySelector<HTMLElement>(s)!
  const danger = get('.danger'),
    defense = get('.defense'),
    panel = get('.panel'),
    stage = get('.stage strong'),
    life = get('.life span'),
    roll = get('.roll'),
    cast = get('.cast')
  const [hp, mp] = root.querySelectorAll('meter')
  const fx = strikes(scene, camera, root)
  const abort = new AbortController(),
    opts = { signal: abort.signal }
  const objects = new Map<number, { model: T.Group; bar: HTMLElement }>()
  const circles: T.Group[] = []
  const keys = new Set<string>(),
    pressed = new Set<string>()
  let battle = new Battle(hasRelic(), stats),
    mode = '',
    clock = 0,
    swing = 0,
    defenseTime = 0,
    injury = 0
  const perks: string[] = []
  function clear() {
    keys.clear()
    pressed.clear()
  }
  function clearMonsters() {
    for (const { model, bar } of objects.values()) {
      release(model)
      bar.remove()
    }
    objects.clear()
    circles.forEach((c) => (c.visible = false))
  }
  function show(next: string) {
    clear()
    mode = next
    danger.hidden = defense.hidden = true
    defenseTime = 0
    root.dataset.phase = next
    panel.hidden = next === 'fight'
    panel.innerHTML = ''
    if (panel.hidden) return
    const choose = next === 'pick',
      won = next === 'won',
      start = next === 'ready',
      pause = next === 'pause'
    const title = start
      ? '黑风寨'
      : choose
        ? '临阵整备'
        : won
          ? '黑风寨 · 已平定'
          : pause
            ? '暂歇'
            : '未能破寨'
    const already = hasRelic()
    const saved = won || choose ? reward(battle.floor) : false
    let desc = start
      ? '闯过十关，夺取平寇令。横扫消耗 35 体力。<br>按住左键向近敌连斩，红圈可格挡，紫圈需闪避。'
      : choose
        ? '回复 35 生命、50 体力。按 1 至 3 选择本局强化。'
        : won
          ? (already
              ? '已持有平寇令，奖励不叠加。'
              : '获得凭证「平寇令」，已自动装备。') +
            (saved ? '' : '<br>存储不可用，仅本次有效。')
          : pause
            ? '战斗已暂停。离开将放弃本局强化。'
            : '留意红圈，及时格挡或向侧面闪避。'
    if (choose || won)
      desc +=
        '<br>碎银 +' +
        (won ? 360 : 60) +
        '　现有 ' +
        collection.stones +
        (!saved && choose ? ' · 本次未保存' : '')
    panel.innerHTML = `<article><small>演武场　◇　第 ${battle.floor} 关 / 10</small><h2>${title}</h2><p>${desc}</p><div class="choices"></div><div class="actions"></div></article>`
    function action(label: string, fn: () => void, card = false) {
      const button = document.createElement('button')
      button.innerHTML = label
      button.onclick = fn
      get(card ? '.choices' : '.actions').append(button)
    }
    if (choose)
      battle.choices.forEach((c, i) =>
        action(
          `<small>0${i + 1}</small><b>${c.name}</b>${c.desc}`,
          () => pick(i),
          true,
        ),
      )
    else if (start || pause)
      action(start ? '进寨挑战　↵' : '继续战斗　↵', () => show('fight'))
    else
      action('再次挑战', () => {
        battle = new Battle(hasRelic(), stats)
        clearMonsters()
        perks.length = 0
        clock = swing = injury = 0
        fx.step(5, [])
        fx.step(0, [])
        show('fight')
      })
    action('返回探索', exit)
    if (!choose) {
      const extra = document.createElement('p')
      extra.className = 'record'
      extra.textContent = [
        hasRelic() ? '平寇令 · 初始生命上限 +30' : '',
        ...collection.slots
          .filter((id) => id >= 0)
          .map((id) => catalog[id].name + ' Lv.' + collection.levels[id]),
        ...perks,
      ]
        .filter(Boolean)
        .join('　')
      get('article').append(extra)
    }
  }
  function pick(i: number) {
    if (mode !== 'pick' || !battle.choices[i]) return
    perks.push(battle.choices[i].name)
    battle.pick(i)
    clearMonsters()
    show('fight')
  }
  function pause() {
    if (mode === 'fight') show('pause')
  }
  get('.pause').onclick = pause
  window.addEventListener('blur', pause, opts)
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause()
    },
    opts,
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (
        e.code === 'Tab' ||
        (e.code === 'Enter' &&
          e.target instanceof HTMLButtonElement &&
          e.target.closest('article'))
      )
        return
      e.preventDefault()
      if (e.repeat) return
      if (e.code === 'Escape') {
        if (mode === 'pause') show('fight')
        else if (mode === 'fight') pause()
        else if (mode !== 'pick') exit()
        return
      }
      if (e.code === 'Enter' && (mode === 'ready' || mode === 'pause')) {
        show('fight')
        return
      }
      if (mode === 'pick') {
        pick(Number(e.key) - 1)
        return
      }
      if (mode === 'fight') {
        keys.add(actionCode(e.code))
        pressed.add(actionCode(e.code))
      }
    },
    opts,
  )
  window.addEventListener('keyup', (e) => keys.delete(actionCode(e.code)), opts)
  root.addEventListener(
    'pointerdown',
    (e) => {
      if (mode !== 'fight' || (e.target as HTMLElement).closest('button'))
        return
      const key = e.button === 2 ? 'block' : 'attack'
      keys.add(key)
      pressed.add(key)
    },
    opts,
  )
  window.addEventListener(
    'pointerup',
    (e) => keys.delete(e.button === 2 ? 'block' : 'attack'),
    opts,
  )
  window.addEventListener('pointercancel', clear, opts)
  root.oncontextmenu = (e) => e.preventDefault()
  const point = new T.Vector3()
  function render(dt = 0) {
    const { hero: h, floor, enemies, warnings } = battle
    const focusX = h.x * 0.8,
      focusZ = h.z * 0.8
    // Leave space for both flank spawns in portrait and compensate for the longer fog path.
    const zoom = Math.min(2.7, Math.max(1, 1.2 / camera.aspect))
    if (scene.fog instanceof T.FogExp2) scene.fog.density = fogDensity / zoom
    camera.position.set(focusX, 12 * zoom, focusZ + 11 * zoom)
    camera.lookAt(focusX, 0.6, focusZ - 1)
    camera.updateMatrixWorld()
    actor.position.set(h.x, 0, h.z)
    if (pet) {
      point.set(h.x + 1.35, 1.62 + 0.14 * Math.sin(clock * 4), h.z + 0.85)
      if (!dt || pet.position.distanceToSquared(point) > 36)
        pet.position.copy(point)
      else pet.position.lerp(point, 1 - Math.exp(-10 * dt))
      pet.rotation.y = h.yaw
    }
    actor.rotation.y = h.yaw
    shadow.position.set(h.x, 0.05, h.z)
    guard.visible = keys.has('block') || keys.has('KeyK')
    sword.rotation.y = guard.visible
      ? 1.25
      : -0.45 + Math.sin(swing * 12) * 1.45
    sword.rotation.x = guard.visible ? 1 : 0.21
    actor.rotation.z = -0.12 * Math.sin(swing * 13)
    danger.hidden = !warnings.some((w) => !w.source)
    for (const [i, w] of warnings.entries()) {
      if (!circles[i]) {
        circles[i] = telegraph()
        scene.add(circles[i])
      }
      const c = circles[i]
      for (const [i, part] of c.children.entries()) {
        const material = (part as T.Mesh<T.RingGeometry, T.MeshBasicMaterial>)
          .material
        if (i !== 2) material.color.setHex(w.source ? 0xff3819 : 0xc542ff)
        if (i === 0) material.opacity = w.source ? 0.22 : 0.49
      }
      c.visible = true
      c.position.set(w.x, 0.075, w.z)
      c.scale.setScalar(w.r)
      c.children[2].scale.setScalar(Math.max(0.01, w.left / w.duration))
    }
    for (let i = warnings.length; i < circles.length; i++)
      circles[i].visible = false
    for (const [id, obj] of objects)
      if (!enemies.some((e) => e.id === id)) {
        release(obj.model)
        obj.bar.remove()
        objects.delete(id)
      }
    for (const e of enemies) {
      let obj = objects.get(e.id)
      if (!obj) {
        const bar = document.createElement('div')
        bar.className = 'foe ' + e.kind
        bar.innerHTML = '<i></i>'
        const parent = e.kind === 'elder' ? get('.stage') : root
        parent.append(bar)
        obj = { model: monster(e.kind), bar }
        scene.add(obj.model)
        objects.set(e.id, obj)
      }
      const { model, bar } = obj
      model.position.set(e.x, 0.04 + 0.04 * Math.sin(clock * 6 + e.id), e.z)
      model.rotation.y = e.yaw
      if (e.kind !== 'elder') {
        point.set(e.x, e.kind === 'wolf' ? 1.56 : 1.8, e.z).project(camera)
        bar.style.left = T.MathUtils.clamp(50 + 50 * point.x, 5, 95) + '%'
        bar.style.top = T.MathUtils.clamp(50 - 50 * point.y, 13, 89) + '%'
      }
      ;(bar.lastElementChild as HTMLElement).style.width =
        (100 * e.hp) / e.max + '%'
    }
    if (root.dataset.floor !== String(floor)) {
      root.dataset.floor = String(floor)
      get('.steps').innerHTML = Array.from(
        { length: 10 },
        (_, i) => '<i class="' + (i < floor ? 'filled' : '') + '"></i>',
      ).join('')
    }
    function label(node: HTMLElement, text: string) {
      if (node.textContent !== text) node.textContent = text
    }
    label(
      stage,
      '第 ' +
        floor +
        ' 关　·　' +
        (floor === 10 ? '山寨头领' : '山贼 ' + enemies.length),
    )
    label(life, Math.ceil(h.hp) + ' / ' + h.max + '　体力 ' + Math.floor(h.mp))
    hp.value = h.hp / h.max
    mp.value = h.mp
    label(roll, 'Shift　' + (h.dash > 0 ? h.dash.toFixed(1) + 's' : '闪避'))
    cast.classList.toggle('ready', !h.skill && h.mp >= 35)
    cast.classList.toggle('empty', !h.skill && h.mp < 35)
    label(
      cast,
      '1　横扫 ' +
        (h.skill > 0
          ? (Math.ceil(h.skill * 10) / 10).toFixed(1) + 's'
          : h.mp < 35
            ? '缺 ' + Math.ceil(35 - h.mp) + ' 体力'
            : '可用'),
    )
    root.dataset.hp = String(Math.ceil(h.hp))
    root.classList.toggle('hurt', injury > 0)
  }
  const held = (key: string) => keys.has(key) || pressed.has(key)
  show('ready')
  render()
  return {
    step(dt: number) {
      if (mode !== 'fight') return
      clock += dt
      const x = +held('KeyD') - +held('KeyA'),
        z = +held('KeyS') - +held('KeyW')
      const events = battle.step(dt, {
        x,
        z,
        attack: held('attack') || held('KeyJ'),
        block: held('block') || held('KeyK'),
        dodge:
          pressed.has('ShiftLeft') ||
          pressed.has('ShiftRight') ||
          pressed.has('Space'),
        skill: pressed.has('Digit1') || pressed.has('KeyQ'),
      })
      pressed.clear()
      for (const [i, boot] of boots.entries())
        boot.position.z = x || z ? Math.sin(clock * 15 + i * Math.PI) * 0.16 : 0
      swing = Math.max(0, swing - dt)
      injury = Math.max(0, injury - dt)
      defenseTime = Math.max(0, defenseTime - dt)
      for (const e of events) {
        if (e.defense) {
          defenseTime = 0.65
          defense.textContent =
            e.defense === 'block' ? '格挡 · 减伤 80%' : '闪避成功'
        }
        if (e.type === 'slash') swing = 0.26
        if (e.type === 'hurt') injury = 0.2
      }
      defense.hidden = !defenseTime
      render(dt)
      fx.step(dt, events)
      if (battle.phase !== 'fight') show(battle.phase)
    },
    dispose() {
      abort.abort()
      delete engine.encounter
      fx.dispose()
      clearMonsters()
      circles.forEach(release)
      if (pet) release(pet)
      release(sword)
      release(guard)
      avatar.dispose()
      unload()
      root.remove()
    },
  }
}
