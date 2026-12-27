import { prices, type Market } from './market.ts'
import { customers, quote, yardPlaces, type Yard } from './yard.ts'
import { destinations, type Place, type Folk } from './folk.ts'
import { errand, type Life } from './life.ts'
import { worldMinutes } from '../effects/weather.ts'
import { keyLabel } from '../core/settings.ts'
import { fresh, catalog, bonus } from './collection.ts'
import * as T from 'three'
import { createMarker } from '../art/quest.ts'
import {
  targets,
  progress,
  quests,
  dialogue,
  inscription,
  type Target,
} from './story.ts'
import { world } from '../../data/layers/index.ts'
import type { LayerId } from '../../contracts/world.ts'
const routes = { ...destinations, ...yardPlaces }

const tabs = { KeyJ: '日记', KeyB: '背包', KeyC: '角色', KeyK: '武学' }
const directions = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖']
const valuables: Record<string, string> = {
  鲜鱼: '煮汤或卖给沈掌柜',
  鱼汤: '送桂婶或带去溪市',
  青菜: '溪市酒楼收购',
  菜种: '回村播种',
  谷子: '播种、喂鸡鸭或摆摊',
  禽蛋: '县门外摆摊卖蛋',
  货签: '核对赈粮去向',
  账页: '查清私运账目',
  止血草: '救治受伤车夫',
  药箱: '交给采药人阿芷',
  碎银: '购置行装',
  铜钱: '旅途所得',
}

export function createChapter(
  scene: T.Scene,
  history: readonly string[],
  save: (income?: number) => void,
  clear: () => void,
  hasRelic = () => false,
  collection = () => fresh(),
  manage: () => void,
  field: () => { coins: () => number; journal: (key: string) => string },
  life: () => Life,
  folk: () => Folk,
  yard: () => Yard,
  market: () => Market,
  rest: () => void,
) {
  let state = progress(history)
  const root = document.createElement('section')
  root.id = 'chapter'
  root.innerHTML = `
    <div id="quest"><small></small><h2></h2><p></p><strong></strong><progress max="100"></progress><nav aria-label="生计指路"></nav><div></div></div>
    <output id="gain" hidden></output>
    <dialog id="journal" aria-labelledby="journalTitle"></dialog>`
  document.querySelector('main')!.append(root)
  const quest = root.querySelector<HTMLElement>('#quest')!
  const goal = quest.querySelector('p')!
  const compass = quest.querySelector('strong')!
  const gain = root.querySelector('output')!
  const journal = root.querySelector('dialog')!
  const models = targets.map((target) => {
    const mesh = createMarker(target.kind)
    mesh.position.set(target.x, 0.04, target.z)
    mesh.visible = false
    scene.add(mesh)
    return { mesh, target }
  })
  let layer: LayerId | undefined
  let nearby: Target | undefined
  let timer = 0
  let home = false
  function message(text: string) {
    gain.textContent = text
    gain.hidden = false
    clearTimeout(timer)
    timer = window.setTimeout(() => (gain.hidden = true), 3200)
  }
  function update() {
    for (const { mesh, target } of models)
      mesh.visible = target.layer === layer && state.active.includes(target)
  }
  function commit(target: Target) {
    const before = state
    state = progress([...state.events, target.id])
    if (state.events.length === before.events.length) return
    journal.close()
    nearby = undefined
    update()
    save((state.bag.碎银 ?? 0) - (before.bag.碎银 ?? 0))
    const rewards = Object.entries(state.bag).flatMap(([name, count]) => {
      const added = count - (before.bag[name] ?? 0)
      return added > 0 ? [name + ' +' + added] : []
    })
    if (state.xp > before.xp) rewards.unshift('阅历 +' + (state.xp - before.xp))
    if (target.id === 'seal') rewards.unshift('获得入宫腰牌')
    gain.textContent = rewards.join('　')
    gain.hidden = false
    clearTimeout(timer)
    timer = window.setTimeout(() => (gain.hidden = true), 3200)
  }
  function open(title: string, content: string) {
    clear()
    journal.innerHTML = `<small>溪水人家　·　日用簿</small><h2 id="journalTitle">${title}</h2>${content}<div class="actions"></div>`
    const actions = journal.querySelector<HTMLElement>('.actions')!
    const add = (text: string, callback: () => void) => {
      const b = document.createElement('button')
      b.textContent = text
      b.onclick = callback
      actions.append(b)
      return b
    }
    return {
      add,
      display() {
        add('关闭 · Esc', () => journal.close())
        if (!journal.open) journal.showModal()
        actions.querySelector('button')!.focus({preventScroll:true})
        journal.scrollTop = 0
      },
    }
  }
  function interact() {
    const t = nearby
    if (!t) return
    const info = dialogue[t.id]
    if (!info) {
      commit(t)
      return
    }
    const panel = open(
      t.name,
      `<p>${info[0]}</p><p class="feedback" role="status"></p>`,
    )
    if (t.id === 'altar') {
      const wrong = () =>
        (journal.querySelector('.feedback')!.textContent =
          '暗柜未开，证物仍在。路牌写道「' + inscription + '」')
      panel.add('先拨右扣', wrong)
      panel.add(info[1], () => commit(t))
      panel.add('强行撬锁', wrong)
    } else panel.add(info[1], () => commit(t))
    panel.display()
  }
  function panel(key: keyof typeof tabs) {
    const l = life()
    const m = market()
    const price = prices(m, worldMinutes())
    let content = ''
    if (key === 'KeyJ') {
      content = `<h3>第 ${l.day} 日 · 溪头村</h3><p>自家菜畦在村口石路东侧。沿路往北四十二米到溪市，沈掌柜早六点到傍晚六点收菜。两筐青菜 ${price.vegetables} 文，一包种子十文。</p>
        <h3>溪市行情 · ${price.rain?"雨中热汤俏销":"晴雾常市"}</h3><p>存货越多，收价越低。每日结算乡邻用量，次晨补种、谷和蛋。青菜 ${m.vegetables} 担，鱼 ${m.sell} 尾，汤 ${m.soup} 碗，种 ${m.seeds} 包，谷 ${m.grain*2} 份，蛋 ${m.egg} 枚。雨中浇田，每茬多收一份谷。</p>
        <p>已送 ${l.sold} 趟。${l.yesterday === 'neighbor' ? '昨日桂婶替酒楼供了菜。' : l.yesterday === 'player' ? '昨日沈掌柜收了你的菜。' : '若没去送菜，傍晚五点桂婶会让阿满挑菜进城。'}</p>
        <h3>井北小院 · ${yard().house ? '自有' : '借住'}</h3>
        <p>从村口沿石路北行十八米。留一份谷子播种，浇水后隔夜成熟。母鸡每天吃一份谷子，添鸭后共吃两份。喂过后次日去窝里捡蛋。</p>
        <h3>县门外摆摊</h3><p>从院子沿路向北二十一米，早六点至傍晚六点可卖蛋和谷子。照顾三回客人所需，熟客每笔多付一文。送桂婶两回汤，她会帮你招揽生意，每笔再多两文。</p>
        <h3>望溪桥边</h3><p>过县门，往北到桥南借竿。每日可钓三尾，今天已钓 ${folk().caught} 尾。鲜鱼每尾 ${price.sell} 文。</p>
        <h3>桂婶的灶台</h3><p>村口井北的灶台，一尾鲜鱼、两筐青菜能煮两碗汤。每碗卖 ${price.soup} 文，也可以送桂婶一碗。她见你缺种，次日就来帮忙。</p>
        <p>已送汤 ${folk().favor} 次。${folk().gifted ? '今日已送，桂婶让你明早看看菜地。' : ''}</p>
        <details><summary>可选委托 · 驿路疑案</summary>` + quests
        .map(
          (q, i) =>
            `<div class="line ${i === state.stage ? 'current' : ''}"><b>${i + 1} · ${q.title}</b><span>${i < state.stage ? '已完成' : i === state.stage ? '进行中' : '未开启'}</span></div>`,
        )
        .join('')
      content += `<p>${quests[state.stage]?.goal ?? '结案'}</p>`
      if (state.events.includes('tablet'))
        content += '<p>路牌暗记　' + inscription + '</p>'
      if (state.stage >= 3)
        content +=
          '<p>支线 · 遗失的药箱　' +
          (state.events.includes('thanks')
            ? '已归还'
            : state.events.includes('letter')
              ? '带回官道东口交给阿芷'
              : '在县城官道正中向北走十米，找到药箱交还阿芷。') +
          '</p>'
      content += '</details>'
    } else if (key === 'KeyB') {
      content =
        (hasRelic()
          ? '<div class="line"><b>平寇令 × 1</b><span>剿匪凭证 · 已装备</span></div>'
          : '') +
          Object.entries({
            ...state.bag,
            鲜鱼: folk().fish,
            鱼汤: folk().soup,
            青菜: l.veg,
            谷子: yard().grain,
            禽蛋: yard().eggs,
            谷香蛋饼: Number(yard().meal===1),
            菜种: Number(l.seed && l.harvested),
            铜钱: field?.().coins() ?? state.bag.铜钱 ?? 0,
          })
            .filter(([name, n]) => name !== '碎银' && n > 0)
            .map(
              ([name, n]) =>
                `<div class="line"><b>${name} × ${n}</b><span>${valuables[name]}</span></div>`,
            )
            .join('') || '<p>行囊尚空。接受委托后，靠近标记按 E 收集物品。</p>'
      content += '<p>任务材料在交付时自动使用。</p>'
    } else if (key === 'KeyC') {
      content = `<h3>溪头村百姓 · 第 ${l.day} 日</h3><p>给酒楼送菜 ${l.sold} 趟　·　生计净收入 ${l.coins + yard().net} 文</p><p>${yard().house ? '自有小院' : '借住小院'} · 母鸡一只${yard().duck ? '、鸭一只' : ''}</p><p>市集 · 按需售货 ${yard().orders} 次${yard().orders >= 3 ? '，街坊常来捧场' : ''}</p><p>沈掌柜 · ${l.sold > 2 ? '老主顾' : l.sold ? '相识' : '未曾来往'}</p><p>桂婶 · ${folk().favor >= 3 ? '亲如一家' : folk().favor ? '常来常往' : '街坊'}　送汤 ${folk().favor} 次</p><p>江湖阅历 ${state.xp}</p>`
      content += '<h3>南市往来簿</h3>' + customers.map(([name, goods], index) =>
        `<div class="line"><b>${name} · ${goods === 'egg' ? '收蛋' : '收谷'}</b><span>${['未相识','相识','熟识','老主顾'][yard().ties[index]]}</span></div>`
      ).join('') + '<p>卖给客人想买的货，他下次来还会记得。</p>'
    } else {
      content = `<h3>驿路寻踪 · ${state.stage === 7 ? '已获线索' : '待破案'}</h3><p>破案后巡检会标出京郊和矿场藏匣，方位显示在任务栏和小地图上。</p>`
      if (state.stage === 7)
        content +=
          '<p>已寻获 ' +
          ['wind', 'moon'].filter((id) => state.events.includes(id)).length +
          ' / 2</p>'
    }
    if (key === 'KeyJ')
      content +=
        `<h3>石磨坊 · ${['备料','已包好','今日已交饼'][yard().meal]}</h3><p>小院往北十米，用两份谷、一枚蛋摊饼。每天可做一张，到南市交给当前客人，占一单。没送完可留到明天。</p>`
    const c = collection()
    if (key === 'KeyB' || key === 'KeyK') {
      content +=
        '<h3>兵器坊 · 随身行装</h3><p>碎银 × ' +
        c.stones +
        '　精铁 × ' +
        c.shards +
        '</p>'
      for (const id of c.slots)
        if (id >= 0)
          content +=
            '<div class="line"><b>' +
            catalog[id].name +
            ' · ' +
            c.levels[id] +
            '级</b><span>' +
            bonus(id, c.levels[id]) +
            '</span></div>'
    }
    if (key === 'KeyJ')
      content +=
        `<p>按 ${keyLabel('KeyT')} 跟着路标送饼。雨天多得四文，熟客每级多付两文。</p>`
    content += field?.().journal(key) ?? ''
    const ui = open(tabs[key], content)
    if (manage && (key === 'KeyB' || key === 'KeyK'))
      ui.add('管理配装', () => {
        journal.close()
        manage()
      })
    if (key === 'KeyJ' && home)
      ui.add('在家歇到明早', () => { journal.close(); rest() })
    ui.display()
  }
  let destination: Place | keyof typeof yardPlaces | undefined
  const nav = quest.querySelector('nav')!
  for (const [id, label] of [['farm','农事'], ['yard','小院'], ['mill','送饼'], ['stall','摆摊'], ['river','钓鱼'], ['kitchen','煮汤'], ['market','赶集']] as const) {
    const button = document.createElement('button')
    button.textContent = label
    button.dataset.route = id
    button.setAttribute('aria-pressed', String(id === 'farm'))
    button.onclick = () => {
      destination = id === 'farm' ? undefined : id
      for (const link of nav.children) link.setAttribute('aria-pressed', String(link === button))
      button.blur()
    }
    nav.append(button)
  }
  const bindings = new AbortController()
  for (const [key, text] of Object.entries(tabs)) {
    const b = document.createElement('button')
    const label = () => {
      b.textContent = keyLabel(key) + ' ' + text
    }
    label()
    window.addEventListener('skylands-options', label, {
      signal: bindings.signal,
    })
    b.onclick = () => panel(key as keyof typeof tabs)
    quest.querySelector('div')!.append(b)
  }
  update()
  function frame(id: LayerId, x: number, z: number, yaw: number) {
    if (id !== layer) {
      layer = id
      update()
    }
    const dist = (t: { x: number; z: number }) => Math.hypot(t.x - x, t.z - z)
    const local = state.active
      .filter((t) => t.layer === id)
      .sort((a, b) => dist(a) - dist(b))
    nearby = local.find((t) => dist(t) <= (t.id === 'elder' ? 1.65 : 2.6))
    home = id === 'surface' && Math.hypot(x + 32, z + 7) <= 3.8
    const l = life()
    const f = folk()
    const price = prices(market(),worldMinutes())
    const farm = errand(l, worldMinutes(), f.gifted,price.vegetables)
    const y = yard()
    // Resolve from the ledger on every frame, including after re-entering the village.
    const baking = destination === 'mill'
    const task = baking && y.meal === 1 ? routes.stall : destination ? routes[destination] : farm
    const step = ['harvest','sell','seed','sleep'].indexOf(farm.action)
    const closed = worldMinutes() < 360 || worldMinutes() >= 1080
    const buyer = quote(y,l.day,f.favor)
    const detail = baking
      ? y.meal === 2 ? '今日已交饼，明日再开磨'
      : y.meal === 1 ? closed || y.sales >= buyer.limit ? '饼已包好，明早六点再送' : '把蛋饼交给' + buyer.customer
      : '备两份谷、一枚蛋，到石磨坊摊饼'
      : destination === 'yard'
      ? ['留一份谷子播种','给谷田浇水','隔夜可收谷','谷子熟了，去收割'][y.crop] + (y.nest ? ' · 待捡蛋' : y.fed ? ' · 已喂' : ' · 待喂')
      : destination === 'stall' ? (closed ? '明早六点开市' : y.sales >= buyer.limit ? '今日已售罄' : buyer.customer + '想买' + (buyer.wants === 'egg' ? '蛋' : '谷子') + ' · ' + y.sales + '/' + buyer.limit)
      : destination === 'river' ? '今日已钓 ' + f.caught + '/3 尾 · ' + (f.caught < 3 ? '桥南借竿' : '明日再来')
      : destination === 'market' ? (closed ? '已收摊 · 早六点开市' : `鲜鱼 ${price.sell} 文 · 汤 ${price.soup} 文`)
      : destination === 'kitchen' ? '鲜鱼 ' + f.fish + ' 尾 · 鱼汤 ' + f.soup + ' 碗'
      : task.label
    const summary = '第' + l.day + '日 · 菜' + l.veg + '筐 · ' + field().coins() + '文'
    const small = quest.querySelector('small')!
    if (small.textContent !== summary) small.textContent = summary
    const title = quest.querySelector('h2')!
    if (title.textContent !== task.name) title.textContent = task.name
    if (goal.textContent !== detail) goal.textContent = detail
    const bar = quest.querySelector('progress')!
    const value = baking ? y.meal * 50 : destination === 'yard' ? y.crop * 100 / 3
      : destination === 'stall' ? y.sales * 100 / buyer.limit
      : destination === 'river' ? f.caught * 100 / 3
      : destination === 'kitchen' ? (f.gifted ? 100 : f.soup ? 75 : (Number(f.fish > 0) + Number(l.veg > 0))*25)
      : destination === 'market' ? (closed ? 0 : 100) : step * 25
    if (bar.value !== value) bar.value = value
    const [a,,b] = id === 'surface' ? [task.x,0,task.z] :
      world.layers[id].anchors[world.portals.find(p => p.from.layer === id)!.from.id]
    const dir = Math.round(((Math.atan2(a-x,z-b)-yaw)*4)/Math.PI)
    const text = directions[((dir % 8)+8)%8] + '　' +
      (id === 'surface' ? destination ? '前往' : ['采收','赶集','买种','回家'][step] : '回溪水县') +
      '　' + Math.round(Math.hypot(a-x,b-z)) + ' 米'
    if (compass.textContent !== text) compass.textContent = text
    if (id === 'surface') local.unshift({ ...task, id: 'life', kind: 'villager', layer: id })
    return { nearby, local }
  }
  return {
    message,
    trackMeal() {
      nav.querySelector<HTMLButtonElement>('[data-route=mill]')!.click()
    },
    setTravelling(active: boolean) {
      root.inert = active
      if (active) for (const { mesh } of models) mesh.visible = false
      else update()
    },
    frame,
    interact,
    get events() {
      return state.events
    },
    get paused() {
      return journal.open
    },
    key(code: string) {
      if (Object.hasOwn(tabs, code)) {
        if (!journal.open) panel(code as keyof typeof tabs)
        else journal.close()
        return true
      }
      return false
    },
    dispose() {
      clearTimeout(timer)
      bindings.abort()
      root.remove()
      const shared = new Set<{ dispose(): void }>()
      for (const { mesh } of models) {
        scene.remove(mesh)
        mesh.traverse((node) => {
          if (node instanceof T.InstancedMesh) {
            node.dispose()
            shared.add(node.geometry)
            shared.add(node.material)
          }
        })
      }
      shared.forEach((item) => item.dispose())
    },
  }
}
