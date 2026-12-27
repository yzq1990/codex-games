import { encodeMarket, marketPrefix, prices, readMarket, supply } from './systems/market.ts'
import { encodeYard, isOpen, readYard, work, yardAt, yardPlaces, yardPrefix, type Work } from './systems/yard.ts'
import { openYard } from './systems/yardSheet.ts'
import { destinations, encodeFolk, folkPrefix, readFolk, stallAt, trade, type Trade } from './systems/folk.ts'
import { openFolk } from './systems/folkSheet.ts'
import { act, encodeLife, errand, prefix, readLife, type Chore } from './systems/life.ts'
import { worldMinutes, setWorldMinutes } from './effects/weather.ts'
import { pavilion } from './systems/pavilion.ts'
import {
  fresh,
  purchase,
  equip,
  recommend,
  upgrade,
  type Collection,
} from './systems/collection.ts'
import { progress } from './systems/story.ts'
import { openRealm } from './systems/realm.ts'
import { court } from '../data/layers/court.ts'
import { createLift } from './systems/lift.ts'
import { createChapter } from './systems/chapter.ts'
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import type { Anchor, Portal } from '../contracts/world.ts'
import { world, islands, radii } from '../data/layers/index.ts'
import { buildActor } from './core/actor.ts'
import type { Engine } from './core/index.ts'
import { createCharacter } from './physics/index.ts'
import { profile } from './save/profiles.ts'
import { createField } from './systems/field.ts'
import { pauseMenu } from './systems/menus.ts'
import {
  actionCode,
  keyLabel,
  moveLabel,
  options as prefs,
} from './core/settings.ts'
import { createJourney } from './world/index.ts'
import { prepareRegion, type Region, type Terrain } from './world/region.ts'
import { drawMap, names, heightLabel } from './core/map.ts'

export function cameraDistance(
  physics: R.World,
  target: T.Vector3,
  offset: T.Vector3,
) {
  const max = offset.length()
  const hit = physics.castRay(
    new R.Ray(target, offset.clone().normalize()),
    max,
    true,
    undefined,
    undefined,
    undefined,
    undefined,
    (c) => !c.isSensor() && c.shapeType() !== R.ShapeType.Capsule,
  )
  return hit ? Math.max(0.25, hit.toi - 0.3) : max
}

export function startGame(engine: Engine, build: Terrain) {
  const { physics, camera, scene, renderer } = engine
  const link = document.querySelector<HTMLAnchorElement>('#trial')!
  link.href = location.pathname
  link.textContent = keyLabel('KeyM') + '　舆图'
  document.querySelector('main')!.classList.add('playing')
  const hint = document.querySelector<HTMLElement>('#hint')!
  const heading = document.querySelector<HTMLElement>('#location')!
  const prompt = document.querySelector<HTMLElement>('#prompt')!
  const map = document.querySelector<HTMLCanvasElement>('#map')!
  const demo = new URLSearchParams(location.search).get('trial') === 'lift'
  const requested = Number(new URLSearchParams(location.search).get('slot'))
  const slot = [1, 2, 3].includes(requested) ? requested : 1
  const store = profile(slot, demo ? sessionStorage : undefined)
  const load = store.load()
  const saved = load.status === 'ok' ? load.data : null
  let notice =
    load.status === 'unavailable'
      ? '存储不可用'
      : load.status === 'unsupported'
        ? '存档版本较新，暂停写入'
        : ''
  const visited = new Set(saved?.visitedRegions)
  function visit(layer: Anchor['layer'], x: number, z: number) {
    const index =
      layer === 'sky'
        ? islands.findIndex(([a, , b]) => Math.hypot(x - a, z - b) <= radii.sky)
        : 0
    if (index >= 0) visited.add(world.layers[layer].regions[index])
  }
  const validAnchor = (a: Anchor) =>
    Object.hasOwn(world.layers[a.layer].anchors, a.id) &&
    !world.portals.some((p) => p.from.layer === a.layer && p.from.id === a.id)
  const initial =
    saved && validAnchor(saved.safeAnchor)
      ? saved.safeAnchor
      : demo
        ? { layer: 'sky' as const, id: 'drop' }
        : world.start
  function enter(anchor: Anchor) {
    const region = prepareRegion(engine, build, anchor)
    try {
      const character = createCharacter(physics, region.spawn)
      region.show()
      return { region, character }
    } catch (error) {
      region.dispose()
      throw error
    }
  }
  function restore() {
    try {
      return enter(initial)
    } catch (error) {
      if (initial === world.start) throw error
      return enter(world.start)
    }
  }
  const { region, character } = restore()
  let checkpoint = region.anchor,
    played = saved?.played ?? 0
  const avatar = buildActor(scene, true)
  const { actor, boots, shadow } = avatar
  const lift = demo ? createLift(engine, avatar, { heading, hint, prompt }) : null
  lift?.park(region.layer)
  const journey = createJourney(
    region,
    {
      async prepare(anchor, signal) {
        signal.throwIfAborted()
        return prepareRegion(engine, build, anchor)
      },
    },
    (candidate) => character.canStand(candidate.spawn),
    (candidate) => {
      const next = candidate as Region
      next.show()
      character.warp(next.spawn)
    },
    (from, to, signal) => {
      if (!lift) return Promise.resolve()
      const eye = new T.Vector3(...to.spawn)
      eye.y += (to.layer === 'sky' ? 1.65 : 1) + 0.0075
      const exitOffset = new T.Vector3(
        -Math.sin(yaw),
        Math.tan(pitch),
        Math.cos(yaw),
      ).setLength(9.6 + pitch * 6)
      exitOffset.setLength(cameraDistance(physics, eye, exitOffset))
      return lift.ride(from as Region, to as Region, signal, exitOffset)
    },
  )

  let yaw = saved?.yaw ?? 0
  const defaultPitch = 0.31
  let pitch = defaultPitch
  let stride = 0,
    loading = false,
    disposed = false
  const keys = new Set<string>()
  const pending = new Set<string>()
  // Only arm a watchdog after a steady stream of native key repeats.
  // A single keydown can be a valid long hold (repeat disabled, or a chord).
  let repeating = '', lastRepeat = 0, repeatTimer = 0
  function stopRepeat() {
    window.clearTimeout(repeatTimer)
    repeating = ''
  }
  function watchRepeat(code: string) {
    if (!keys.has(code) || !['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(code)) return
    const now = performance.now()
    const interval = now - lastRepeat
    if (repeating === code && interval < 160) {
      window.clearTimeout(repeatTimer)
      repeatTimer = window.setTimeout(() => {
        keys.delete(code)
        repeating = ''
      }, Math.max(350, interval * 5))
    }
    repeating = code
    lastRepeat = now
  }
  const clear = () => {
    stopRepeat()
    keys.clear()
    pending.clear()
  }
  const opened = new Set(saved?.openedChests)
  const reward = 'grove.elder.seal'
  const hasRelic = () => opened.has(reward)
  let realm: ReturnType<typeof openRealm> | undefined
  let collection =
    saved?.collection ?? fresh(progress(saved?.events ?? []).bag['碎银'] ?? 0)
  let folk = readFolk(saved?.campaign ?? [])
  let yard = readYard(saved?.campaign ?? [])
  let market = readMarket(saved?.campaign ?? [])
  const rates = () => prices(market,worldMinutes())
  let life = readLife(saved?.campaign ?? [])
  function persist() {
    const anchor = checkpoint
    const result = store.write({
      version: 1,
      safeAnchor: anchor,
      position: world.layers[anchor.layer].anchors[anchor.id],
      yaw,
      openedChests: [...opened],
      visitedRegions: [...visited],
      events: chapter.events,
      campaign: [...field.history, encodeLife(life), encodeFolk(folk), encodeYard(yard), encodeMarket(market)],
      played: Math.floor(played),
      savedAt: Date.now(),
      collection,
    })
    notice = result === 'saved' ? '' : '本次进度未保存'
    return result === 'saved'
  }
  const chapter = createChapter(
    scene,
    saved?.events ?? [],
    (income = 0) => {
      collection.stones += income
      persist()
    },
    clear,
    hasRelic,
    () => collection,
    () => {
      clear()
      hallUI.open(true)
    },
    () => field,
    () => life,
    () => folk,
    () => yard,
    () => market,
    () => transact('sleep'),
  )
  function commit<T>(change: (copy: Collection) => T) {
    const previous = collection,
      copy = structuredClone(previous)
    const result = change(copy)
    collection = copy
    if (!persist()) {
      collection = previous
      throw Error('未能保存，操作已撤销，碎银和精铁未扣除')
    }
    return result
  }
  const hallUI = pavilion({
    state: () => collection,
    purchase: (id) => commit((copy) => purchase(copy, id)),
    equip: (id: number) => commit((copy) => equip(copy, id)),
    applyStyle: (style) =>
      commit((copy) => {
        copy.slots = recommend(copy, style)
      }),
    upgrade: (id: number) => commit((copy) => upgrade(copy, id)),
    close: clear,
    fight: () => {
      hallUI.close()
      challenge()
    },
  })
  const field: ReturnType<typeof createField> = createField(
    scene,
    (saved?.campaign ?? []).filter(f => !f.startsWith(prefix) && !f.startsWith(folkPrefix) && !f.startsWith(yardPrefix) && !f.startsWith(marketPrefix)),
    checkpoint,
    {
      clear,
      base: (): number => life.coins + yard.net + (progress(chapter.events).bag.铜钱 ?? 0),
      save(stones, shards): boolean {
        collection.stones += stones
        collection.shards += shards
        if (persist()) return true
        collection.stones -= stones
        collection.shards -= shards
        return false
      },
    },
  )
  // Money, kitchen stock, crops and the new day must reach disk together.
  function commitDay(next: {life: typeof life, folk: typeof folk}, nextYard: typeof yard, nextMarket: typeof market, morning = false) {
    const before = { life, folk, yard, market, minutes: worldMinutes() }
    life = next.life
    folk = next.folk
    market = nextMarket
    yard = nextYard
    if (morning) setWorldMinutes(420)
    if (persist()) return true
    life = before.life
    folk = before.folk
    market = before.market
    yard = before.yard
    setWorldMinutes(before.minutes)
    return false
  }
  function exchange(action: Trade | Chore, midnight = false) {
    const sleeping = action === 'sleep' || action === 'rest'
    const buying = action === 'seed' || action === 'seeds'
    if ((buying || ['vegetables','sell','soup'].includes(action)) && !isOpen(worldMinutes())) return false
    const stock = supply(market,action,worldMinutes(),life.delivered)
    if (!stock) return false
    if (buying && field.coins() < 10) return false
    // The old life1 balance is unsigned. Transfer only the seed shortfall
    // from the shared account when a player earned money elsewhere.
    const transfer = buying ? Math.max(0,10-life.coins) : 0
    const wallet = transfer ? {...life, coins:life.coins+transfer} : life
    const next = action === 'harvest' || action === 'seed'
      ? { life: act(wallet, action), folk }
      : trade(wallet, folk, action === 'sleep' ? 'rest' : action, rates())
    if (next.life === wallet && next.folk === folk) return false
    const updated = sleeping ? work(yard,'rest',field.coins(),life.day,folk.favor).yard
      : transfer ? {...yard, net:yard.net-transfer} : yard
    return commitDay(next, updated, stock, sleeping && !midnight)
  }
  function manageYard(action:Work) {
    if (action === 'rest') return exchange('sleep')
    if ((action === 'egg' || action === 'grain' || action === 'deliver') && !isOpen(worldMinutes())) return false
    const stock = supply(market,action,worldMinutes(),life.delivered)
    if (!stock) return false
    const result = work(yard,action,field.coins(),life.day,folk.favor,rates(),market.bonus)
    return result.yard !== yard && commitDay({life,folk},result.yard,stock)
  }
  function transact(action: Chore, midnight = false) {
    const previous = life
    const gift = folk.gifted && !life.veg && !life.seed
    if (action === 'seed' && !market.seeds) {
      chapter.message('菜种已售罄，明早到货。')
      return
    }
    if (action === 'sell' && !supply(market,'vegetables',worldMinutes(),life.delivered)) {
      chapter.message('青菜已收足，明早再来。')
      return
    }
    if (action === 'seed' && field.coins() < 10) {
      chapter.message('买种还差些钱。望溪桥钓一尾鱼，可以换钱。')
      return
    }
    // The direct market shortcut sells vegetables, not the fish in the creel.
    if (!exchange(action === 'sell' ? 'vegetables' : action, midnight)) {
      chapter.message('未能保存，钱货没有变动。')
      return
    }
    chapter.message({
      harvest: '青菜装了两筐。可送溪市，也可到桥边钓鱼煮汤。',
      sell: `沈掌柜收下两筐青菜，付了${life.coins-previous.coins}文。`,
      seed: '买下一包菜种　铜钱 −10　沿原路回家播种',
      sleep: gift ? '桂婶谢过昨日的鱼汤，天没亮就来帮你补种了青菜。'
        : life.yesterday === 'player' ? '昨日你送的菜已入账，沈掌柜还想再订两筐。' : '昨日没去送货，沈掌柜从邻居桂婶家收了菜。',
    }[action])
  }
  let door: R.Collider | undefined
  function syncDoor() {
    const locked = journey.active.layer === 'depths' && field.locked
    if (locked && !door) {
      door = physics.createCollider(
        R.ColliderDesc.cuboid(2.99, 2.25, 0.325).setTranslation(
          0,
          world.layers.depths.originY + 2.25,
          -27.6,
        ),
      )
      physics.updateSceneQueries()
    } else if (!locked && door) {
      physics.removeCollider(door, false)
      door = undefined
    }
  }
  function resetAt(a: Anchor) {
    const def = world.layers[a.layer]
    const [x, y, z] = def.anchors[a.id]
    const spawn: [number, number, number] = [x, y + def.originY, z]
    if (!character.canStand(spawn)) {
      notice = '落点不可用'
      return false
    }
    character.warp(spawn)
    yaw = 0
    pitch = defaultPitch
    return true
  }
  const overlay = () =>
    !!document.querySelector(
      '#yard[open],#folk[open],#field-dialog[open],#atlas[open],#pause-menu[open]',
    )
  function challenge() {
    clear()
    realm = openRealm(
      engine,
      hasRelic,
      (floor: number) => {
        collection.stones += floor === 10 ? 360 : 60
        if (floor === 10) opened.add(reward)
        return persist()
      },
      () => {
        realm?.dispose()
        realm = undefined
        clear()
      },
      collection,
      field.buffs(),
    )
  }
  let summon = new URLSearchParams(location.search).get('trial') === 'cards'
  let direct = new URLSearchParams(location.search).get('trial') === 'grove'
  const combatTrial = summon || direct
  const events = new AbortController()
  const options = { signal: events.signal }
  link.addEventListener(
    'click',
    (e) => {
      e.preventDefault()
      if (
        !loading &&
        !realm &&
        !chapter.paused &&
        !hallUI.active() &&
        !overlay()
      )
        field.atlas()
    },
    options,
  )
  const canvas = renderer.domElement
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!realm) canvas.setPointerCapture(e.pointerId)
    },
    options,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (
        !loading &&
        !realm &&
        !chapter.paused &&
        !hallUI.active() &&
        !overlay() &&
        canvas.hasPointerCapture(e.pointerId)
      ) {
        yaw += (e.movementX * 0.006 * prefs.sensitivity) / 100
        pitch = T.MathUtils.clamp(
          pitch +
            ((e.movementY * 0.004 * prefs.sensitivity) / 100) *
              (prefs.invert ? -1 : 1),
          0.035,
          0.88,
        )
      }
    },
    options,
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (realm || hallUI.active()) return
      const code = actionCode(e.code)
      if (overlay()) {
        if (code === 'KeyM' && !e.repeat)
          document.querySelector<HTMLDialogElement>('#atlas[open]')?.close()
        return
      }
      if (
        !loading &&
        !chapter.paused &&
        !e.repeat &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        if (code === 'KeyM') {
          e.preventDefault()
          field.atlas()
          return
        }
        if (code === 'Escape') {
          e.preventDefault()
          clear()
          pauseMenu({
            slot: demo ? 0 : slot,
            layer: journey.active.layer,
            played,
            save: persist,
            resume: () => {
              link.textContent = keyLabel('KeyM') + '　舆图'
            },
            reset: () => resetAt(checkpoint),
          })
          return
        }
      }
      if (
        code === 'KeyT' &&
        !loading &&
        !chapter.paused &&
        !e.repeat &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey
      ) {
        clear()
        if (combatTrial) hallUI.open()
        else chapter.trackMeal()
        return
      }
      if (
        !loading &&
        !e.repeat &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        chapter.key(code)
      ) {
        e.preventDefault()
        return
      }
      if (chapter.paused || hallUI.active()) return
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        ![
          'ShiftLeft',
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'KeyR',
          'KeyE',
          'Space',
          'ArrowLeft',
          'ArrowRight',
        ].includes(code)
      )
        return
      e.preventDefault()
      if (loading) return
      if (e.repeat) {
        watchRepeat(code)
        return
      }
      keys.add(code)
      pending.add(code)
    },
    options,
  )
  // Receive releases before focused controls can consume them. Some embedded
  // views supply a letter but no physical code on keyup.
  const capture = { ...options, capture: true }
  window.addEventListener('keyup', (e) => {
    const physical = e.code && e.code !== 'Unidentified' ? e.code
      : /^[a-z]$/i.test(e.key) ? 'Key' + e.key.toUpperCase()
      : e.keyCode >= 65 && e.keyCode <= 90 ? 'Key' + String.fromCharCode(e.keyCode) : ''
    const code = actionCode(physical)
    if (code === repeating) stopRepeat()
    keys.delete(code)
    if (e.key === 'Meta') clear()
  }, capture)
  window.addEventListener('keydown', (e) => {
    // Command shortcuts on macOS can swallow the original letter's keyup.
    if (e.metaKey || e.ctrlKey || e.altKey) clear()
    else if (!e.repeat) stopRepeat()
  }, capture)
  window.addEventListener('blur', clear, options)
  window.addEventListener('pagehide', clear, options)
  document.addEventListener('visibilitychange', clear, options)
  events.signal.addEventListener('abort', stopRepeat, {once:true})
  const down = (code: string) => Number(keys.has(code))

  async function travel(portal: Portal) {
    loading = true
    clear()
    chapter.setTravelling(true)
    field.hide()
    prompt.textContent = '前往' + names[portal.to.layer] + '…'
    try {
      const success = await journey.travel(portal)
      if (disposed) return
      if (!success) {
        notice = '通道不可用，请重试'
        return
      }
      const layer = world.layers[portal.to.layer]
      const [x, , z] = layer.anchors[portal.to.id]
      checkpoint = portal.to
      visit(layer.id, x, z)
      persist()
    } finally {
      if (!disposed) {
        lift?.finish(journey.active.layer)
        chapter.setTravelling(false)
      }
      loading = false
    }
  }

  const target = new T.Vector3(),
    offset = new T.Vector3()
  engine.beforeStep = (dt) => {
    if (realm) {
      realm.step(dt)
      return
    }
    if (loading) {
      lift?.step(dt)
      return
    }
    if (chapter.paused || hallUI.active() || overlay()) return
    syncDoor()
    played += dt
    const { layer } = journey.active
    const def = world.layers[layer]
    if (pending.has('KeyR')) {
      resetAt(checkpoint)
    }
    yaw += (down('ArrowRight') - down('ArrowLeft')) * dt * 1.8
    const right = down('KeyD') - down('KeyA'),
      forward = down('KeyW') - down('KeyS')
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    const pose = character.step(
      {
        move: [right * cos + forward * sin, forward * cos - right * sin],
        look: [0, 0],
        sprint: keys.has('ShiftLeft'),
        jumpPressed: pending.has('Space'),
        interactPressed: pending.has('KeyE'),
      },
      dt,
    )
    const interact = pending.has('KeyE')
    pending.clear()
    const [x, height, z] = pose.position
    if (pose.grounded) visit(layer, x, z)
    const y = height - def.originY
    avatar.produce.visible = life.veg > 0
    actor.position.set(x, y, z)
    actor.rotation.y = pose.yaw
    stride += dt * 15
    boots[0].position.z =
      pose.grounded && (right || forward) ? Math.sin(stride) * 0.16 : 0
    boots[1].position.z = -boots[0].position.z
    shadow.position.set(x, 0.04 + (pose.grounded ? Math.max(0, y) : 0), z)
    shadow.visible = y >= 0
    shadow.scale.setScalar(1 - Math.min(0.3, Math.max(0, y) * 0.2))
    target.set(
      x,
      def.originY +
        (layer === 'sky' ? 1.65 : 1) +
        Math.max(0, y) * (layer === 'surface' ? 1 : 0.5),
      z,
    )
    offset.set(-sin, Math.tan(pitch), cos).setLength(9.6 + pitch * 6)
    const distance = cameraDistance(physics, target, offset)
    target.y -= def.originY
    camera.position.copy(target).add(offset.setLength(distance))
    camera.lookAt(target)

    const routes = world.portals.filter((p) => p.from.layer === layer)
    const nearby = routes.find((p) => {
      const [a, , b] = def.anchors[p.from.id]
      return Math.hypot(a - x, b - z) <= 2.8
    })
    const state = pose.grounded
      ? '接地'
      : y < -0.3
        ? '坠落'
        : pose.velocity[1] > 0
          ? '起跳'
          : '下落'
    const stats = {
      layer,
      elevation: y.toFixed(3),
      x: x.toFixed(3),
      z: z.toFixed(3),
      yaw: yaw.toFixed(4),
      distance: distance.toFixed(2),
      state,
      colliders: String(physics.colliders.len()),
      geometries: String(renderer.info.memory.geometries),
      textures: String(renderer.info.memory.textures),
    }
    for (const [key, value] of Object.entries(stats))
      if (hint.dataset[key] !== value) hint.dataset[key] = value
    const label =
      (layer === 'surface' && Math.hypot(x + 34, z + 7) < 19 ? '溪水县　·　溪头村' : layer === 'surface' && z < -47
        ? (z < -137 && y > 22
            ? '云松观'
            : y > 2
              ? '松风石阶'
              : Math.abs(z + 66) < 10 && Math.abs(x + 34) < 3
                ? '望溪桥'
                : x > 30
                  ? '碧波湖'
                  : x < -92
                    ? '飞泉崖'
                    : '溪市') +
          '　' +
          Math.max(0, y).toFixed(1) +
          ' 米'
        : names[layer] + '　' + heightLabel(layer)) +
      (notice ? ' · ' + notice : '')
    if (heading.textContent !== label) heading.textContent = label
    const controls =
      moveLabel() +
      ' 移动　' +
      keyLabel('ShiftLeft') +
      ' 疾行　← → 转向　' +
      keyLabel('Space') +
      '跳跃　' +
      keyLabel('KeyR') +
      ' 复位　' +
      keyLabel('KeyT') +
      (combatTrial ? ' 兵器坊' : ' 送饼') + '　Esc 暂停　·　' +
      state
    if (hint.textContent !== controls) hint.textContent = controls
    const before = worldMinutes()
    setWorldMinutes(before + dt * 2)
    if (worldMinutes() < before && !exchange('sleep', true)) {
      setWorldMinutes(before)
      chapter.message('跨日未保存，稍后重试。')
    }
    const point = field.frame(dt, layer, x, y, z, yaw, pose.grounded)
    const { nearby: action, local } = chapter.frame(layer, x, z, yaw)
    const chore = errand(life, worldMinutes(), folk.gifted,rates().vegetables)
    const place = layer === 'surface' && Math.abs(y) < 2
      ? stallAt(x, z, worldMinutes(), folk) : undefined
    const homestead = layer === 'surface' && Math.abs(y) < 2 ? yardAt(x,z) : undefined
    const atWork = layer === 'surface' && Math.abs(y) < 2 && Math.hypot(x - chore.x, z - chore.z) <= 3.8
    const terrain = (journey.active as Region).terrain.userData
    terrain.yard?.(yard, played, life.day)
    terrain.setHarvested?.(life.harvested || !life.seed)
    const trip = terrain.delivery?.(worldMinutes(), life.delivered)
    const chatting = trip && Math.hypot(trip.x - x, trip.z - z) < 2.4

    const hall = court.wings[0]
    const entrance =
      layer === 'sky' && Math.hypot(x - court.x - hall.x, z - hall.z) < 3.4
    const east = court.wings[1]
    const summons =
      layer === 'sky' && Math.hypot(x - court.x - east.x, z - east.z) < 3.4
    const text = homestead ? 'E　' + yardPlaces[homestead].name : place ? 'E　' + destinations[place].name : atWork ? 'E　' + chore.label : chatting ? 'E　桂婶家的阿满' : summons
      ? 'E　兵器坊'
      : entrance
        ? 'E　演武场 · 挑战黑风寨'
        : action
          ? 'E　' + action.name
          : point
            ? 'E　' + point.name
            : nearby
              ? (nearby.mode === 'cave' ? 'E　' : demo ? 'E　四链升降台　' : 'E　沿官道　') +
                (world.layers[nearby.to.layer].originY > def.originY
                  ? '↑ 上行至'
                  : '↓ 下行至') +
                names[nearby.to.layer]
              : ''
    const labelText = text.replace(/^E　/, keyLabel('KeyE') + '　')
    if (prompt.textContent !== labelText) prompt.textContent = labelText
    drawMap(map, layer, x, z, yaw, local, field.marks, !field.locked, field.target)
    if (pose.grounded && (summon || (summons && interact))) {
      summon = false
      clear()
      hallUI.open()
    } else if (pose.grounded && (direct || (entrance && interact))) {
      direct = false
      challenge()
    } else if (interact && pose.grounded) {
      if (homestead) openYard(homestead, () => ({
        yard, market, coins:field.coins(), day:life.day, favor:folk.favor, minutes:worldMinutes(),
      }), manageYard, clear)
      else if (place) openFolk(place, () => ({ life, folk, market, price:rates(), coins: field.coins() }), exchange, clear)
      else if (atWork) transact(chore.action)
      else if (chatting) chapter.message(trip.loaded
        ? '阿满说「酒楼还等着下锅呢，娘让我赶在收市前送趟菜。」'
        : '阿满说「掌柜收了菜，留我吃了碗面。回家喽！」')
      else if (action) chapter.interact()
      else if (point) field.interact(point)
      else if (nearby) void travel(nearby)
    }
  }
  return () => {
    disposed = true
    document.querySelector<HTMLDialogElement>('#yard[open],#folk[open]')?.close()
    events.abort()
    engine.beforeStep = undefined
    realm?.dispose()
    hallUI.dispose()
    if (door) physics.removeCollider(door, false)
    character.dispose()
    journey.dispose()
    lift?.dispose()
    chapter.dispose()
    field.dispose()
    avatar.dispose()
  }
}
