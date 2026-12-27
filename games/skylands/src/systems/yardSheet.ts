import { climate } from '../effects/weather.ts'
import { prices, room, type Market } from './market.ts'
import { sheet } from '../core/settings.ts'
import { grainCost, isOpen, quote, type Work, type Yard } from './yard.ts'

type Ledger = { market: Market; yard: Yard; coins: number; day: number; favor: number; minutes: number }

// The sky and foothills stay fixed. Ears of millet, birds, gate and awning
// reflect the current household, without loading extra scene assets.
function landscape(y: Yard, market: boolean, minutes: number) {
  const {period, weather, daylight} = climate(Math.floor(minutes), 'surface')
  const drizzle = weather === '雨' ? Array.from({length:42}, (_,i) =>
    `<path d="M${i*12} ${(i*37)%97}l-4 10" stroke="#def6ff" stroke-width="1.6"/>`).join('') : ''
  const millet = Array.from({ length: 12 }, (_, i) => {
    const h = [0, 6, 12, 24][y.crop] + (i % 3) * 2
    return `<g transform="translate(${29 + 11*i} ${95 - i%2*7})">
      <path fill="none" stroke="#68743e" stroke-width="2" d="M0 0v-${h}m0 ${h*.75}l-6 -6m6 4l5 -7"/>
      ${y.crop === 3 ? `<path d="M0 -${h}q5 -10 8 2" stroke="#ffdc74" stroke-width="5" fill="none"/>` : ''}
    </g>`
  }).join('')
  return `<svg aria-hidden="true" viewBox="0 0 480 105" preserveAspectRatio="xMidYMid slice">
    <rect width="480" height="105" fill="#eec785"/>
    <circle cx="102" cy="31" r="23" fill="#fff2ba"/>
    <path fill="#99a68c" d="M0 68V28l55 12 31 15 63-24 52 12 97-36 77 41 105-26v46Z"/>
    <path fill="#5b8377" d="M0 66V44l48-9 75 24 72-17 41 13 49-24 41 16 69-32 85 26v25Z"/>
    <path fill="#345d55" d="M0 77V34l70 21 41 10 78-3 68-14 86 25 137-38v42Z"/>
    <path d="M53 20q6-2 8 3 5-5 10-4m10-8q4-1 6 3l6-4" stroke="#555a42" stroke-width="1.7" fill="none"/>
    <path fill="#b4ad58" d="M0 65Q252 57 480 69v36H0Z"/>
    <path fill="#6a823f" d="M0 73q141 6 211 30l269-27v29H0Z"/>
    <path fill="#d9b66e" d="M283 69q-91 2-142 36h120q-53-15 22-36"/>
    <path fill="#563522" d="M260 39h109v36H260Z"/>
    <path fill="#ecce97" d="M264 42h25v31h-25zm47 0h54v31h-54Z"/>
    <path fill="${y.house ? '#28464a' : '#8f5b31'}" d="M241 42q15-4 32-25h76q15 18 35 24l-9 5H255Z"/>
    <path d="M266 16h88M251 42h124" stroke="#593727" stroke-width="4"/>
    <path d="M320 50h36v13h-36Z" fill="#78512b"/>
    <path d="M323 54h30m-30 5h30m-23-9v13m8-13v13m8-13v13" stroke="#f8bb68" stroke-width="2"/>
    ${y.house ? '<g fill="#bf4025"><circle cx="281" cy="49" r="6"/><circle cx="315" cy="49" r="6"/></g>' : ''}
    <path d="M434 80l-5-46m1 15 26-21m-21 30-24-21" stroke="#5d3a26" stroke-width="6"/>
    <path d="M386 41l13-17 17-2 4-14 35-2 8 12 17 3v24l-23-5-15-7-18 16Z" fill="#9e4929"/>
    <path d="M403 24l14-8 12 1 5-10 23 2 12 14-32 3Z" fill="#d37533"/>
    ${market ? `<path d="M53 33v62m104-62v62" stroke="#61351e" stroke-width="6"/>
      <path d="M36 47l25-28h90l23 28v5H36Z" fill="#a43622"/>
      <path d="M59 52l18-33h14L80 52zm38 0 3-33h12l3 33zm36 0-12-33h14l17 33Z" fill="#ffe1a0"/>
      <path d="M44 72h123v23H44Z" fill="#864829"/>
      <path d="M39 71h133" stroke="#492c21" stroke-width="5"/>
      <g fill="#fff1c4"><ellipse cx="66" cy="64" rx="5" ry="6"/><ellipse cx="76" cy="64" rx="5" ry="6"/><ellipse cx="86" cy="64" rx="5" ry="6"/></g>
      <path d="M104 69q25-35 48 0" fill="#ffca56"/>` :
      `<path fill="${y.crop===2?'#6a8b79':'#8b562c'}" d="M28 78h140l-24 22H4Z"/>${y.crop ? millet : ''}`}
    <g transform="translate(287 90)">
      <path d="M-5-3v7m7-7v7" stroke="#93401d" stroke-width="2"/>
      <path d="M-13-21-5-15h13l2-6h7v11L8-2H-5Z" fill="#fff2c7"/>
      <path fill="#b92f20" d="M9-21v-4h3v-3h3v3h3v4Z"/>
      <path fill="#d57e20" d="M17-18l6 2-6 2Z"/><circle cx="14" cy="-18" r="1.3"/>
    </g>
    ${y.duck ? `<path d="M222 86q19 3 19-8h8q1 16-12 16t-15-8" fill="#fff6cd"/>
      <circle cx="245" cy="78" r="6" fill="#255a4c"/><path d="M250 78h8v3h-8Z" fill="#d67b2d"/>` : ''}
    <rect width="480" height="105" fill="#142938" opacity="${(1-daylight)*.58+(drizzle ? .2 : 0)}"/>
    ${drizzle}
    <rect x="8" y="8" width="94" height="24" rx="4" fill="#183936"/>
    <text x="55" y="25" font-size="14" text-anchor="middle" fill="#fff2c4">${period} · ${weather}</text>
  </svg>`
}

export function openYard(
  place: 'yard' | 'stall' | 'mill',
  get: () => Ledger,
  run: (action: Work) => boolean,
  clear: () => void,
) {
  if (document.querySelector('#yard[open]')) return
  clear()
  const mill = place === 'mill'
  const market = place === 'stall'
  const dialog = sheet('yard', '', '', '<div class="yard-view"></div><div class="yard-grid"></div>')
  const view = dialog.querySelector<HTMLElement>('.yard-view')!
  const grid = dialog.querySelector<HTMLElement>('.yard-grid')!
  const message = dialog.querySelector('output')!
  dialog.querySelector<HTMLButtonElement>('[data-close]')!.dataset.act = 'close'
  dialog.onkeydown = event => {
    event.stopPropagation()
    if (event.repeat && ['Space', 'Enter'].includes(event.code)) event.preventDefault()
  }

  function render(note = '', confirm = false) {
    const {yard: y, market: stock, coins, day, favor, minutes} = get()
    const rate = prices(stock, minutes)
    const q = quote(y, day, favor, rate)
    const feed = y.duck ? 2 : 1
    const harvest = (y.house ? 7 : 5) + stock.bonus
    const open = isOpen(minutes)
    const sold = y.sales >= q.limit
    dialog.querySelector('small')!.textContent = (market ? '县门南市' : '溪头村') + '　/　第' + day + '日'
    dialog.querySelector('h2')!.textContent = mill ? '石磨坊 · 谷香蛋饼' : market ? '自家货摊' : y.house ? '我的小院' : '借住的小院'
    view.innerHTML = landscape(y, market, minutes) + `<div class="yard-stock">
      <span>铜钱<b>${coins} 文</b></span><span>谷子<b>${y.grain} 份</b></span>
      <span>禽蛋<b>${y.eggs} 枚</b></span><span>${market?'今日成交':'窝中待捡'}<b>${market ? y.sales + ' / ' + q.limit : y.nest + ' 枚'}</b></span>
    </div>`
    message.textContent = note || (!mill && !market && !confirm && day===1 && !y.crop && !y.fed ? '播种、浇水、喂鸡，歇一夜就能收谷捡蛋。' : '')
    grid.replaceChildren()
    function button(id: Work | 'confirm' | 'cancel', label: string, detail: string, disabled=false, bright=false) {
      const b = document.createElement('button')
      b.dataset.act = id
      b.disabled = disabled
      b.classList.toggle('bright', bright)
      b.innerHTML = `<b>${label}</b><span>${detail}</span>`
      b.onclick = () => {
        if (b.disabled || !b.isConnected || !dialog.open) return
        if (id === 'house') return render('', true)
        if (id === 'cancel') return render()
        const action = id === 'confirm' ? 'house' : id
        if (!run(action)) return render('未能保存，本次操作已撤销。')
        const lines: Record<Work, string> = {
          sow: '谷种下了地，还要浇水才能长好。', water: rate.rain ? '雨水润田，这一茬多收一份谷。' : '地已浇透，明早就能收谷。',
          reap: `收下 ${harvest} 份谷子。留点口粮给家禽吧。`,
          collect: `捡了 ${y.nest} 枚禽蛋，可以带去县门南市摆摊。`,
          feed: '食槽添满了，明早来窝里捡蛋吧。', buy: `花了 ${grainCost} 文，添了两份谷子。`,
          bake: '蛋饼包好了。沿石路向北走十一米，到自家摊位交饼。',
          deliver: `${q.customer}付了 ${q.meal} 文。「${q.thanks}」`,
          rest: `天亮了。${y.fed ? '窝里添了 ' + (y.duck ? 3 : 1) + ' 枚蛋。' : ''}${y.crop === 2 ? '谷子熟了。' : ''}`,
          duck: '添了一只鸭，往后每天喂两份谷子。', house: '房契已收好。往后每茬收七份谷，每日能做五笔生意。',
          egg: `${q.customer}付了 ${q.egg} 文，买走一枚蛋。`,
          grain: `${q.customer}付了 ${q.grain} 文，买走两份谷。`,
        }
        render(lines[action])
      }
      grid.append(b)
    }
    if (confirm) {
      view.insertAdjacentHTML('beforeend', '<p>付一百文买下小院？从此每茬收七份谷，每日可做五笔生意。</p>')
      button('cancel','再想想','暂不付钱')
      button('confirm','立契置屋','付 100 文',coins < 100,true)
    } else if (mill) {
      const need = [y.grain<2 ? '谷子' : '', !y.eggs ? '禽蛋' : ''].filter(Boolean).join('、')
      const order = y.meal===2 ? '今日的饼已送到。明早再来开磨。'
        : sold || !open ? '客人已散，包好的饼可以留到明早。'
        : `${q.customer}在南市等饭，眼下出 ${q.meal} 文。`
      view.insertAdjacentHTML('beforeend', `<p>${order}</p><div class="yard-ledger">磨谷调浆，打入鲜蛋，翻面烙至金黄。<br>每日一张，交饼占一笔摊位生意。<br>雨天多给 4 文，每级交情多给 2 文。</div>`)
      button('bake',y.meal===2?'今日已交饼':y.meal?'已包好 · 去南市':'摊一张蛋饼',
        y.meal ? y.meal===1 ? '沿石路北行十一米' : '明日可再做' : need ? '回小院备齐'+need : '用 2 份谷、1 枚蛋',!!y.meal || !!need,true)
    } else if (market) {
      const closed = !open || sold
      const invitation = !open ? '早六点开市，傍晚六点收摊。' : sold ? '今日客人已散，明早再来摆摊。' :
        `${q.customer}「${q.line}」`
      view.insertAdjacentHTML('beforeend', `<p>${invitation}</p><div class="yard-ledger">${rate.rain?"雨中谷贵蛋贱":"市存"} · 谷 ${stock.grain*2} 份 · 蛋 ${stock.egg} 枚<br>${!closed ? (q.visits ? '回头客' : '新客') + ' · 求购' + (q.wants === 'egg' ? '禽蛋' : '谷子') + '<br>' : ''}按需成交 ${y.orders} 笔　·　${y.orders>=3?'熟客每单多付 1 文':'满三笔，往后每单多得 1 文'}<br>${favor>=2?'桂婶引荐，每单多得 2 文':'给桂婶送两回汤，她会帮你揽客'}</div>`)
      if (y.meal===1) button('deliver','交谷香蛋饼',closed ? '明早再来' : `得 ${q.meal} 文 · ${q.visits<3?'交情 +1':'老主顾'}`,closed,true)
      button('egg','卖一枚蛋',`${room(stock,'egg')?'得 '+q.egg+' 文':'已收足'}`,closed || !room(stock,'egg') || !y.eggs,q.wants==='egg')
      button('grain','卖两份谷',`${room(stock,'grain')?'得 '+q.grain+' 文':'已收足'}`,closed || !room(stock,'grain') || y.grain<2,q.wants==='grain')
    } else {
      if (y.crop === 0) button('sow','播种','用 1 份谷',!y.grain,true)
      if (y.crop === 1) button('water','浇水',rate.rain?'借雨浇田 · 多收一份':'井边打水 · 明早成熟',false,true)
      if (y.crop === 2) button('water','田已浇透','明早成熟',true)
      if (y.crop === 3) button('reap','收割',`得 ${harvest} 份谷`,false,true)
      button('feed',y.fed?'已经喂过':y.duck?'喂鸡鸭':'喂鸡',y.fed?'明早捡蛋':`用 ${feed} 份谷`,y.fed || y.grain < feed,true)
      button('collect','捡蛋',y.nest ? `收 ${y.nest} 枚蛋` : '窝里还没有蛋',!y.nest,!!y.nest)
      button('buy','添谷',stock.grain?grainCost+' 文买 2 份 · 余'+stock.grain+'袋':'售罄 · 明早补货',!stock.grain || coins < grainCost)
      button('duck',y.duck?'已养鸭':'添鸭',y.duck?'鸡鸭共下 3 枚蛋':y.fed?'已喂过，明日再添鸭':'24 文 · 每日多喂 1 份',y.duck || y.fed || coins<24)
      button('house',y.house?'已置屋':'买下小院',y.house?'收谷 7 份 · 摊位 5 单':'100 文 · 增产扩摊',y.house || coins<100)
      button('rest','歇到明早',y.crop===1 ? '还没浇水，谷子不会成熟' : !y.fed ? '还没喂食，明早没有新蛋' : '鸡鸣起身，再忙农事')
    }
    grid.querySelector<HTMLButtonElement>('button:enabled')?.focus({preventScroll:true})
  }
  render()
}
