import { room, type Market, type prices } from './market.ts'
import { options, sheet } from '../core/settings.ts'
import type { Life } from './life.ts'
import type { Folk, Trade, Place } from './folk.ts'

type Action = Exclude<Trade, 'rest'>
const locations = {
  river: ['望溪桥南', '临溪垂钓'],
  kitchen: ['溪头村', '桂婶家的灶台'],
  market: ['溪市酒楼', '沈掌柜收鲜'],
}
const replies = {
  vegetables: '两筐青菜',
  seeds: '付了十文，收好这一包菜种，今晚回家播种吧。',
  fish: '竹篓里添了一尾鲜鱼。趁鲜送到溪市，或带回村里煮汤。',
  cook: '鱼汤咕嘟咕嘟地翻着白花。起锅正好两碗。',
  gift: '桂婶笑道「记着婶子呢！明儿要是缺种，我给你留一包。」',
  sell: '一尾鲜鱼',
  soup: '一碗鱼汤',
}

// The bobber dips only during the timed catch window. The text cue works
// independently of animation and shares the same deadline as the button.
const stream = `<div class="stream" aria-hidden="true">
  <svg viewBox="0 0 480 152" preserveAspectRatio="xMidYMid slice">
    <path fill="#99b79d" d="M0 54L0 14l65 10 54-12 40 9L216 2l48 9 31 13 43-10 88 8 54-14v46Z"/>
    <path fill="#436e63" d="M0 48V11l26 7 8 8 24-4 37 9 50 4 11-6 20 3 66 10 42-9 23 1 58-14 75 2 40-16v42Z"/>
    <path fill="#285453" d="M0 44V20l51 10 41 8 72 1 46 8H0ZM480 23l-68 5-35 9-54 4-73 6h230Z"/>
    <g fill="#543a27"><path d="M301 57h80l-14 7h-54Z"/><path d="M318 56q3-26 32-16l10 16Z" fill="#ac7239"/>
      <path d="M318 56q3-27 16 0Z"/><path stroke="#543a27" stroke-width="2" d="M353 49l41 19"/></g>
    <path stroke="#fbecb0" opacity=".55" fill="none" d="M0 48h206m20 0h253M188 55h63m19 9h34m-178 7h44m158 0h52m-291 15h36m200 5h107M7 100h85m27 18h34m200-4h67m-248 22h60m63 0h37"/>
    <path fill="#183e3d" d="M0 123q28-4 66 18l-1-42 13 44-2-32 10 32 17-22-7 23 46 8H0Zm480-20q-34 7-83 41l-17-31 5 26-21-19 12 27-32 5h136Z"/>
    <path stroke="#815837" stroke-width="6" fill="none" d="M-4 62Q84 3 239 19"/>
    <path stroke="#f1bf66" stroke-width="4" fill="none" d="M-4 59Q84 2 239 18"/>
    <path stroke="#815837" stroke-width="5" d="M97 24l2 8m83-18v8"/>
  </svg>
  <i class="float"></i><i class="ripples"></i><i class="window"></i>
</div>`

export function openFolk(
  place: Place,
  get: () => { life: Life; folk: Folk; coins: number; market: Market; price: ReturnType<typeof prices> },
  transact: (action: Trade) => boolean,
  clear: () => void,
): void {
  if (document.querySelector('#folk[open]')) return
  clear()
  const [town, title] = locations[place]
  const dialog = sheet('folk', title, town + '　/　第' + get().life.day + '日',
    `<div class="stocks"></div>${place === 'river' ? stream : ''}
     <p class="voice"></p><div class="choices"></div>`)
  dialog.classList.toggle('still', options.reduced)
  const stocks = dialog.querySelector<HTMLElement>('.stocks')!
  const voice = dialog.querySelector<HTMLElement>('.voice')!
  const choices = dialog.querySelector<HTMLElement>('.choices')!
  const note = dialog.querySelector('output')!
  let timer = 0
  dialog.addEventListener('close', () => {
    // close is queued. New movement or interaction input may already be pending.
    clearTimeout(timer)
  }, {once:true})
  dialog.onkeydown = e => {
    e.stopPropagation()
    if (e.repeat && (e.code === 'Space' || e.code === 'Enter')) e.preventDefault()
  }

  function choose(key: Action | 'cast' | 'pull', label: string, detail: string,
    run: () => void, disabled = false) {
    const button = document.createElement('button')
    button.dataset.act = key
    button.disabled = disabled
    button.innerHTML = `<b>${label}</b><span>${detail}</span>`
    button.onclick = () => {
      if (dialog.open && button.isConnected && !button.disabled) run()
    }
    choices.append(button)
    return button
  }

  function exchange(action: Action) {
    clearTimeout(timer)
    const message = action==='sell' || action==='vegetables' || action==='soup'
      ? replies[action]+'，沈掌柜付了 '+get().price[action]+' 文。' : replies[action]
    render(transact(action) ? message : '未能保存，本次操作已撤销。请重试。')
  }

  function cast() {
    choices.replaceChildren()
    dialog.dataset.stage = 'wait'
    note.textContent = '轻轻放线，等浮漂往下一沉……'
    choose('pull', '等鱼咬钩', '留意浮漂', () => {}, true)
    timer = window.setTimeout(() => {
      if (!dialog.open) return
      dialog.dataset.stage = 'bite'
      note.textContent = '咬钩了！快提竿！'
      choices.replaceChildren()
      const deadline = performance.now() + 2800
      const miss = () => {
        clearTimeout(timer)
        if (dialog.open) render('鱼甩尾溜走了，再抛一竿试试。')
      }
      choose('pull', '提竿', '鱼上钩了', () =>
        performance.now() < deadline ? exchange('fish') : miss()).focus()
      timer = window.setTimeout(miss, 2800)
    }, 1100 + Math.random() * 1800)
  }

  function render(message = '') {
    const {life, folk, coins, market, price} = get()
    dialog.dataset.stage = 'ready'
    stocks.innerHTML = [
      ['青菜', life.veg, '筐'], ['鲜鱼', folk.fish, '尾'],
      ['鱼汤', folk.soup, '碗'], ['铜钱', coins, '文'],
    ].map(([name,n,unit]) => `<div>${name}<b>${n} ${unit}</b></div>`).join('')
    choices.replaceChildren()
    note.textContent = message
    if (place === 'river') {
      const full = folk.caught >= 3
      voice.textContent = full ? '渔翁说「留些小鱼长个头，明日再来吧。」'
        : '渔翁说「别急。等漂尖一沉，立刻提竿！」'
      choose('cast', full ? '今日收竿' : '抛竿', '今日已钓 ' + folk.caught + ' / 3 尾', cast, full)
    } else if (place === 'kitchen') {
      voice.textContent = folk.gifted ? '桂婶捧着热汤说「今儿收过你的心意啦！」'
        : folk.favor ? '桂婶招呼你「老地方，柴火替你添好了。」'
        : '桂婶揭开锅盖「先把鱼煎透，加滚水，快起锅时再下青菜。」'
      choose('cook', '煮两碗鱼汤', '鲜鱼一尾 · 青菜两筐', () => exchange('cook'),
        folk.fish < 1 || life.veg < 2)
      choose('gift', folk.gifted ? '今日已送' : '送桂婶一碗', '邻里情分 ' + folk.favor,
        () => exchange('gift'), folk.gifted || folk.soup < 1)
    } else {
      voice.textContent = (price.rain?'雨天热汤好卖。':'货多价低，明早补货。')+'菜种余 '+market.seeds+' 包。'
      const bid = (k:'sell'|'soup'|'vegetables') => room(market,k)
        ? '得 '+price[k]+' 文 · 还收 '+room(market,k)+' 单' : '已收足 · 明早再来'
      choose('sell', '卖一尾鲜鱼', bid('sell'), () => exchange('sell'), !room(market,'sell') || folk.fish < 1)
      choose('soup', '卖一碗鱼汤', bid('soup'), () => exchange('soup'), !room(market,'soup') || folk.soup < 1)
      choose('vegetables', '卖两筐青菜', bid('vegetables'), () => exchange('vegetables'),
        !room(market,'vegetables') || life.veg !== 2 || life.delivered)
      choose('seeds', '买一包菜种', '付十文', () => exchange('seeds'),
        !market.seeds || life.seed || !!life.veg || coins < 10)
    }
    choices.querySelector<HTMLButtonElement>('button:enabled')?.focus()
  }
  render()
}
