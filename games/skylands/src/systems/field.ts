import * as T from 'three'
import { sites, routes, type Site } from '../../data/entities/field.ts'
import { world, islands } from '../../data/layers/index.ts'
import type { Anchor, LayerId } from '../../contracts/world.ts'
import { fieldModel } from '../art/field.ts'
import { climate, setWorldMinutes, worldMinutes } from '../effects/weather.ts'
import { sheet } from '../core/settings.ts'
import { names } from '../core/map.ts'

type FieldAPI = {
  base: () => number
  save: (stones: number, shards: number) => boolean
  clear: () => void
}
const timed = (value: number) => String(Math.floor(value)).padStart(2, '0')
const layers: LayerId[] = ['surface', 'depths', 'sky']
const gifts: Record<string, number> = {
  main: 100,
  smith: 120,
  child: 120,
  letterSent: 80,
  healer: -80,
}
export function createField(
  scene: T.Scene,
  history: readonly string[],
  initial: Anchor,
  api: FieldAPI,
) {
  const flags = new Set(
    history.filter((f) => !f.startsWith('clock:') && !f.startsWith('pin:')),
  )
  const has = (id: string) => flags.has(id)
  const destinations = [...sites, ...routes]
  let pin = destinations.find((p) => history.includes('pin:' + p.id))
  setWorldMinutes(
    Number(history.find((f) => f.startsWith('clock:'))?.slice(6) ?? 480),
  )
  let layer = initial.layer,
    x = 0,
    z = 0
  ;[x, , z] = world.layers[layer].anchors[initial.id]
  const eligible = (id: string) => id === 'camp' || has('visit:' + id)
  if (initial.id !== 'camp' && routes.some((p) => p.id === initial.id))
    flags.add('visit:' + initial.id)
  const coins = () =>
    [...flags].reduce(
      (n, id) => n + (id.startsWith('buy:') ? -100 : (gifts[id] ?? 0)),
      api.base(),
    )
  const buffs = () => ({
    attack: Number(has('smith')) * 3 + Number(has('forge')) * 2,
    life: has('healer') ? 20 : 0,
    regen: Number(has('master')),
    burst: has('trained') ? 10 : 0,
  })
  const visible = (p: Site) => p.id !== 'cave' || has('ruin')
  const models = sites
    .filter((p) => !['grove', 'cards'].includes(p.id))
    .map((p) => {
      const model = fieldModel(p.kind)
      model.position.set(p.x, p.y ?? 0, p.z)
      model.visible = false
      scene.add(model)
      return { p, model }
    })
  const citizenNames = [
    '巡夜人吴叔',
    '布庄柳娘',
    '茶博士',
    '渡口艄公',
    '花匠南枝',
    '巡夜人白七',
  ]
  const rumors = [
    '石九的炉子冷了好几日，你若肯去地下走一遭，就到西街问问他。',
    '钱婆婆在桥南东街换银子。家里有菜的话，街口的掌柜正等着收呢。',
    '沿着望溪桥一直往北，走过两百级登云阶，玄素师父就在那里。',
    '东边林地的石门直达矿道。先找钟叔，空手可挖不动铁矿。',
    '驿馆有封信要送去云松观，顺路的话帮着捎一程吧。',
    '桥头的阿灯一直守着一盏旧灯。听说石门后，藏着耐风的灯芯。',
  ]
  const matrix = new T.Matrix4()
  function resident(): Site | undefined {
    if (layer !== 'surface' || z > -46 || z < -87) return
    const mesh = scene.getObjectByName('village-walkers')
    if (!(mesh instanceof T.InstancedMesh)) return
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const a = matrix.elements[12],
        b = matrix.elements[14]
      const index = mesh.userData.residents[i]
      if (Math.hypot(a - x, b - z) < 2.5)
        return {
          x: a,
          z: b,
          id: String(index),
          kind: 'resident',
          layer,
          name: citizenNames[index],
          detail: '溪市闲谈',
        }
    }
  }
  const compass = document.createElement('div')
  compass.id = 'field-path'
  document.body.append(compass)
  const clock = () => {
    const m = worldMinutes(),
      c = climate(m, layer)
    return (
      timed(m / 60) + ':' + timed(m % 60) + '　' + c.period + ' · ' + c.weather
    )
  }
  function journal(key: string) {
    const b = buffs()
    if (key === 'KeyJ')
      return (
        '<h3>山河纪事</h3><p>' +
        [
          has('smith')
            ? '炉火已复燃'
            : has('order')
              ? has('vein1') && has('vein2')
                ? '回溪市交矿给石九'
                : '找钟叔借镐，开采赤铜和寒铁'
              : '溪市西侧找铁匠接委托',
          has('child')
            ? '桥灯重燃'
            : has('lamp')
              ? has('cave')
                ? '带长明灯芯回望溪桥北'
                : '循双矿碑文，寻找门后灯芯'
              : '望溪桥北，阿灯在等人',
          has('letterSent')
            ? '家书已送达'
            : has('crane')
              ? '把家书送到云松观'
              : '驿馆有人托你送信',
          has('trained')
            ? '已学会云松拳法'
            : has('master')
              ? '向玄素请教拳法'
              : '登云阶尽头可拜师',
        ].join('<br>') +
        '</p>'
      )
    if (key === 'KeyB')
      return (
        '<p>' +
        [
          ['miner', '矿镐'],
          ['vein1', '赤铜'],
          ['vein2', '寒铁'],
          ['cave', '长明灯芯'],
          ['crane', '家书'],
          ['main', '巡访文书'],
          ['moonHall', '采药记录'],
          ['star', '测影记录'],
        ]
          .filter(
            ([id]) =>
              has(id) &&
              !(
                (['vein1', 'vein2'].includes(id) && has('smith')) ||
                (id === 'cave' && has('child')) ||
                (id === 'crane' && has('letterSent'))
              ),
          )
          .map(([, name]) => name + ' × 1')
          .join('　') +
        '</p>'
      )
    return (
      '<h3>' +
      (has('master') ? '云松观弟子' : '普通百姓') +
      '</h3><p>黑风寨加成　剑伤 +' +
      b.attack +
      '　气血 +' +
      b.life +
      '　回气 +' +
      b.regen +
      '　横扫 +' +
      b.burst +
      '</p>'
    )
  }
  function interact(p: Site) {
    api.clear()
    const d = sheet(
      'field-dialog',
      p.name,
      p.detail + '　/　' + clock(),
      '<div class="talk"></div>',
    )
    const talk = d.querySelector<HTMLElement>('.talk')!
    function draw(result = '') {
      const note = d.querySelector('output')!
      note.textContent = result
      talk.replaceChildren()
      const say = (s: string) => {
        const el = document.createElement('p')
        el.textContent = s
        talk.append(el)
      }
      const choice = (text: string, fn: () => void) => {
        const el = document.createElement('button')
        el.textContent = text
        el.onclick = fn
        talk.append(el)
      }
      function take(
        id: string,
        label: string,
        reward: string,
        stones = 0,
        shards = 0,
        enabled = true,
      ) {
        if (has(id)) {
          say('已完成 · ' + reward)
          return
        }
        if (!enabled) return
        choice(label, () => {
          if (has(id)) return
          flags.add(id)
          if (coins() < 0 || !api.save(stones, shards)) {
            const poor = coins() < 0
            flags.delete(id)
            draw(
              poor
                ? '铜钱不足，请先完成委托。'
                : '存档失败，未扣款或领取奖励。',
            )
            return
          }
          draw(reward)
        })
      }
      const wrong = (s: string) =>
        choice(s, () => draw('没有回应。再想想线索。'))
      const c = climate(worldMinutes(), layer)
      if (p.kind === 'resident') {
        say(
          (c.weather === '雨'
            ? '雨急，屋檐下避一避吧。'
            : c.period === '夜晚'
              ? '夜深了，路上当心。'
              : '客人，来溪市逛逛？') + rumors[Number(p.id)],
        )
        if (has('child')) say('望溪桥亮起来了，今后走夜路也安心。')
        return
      }
      switch (p.id) {
        case 'trader':
          say(
            (c.period === '夜晚'
              ? '夜市开得晚，灯下慢慢挑。'
              : c.weather === '雨'
                ? '檐下躲躲雨吧。'
                : '今早刚称好几包碎银，带着赶路轻便。') +
              '　现有铜钱 × ' +
              coins(),
          )
          take(
            'buy:' +
              ([...flags].filter((s) => s.startsWith('buy:')).length + 1),
            '100 铜钱换 50 碎银',
            '碎银 +50',
            50,
          )
          break
        case 'healer':
          say('青叶温养心脉，一剂就够了。身上还有 ' + coins() + ' 铜钱。')
          take('healer', '花 80 铜钱服用护心散', '黑风寨气血上限 +20')
          break
        case 'smith':
          say(
            '这炉铁缺些好料，得配上赤铜和寒铁才能打出好剑。去矿道口找钟叔吧。',
          )
          take('order', '接下委托', '失温的炉火')
          if (has('order'))
            take(
              'smith',
              '交付双矿，锻造剑锋',
              '铜钱 +120，黑风寨剑伤 +3',
              0,
              0,
              has('vein1') && has('vein2'),
            )
          break
        case 'child':
          say(
            has('child')
              ? '桥上的灯又亮了！'
              : '风一吹灯就灭了。听说回声石门背后有一枚长明灯芯。',
          )
          take('lamp', '答应寻找灯芯', '桥头的灯')
          if (has('lamp'))
            take('child', '交出灯芯', '点亮桥灯，铜钱 +120', 0, 0, has('cave'))
          break
        case 'miner':
          say(
            '北面两条矿脉各藏半句碑文。先读西面赤铜，再读东面寒铁，最后去北面的石门。',
          )
          take('miner', '借用矿镐', '获得矿镐')
          break
        case 'vein1':
        case 'vein2':
          say(
            !has('miner')
              ? '缺少矿镐，先找矿师钟叔。'
              : has(p.id)
                ? p.id === 'vein1'
                  ? '西碑曰「火生于赤，先叩铜」'
                  : '东碑曰「水藏于寒，后鸣铁」'
                : '石缝中隐约有字。',
          )
          take(p.id, p.detail, p.detail.slice(2) + '已采集', 0, 0, has('miner'))
          break
        case 'ruin':
          if (!has('vein1') || !has('vein2')) {
            say('两处铭文残缺。先采集东西两处矿脉，取得拓文。')
            break
          }
          say(
            has('ruin')
              ? '穿过门向北走 19 米。'
              : '西碑「先叩铜」，东碑「后鸣铁」。要如何敲响石门？',
          )
          if (!has('ruin')) wrong('先铁后铜')
          take('ruin', '先铜后铁', '石门开启，北侧洞窟已标在舆图上')
          break
        case 'cave':
          say('石壁龛里搁着一盏旧油灯。')
          take('cave', '取下长明灯芯', '取得灯芯与 60 碎银，去找阿灯', 60)
          break
        case 'master':
          say('练拳先练步。脚跟站稳了，沉肩，再出拳。')
          if (has('crane'))
            take('letterSent', '呈上驿馆来信', '家书已达，铜钱 +80')
          take('master', '行拜师礼', '云松观弟子，黑风寨回气 +1')
          if (has('master') && !has('trained')) wrong('出拳 → 沉肩 → 站稳')
          if (has('master'))
            take(
              'trained',
              '练拳 · 站稳 → 沉肩 → 出拳',
              '云松拳法，横扫伤害 +10',
            )
          break
        case 'main':
          say('替我走访藏书阁、礼部、太医院与司天监，带上四份记录向御书房交差。')
          take('main', '领取巡访文书', '巡访文书、盘缠 100 铜钱')
          break
        case 'forge':
          say('磨剑先要有剑坯，得请溪市的石九锻造剑锋。')
          take('forge', '炉边淬剑', '黑风寨剑伤 +2', 0, 0, has('smith'))
          break
        case 'oracle':
          say('这卷农书记着各地的播种时节，劳烦帮我核对抄本。')
          take('oracle', '校勘农书', '精铁 +4', 0, 4)
          break
        case 'crane':
          say('伙计扭了脚，请把这封家书带给云松观的玄素。')
          take('crane', '接过家书', '家书在行囊中')
          break
        case 'phoenix':
          say('老宅坐北朝南，正厅前的照壁位于正厅哪一侧？')
          if (!has('phoenix')) wrong('北方')
          take('phoenix', '南方', '答对了，谢礼 40 碎银', 40)
          break
        case 'moonHall':
          say('夜里花开，药师正等一味新鲜的夜来香。可在舆图中休息至夜晚。')
          take(
            'moonHall',
            '采集夜来香',
            '采药记录、精铁 +3',
            0,
            3,
            c.period === '夜晚',
          )
          break
        case 'star':
          say('白昼七时至十七时，帮忙记下日晷上的影子。')
          take('star', '测量日影', '测影记录、精铁 +3', 0, 3, c.period === '白昼')
          break
        case 'north': {
          const missing = ['main', 'oracle', 'phoenix', 'moonHall', 'star']
            .filter((id) => !has(id))
            .map((id) => sites.find((p) => p.id === id)!.name)
          say(
            missing.length
              ? '尚需拜访并完成　' + missing.join('、')
              : '巡访文书和四份记录都齐了，辛苦你跑这一趟。',
          )
          take(
            'north',
            '交回巡访记录',
            '领到 180 碎银',
            180,
            0,
            !missing.length,
          )
          break
        }
      }
    }
    draw()
  }
  document.querySelector('aside')!.append(compass)
  function atlas() {
    api.clear()
    const d = sheet(
      'atlas',
      '山河舆图',
      clock() + '　/　' + names[layer],
      '<section class="atlas-body"></section>',
    )
    const body = d.querySelector<HTMLElement>('.atlas-body')!
    let tab = layer
    let overview = layer === 'sky' && Math.abs(x - islands[0][0]) > 61
    function render() {
      const laterToday = [5, 8, 14, 17, 20].filter((h) => h * 60 > worldMinutes())
      const points = sites.filter(visible)
      const local = points.filter((p) => p.layer === tab)
      const pads = routes.filter((a) => a.layer === tab)
      const wide = tab === 'sky' && overview
      const big = tab === 'sky' && !wide
      const cx = big ? islands[0][0] : tab === 'surface' ? -8 : 0
      const cz = wide ? 0 : big ? -39 : tab === 'surface' ? -70 : -20
      const scale = wide ? 0.66 : big ? 4 : tab === 'surface' ? 2.05 : 5.4
      const u = (a: number) => 260 + (a - cx) * scale,
        v = (b: number) => 190 + (b - cz) * scale
      const line = (a: number, b: number, c: number, e: number) =>
        '<line x1="' +
        u(a) +
        '" y1="' +
        v(b) +
        '" x2="' +
        u(c) +
        '" y2="' +
        v(e) +
        '" stroke="#78af9f" stroke-width="6" opacity=".5"/>'
      const road = wide
        ? line(islands[0][0], 0, islands[2][0], 0) +
          islands
            .map(
              ([a], i) =>
                '<circle cx="' +
                u(a) +
                '" cy="190" r="74" fill="#4d918577" stroke="#80b8a8"/><text x="' +
                u(a) +
                '" y="168" text-anchor="middle">' +
                ['西岭驿', '石梁岭', '山道关口'][i] +
                '</text>',
            )
            .join('')
        : big
          ? [-34, 0, 34].map((a) => line(cx + a, 0, cx + a, -73)).join('') +
            [-16, -35, -54, -73]
              .map((b) => line(cx - 34, b, cx + 34, b))
              .join('')
          : tab === 'surface'
            ? line(-40, 0, 40, 0) +
              line(-34, 0, -34, -144) +
              line(-47, -51, -21, -51)
            : line(-30, 0, 30, 0) +
              line(-22, 0, -14, -14) +
              line(-14, -14, 14, -14) +
              line(0, -14, 0, has('ruin') ? -44 : -25)
      body.innerHTML =
        '<div><div class="tabs">' +
        layers
          .map(
            (l) =>
              '<button data-tab="' +
              l +
              '" aria-pressed="' +
              (tab === l) +
              '">' +
              names[l] +
              '</button>',
          )
          .join('') +
        (tab === 'sky'
          ? '<button data-zoom>' +
            (wide ? '西岭详图' : '山道全图') +
            '</button>'
          : '') +
        '</div>' +
        '<svg viewBox="0 0 520 380" aria-label="北朝上，数字对应地点序号"><text x="20" y="32">↑ 北　' +
        (big ? '西岭详图 · 向东过桥至山道关口' : names[tab]) +
        '</text>' +
        road +
        pads
          .map(
            (r) =>
              '<rect x="' +
              (u(r.x) - 5) +
              '" y="' +
              (v(r.z) - 5) +
              '" width="10" height="10" fill="#ffe58c"/>',
          )
          .join('') +
        world.portals
          .filter((t) => t.from.layer === tab)
          .map((t) => {
            const [a, , b] = world.layers[tab].anchors[t.from.id]
            return (
              '<text x="' +
              u(a) +
              '" y="' +
              (v(b) + 24) +
              '" text-anchor="middle">↗ ' +
              names[t.to.layer] +
              '</text>'
            )
          })
          .join('') +
        (wide ? [] : local)
          .map(
            (p) =>
              '<g data-track="' +
              p.id +
              '" transform="translate(' +
              u(p.x) +
              ' ' +
              v(p.z) +
              ')"><title>' +
              p.name +
              '</title><circle r="12" fill="' +
              (pin === p ? '#ff9866' : '#ffe3a6') +
              '"/><text text-anchor="middle" y="5" fill="#16393d">' +
              (points.indexOf(p) + 1) +
              '</text></g>',
          )
          .join('') +
        (layer === tab
          ? '<circle cx="' +
            u(x) +
            '" cy="' +
            v(z) +
            '" r="7" fill="#61fff2" stroke="white" stroke-width="2"/>'
          : '') +
        '</svg>' +
        '<p>青点为当前位置　·　方块为路标　·　选地点追踪</p>' +
        '<h3>沿路寻访</h3><div class="tabs">' +
        pads
          .map(
            (r) =>
              '<button data-track="' + r.id + '">' +
              (eligible(r.id) ? '✓ ' : '') + r.name + '</button>',
          )
          .join('') +
        '</div>' +
        (laterToday.length ? '<h3>今日休息至</h3>' : '<p>天色已晚，回村歇息吧。</p>') +
        '<div class="tabs">' +
        laterToday
          .map(
            (h) => '<button data-hour="' + h + '">' + timed(h) + ':00</button>',
          )
          .join('') +
        '</div></div>' +
        '<div class="directory">' +
        (pin ? '<button data-stop>取消追踪 · ' + pin.name + '</button>' : '') +
        layers
          .map(
            (l) =>
              '<h3>' +
              names[l] +
              '</h3>' +
              points
                .filter((p) => p.layer === l)
                .map(
                  (p) =>
                    '<button data-track="' +
                    p.id +
                    '"><b>' +
                    (points.indexOf(p) + 1) +
                    '　' +
                    p.name +
                    '</b><span>' +
                    (has(p.id) ? '✓ ' : '') +
                    p.detail +
                    '</span></button>',
                )
                .join(''),
          )
          .join('') +
        '</div>'
    }
    render()
    body.onclick = (e) => {
      const el = (e.target as Element).closest<HTMLElement>(
        '[data-track],button',
      )
      if (!el) return
      const data = el.dataset
      if (data.zoom !== undefined) {
        overview = !overview
        render()
        return
      }
      if (data.tab) {
        tab = data.tab as LayerId
        render()
        return
      }
      const old = pin,
        m = worldMinutes()
      if (data.hour) {
        const next = Number(data.hour) * 60
        if (!(next > m && next < 1440)) return
        setWorldMinutes(next)
      } else pin = destinations.find((p) => p.id === data.track)
      if (api.save(0, 0)) d.close()
      else {
        pin = old
        setWorldMinutes(m)
        d.querySelector('output')!.textContent = '未能保存，操作已撤销。'
      }
    }
  }
  const door = new T.Mesh(
    new T.BoxGeometry(5.98, 4.5, 0.65),
    new T.MeshStandardMaterial({ color: 0x394959 }),
  )
  door.position.set(0, 2.25, -27.6)
  door.visible = false
  scene.add(door)
  const light = new T.PointLight(0xffb84a, 55, 13)
  light.position.set(-34, 3, -66)
  light.visible = false
  scene.add(light)
  function frame(
    dt: number,
    id: LayerId,
    a: number,
    y: number,
    b: number,
    yaw: number,
    grounded: boolean,
  ) {
    layer = id
    x = a
    z = b
    for (const { model, p } of models)
      model.visible = p.layer === id && visible(p)
    door.visible = layer === 'depths' && !has('ruin')
    light.visible = layer === 'surface' && has('child')
    const dist = (p: { x: number; z: number }) => Math.hypot(p.x - x, p.z - z)
    if (grounded)
      for (const r of routes)
        if (
          r.layer === layer &&
          !eligible(r.id) &&
          dist(r) < 4 &&
          Math.abs(y - r.y) < 1
        ) {
          flags.add('visit:' + r.id)
          api.save(0, 0)
        }
    let msg = clock()
    if (pin) {
      let dest: { name: string; x: number; z: number } = pin
      if (pin.layer !== layer) {
        const next = world.portals.find(
          (p) =>
            p.from.layer === layer &&
            (layer !== 'surface' || p.to.layer === pin!.layer),
        )!
        const [x, , z] = world.layers[layer].anchors[next.from.id]
        dest = { name: '前往' + names[next.to.layer], x, z }
      }
      const dir = Math.round(
        ((Math.atan2(dest.x - x, z - dest.z) - yaw) * 4) / Math.PI,
      )
      msg +=
        '\n' +
        '↑↗→↘↓↙←↖'[((dir % 8) + 8) % 8] +
        ' ' +
        dest.name +
        ' ' +
        Math.round(dist(dest)) +
        ' 米'
    }
    if (compass.textContent !== msg) compass.textContent = msg
    return (
      sites.find(
        (p) =>
          p.layer === id &&
          visible(p) &&
          Math.abs((p.y ?? 0) - y) < 2 &&
          dist(p) <= 3.4,
      ) ?? resident()
    )
  }
  return {
    get locked() {
      return !has('ruin')
    },
    frame,
    interact,
    atlas,
    journal,
    buffs,
    coins,
    get history() {
      return [
        ...flags,
        'clock:' + Math.floor(worldMinutes()),
        ...(pin ? ['pin:' + pin.id] : []),
      ]
    },
    hide() {
      door.visible = false
      for (const { model } of models) model.visible = false
      light.visible = false
    },
    dispose() {
      door.removeFromParent()
      door.geometry.dispose()
      door.material.dispose()
      compass.remove()
      light.removeFromParent()
      light.dispose()
      for (const { model } of models) {
        model.removeFromParent()
        model.traverse((obj) => {
          if (obj instanceof T.InstancedMesh) {
            obj.dispose()
            obj.geometry.dispose()
            obj.material.dispose()
          }
        })
      }
      document
        .querySelectorAll<HTMLDialogElement>('#atlas,#field-dialog')
        .forEach((el) => el.close())
    },
  }
}
