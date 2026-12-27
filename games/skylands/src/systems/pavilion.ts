import {
  pools,
  qualities,
  catalog,
  bonus,
  recommend,
  styles,
  type Collection,
} from './collection.ts'
import { price } from './collection.ts'
interface API {
  state(): Collection
  purchase(id:number): void
  applyStyle(style: number): void
  equip(id: number): void
  upgrade(id: number): void
  close(): void
  fight(): void
}
const inks = ['#dae2d9', '#7fe2a8', '#7cbefa', '#d2a0ff', '#ffce60', '#ff8874']
const paths = [
  'M44 64V19L50 4L56 19V64H44M50 23V60M24 58L50 66L76 58L66 71H34ZM46 73H54V88H46ZM50 87L56 92L50 97L44 92Z',
  'M38 63L47 26L67 6L60 30L50 67ZM51 27L44 59M27 55L43 65L68 64L52 74L35 70ZM38 73L45 75L40 91L33 89ZM36 89L39 95L32 98L29 92Z',
  'M20 17H80V26H20ZM26 26H74V78H26ZM20 78H80V86H20ZM50 32L62 51L50 70L38 51ZM50 41V60M43 51H57',
  'M10 26Q25 17 50 30Q72 17 90 26V76Q70 68 50 80Q25 68 10 76ZM50 30V80M19 35L41 39M19 46L41 50M19 57L41 61M60 40L82 35M60 51L82 46M60 62L82 57',
  'M26 52L13 12L42 32H58L87 12L74 52L88 59L64 73L50 90L36 73L12 59ZM27 29L35 39M73 29L65 39M26 48L42 54L40 60ZM74 48L58 54L60 60ZM45 72H55L50 78ZM50 39L54 45L50 54L46 45Z',
  'M50 66Q20 58 7 22Q40 28 50 53Q70 20 96 17Q81 51 60 62L72 89L51 75L30 92L40 66M52 57Q66 32 50 24L27 23L47 16Q75 12 59 59M24 38L39 53M79 34L64 50',
]
function icon(id: number) {
  return `<svg aria-hidden="true" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" opacity=".46"><circle cx="50" cy="50" r="40"/><circle cx="50" cy="50" r="46" stroke-dasharray="2 5"/><path d="M50 1L99 50L50 99L1 50Z"/></g><path d="${paths[catalog[id].pool * 2 + (id % 2)]}" fill="#132e33" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>`
}
export function pavilion(api: API) {
  const dialog = document.createElement('dialog')
  dialog.id = 'pavilion'
  dialog.setAttribute('aria-label', '兵器坊')
  document.body.append(dialog)
  let pool = 0,
    bag = false,
    rules = false,
    current = -1
  let style = 0
  let nextUpgrade = 0
  function close() {
    if (!dialog.open) return
    dialog.close()
    api.close()
  }
  function render() {
    const c = api.state()
    const items = catalog.filter((item) => item.pool === pool)
    const own = items
      .filter((item) => c.levels[item.id])
      .sort((a, b) => b.rank - a.rank)
    const stock=bag?own:items
    if(!stock.some(item=>item.id===current))
      current=bag?(c.slots[pool]!==-1?c.slots[pool]:own[0]?.id??-1):items[0].id
    function card(id:number){
      const item=catalog[id],lv=c.levels[id]
      const tag=c.slots[pool]===id?'已装备':lv?'Lv.'+lv:price(id)+' 碎银'
      return `<button class="slip" style="--ink:${inks[item.rank]}" data-id="${id}" aria-pressed="${id===current}"><small>${qualities[item.rank]} · ${tag}</small>${icon(id)}<b>${item.name}</b><span>${bonus(id,lv)}</span></button>`
    }
    const ids=stock.map(item=>item.id)
    const selected=catalog[current],lv=c.levels[current]
    const plan = recommend(c, style)
    const matched = plan.every((id, i) => id === c.slots[i])
    const describe = (id: number) => id < 0 ? '未装备' :
      `${catalog[id].name} · ${bonus(id, c.levels[id])}`
    const preview = bag ? `<section class="loadout">
      <div class="preset"><b>推荐配装</b>
        ${styles.map(({name}, i) => `<button data-style="${i}" aria-pressed="${style === i}">${name}</button>`).join('')}
        <button class="glow" data-op="apply" ${matched ? 'disabled' : ''}>${matched ? plan.some(id => id >= 0) ? '已装备此套' : '暂无装备' : '一键装备'}</button>
      </div>
      <div class="plan">${plan.map((id, i) => `<div>
        <small>${pools[i]} · ${id < 0 ? '暂无装备' : c.slots[i] === id ? '已装备' : '推荐'}</small>
        ${id < 0 ? '' : `<strong>${catalog[id].name}　Lv.${c.levels[id]}</strong><span>${bonus(id, c.levels[id])}</span>`}
      </div>`).join('')}</div>
    </section>` : ''
    const bar = bag
        ? selected
          ? `<div class="compare"><div>当前　${describe(c.slots[pool])}</div>${current === c.slots[pool] ? '' : `<div>换上　${describe(current)}</div>`}${lv === 5 ? '' : `<small>强化后　${bonus(current, lv + 1)}</small>`}</div><button data-op="equip" ${current === c.slots[pool] ? 'disabled' : ''}>${current === c.slots[pool] ? '已装备' : '装备'}</button><button data-op="upgrade" class="glow" ${lv === 5 ? 'disabled' : ''}>${lv === 5 ? '已满级' : '强化 · ' + lv * 2 + ' 精铁'}</button>`
          : '<button data-op="return" class="glow">前往选购</button>'
        : `${c.free?'<button class="glow" data-op="starter">领取新手行装</button>':''}
          ${lv?'<button data-op="bag">前往装备</button>':`<button class="glow" data-op="buy">购入${selected.name} · ${price(current)} 碎银</button>`}
          <button data-op="iron">精铁 × 4 · 60 碎银</button>`
    dialog.innerHTML = `<div class="hall">
   <div class="top"><h1>兵器坊</h1><span>◆　碎银 ${c.stones}　 ◇　精铁 ${c.shards}</span><button data-op="rules">${rules ? '收起说明' : '坊规'}</button><button data-op="exit" aria-label="关闭">×</button></div>
   <div class="shelves">${pools.map((name,i)=>`<button data-op="${i}" aria-pressed="${i===pool}">${name}</button>`).join('')}<button data-op="${bag?'return':'bag'}">${bag?'返回选购':'装备背包'}</button></div>
   ${preview||`<div class="subtitle">${c.free?'新手行装含松纹剑、扫叶式、黄猎犬及精铁四枚。':'点选货物查看价格，购入后可在背包装备。'}　${pools[pool]}已得 ${own.length} / 12</div>`}
   ${rules?'<div class="rules">每人限领一套新手行装，自动填入空装备栏。每件货物明码标价，只可购入一次。消耗精铁可强化至五级。<br>兵刃影响攻击，武学强化横扫或调息，随行猎犬与信鸽有助于进攻或防守。黑风寨每关都有赏银。</div>':''}
   <div class="grid ${ids.length === 1 ? 'solo' : ''}">${ids.map(card).join('') || '<p>尚未置办这类行装</p>'}</div>
   <output role="status"></output>
   <div class="commands">${bar}<button data-op="fight">讨伐黑风寨</button></div></div>`
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  dialog.onclick = (e) => {
    const b = (e.target as Element).closest('button')
    if (!b || b.disabled) return
    const op = b.dataset.op
    try {
      if (op === 'exit') return close()
      if (op === 'fight') return api.fight()
      let feedback=''
      if(op==='starter'||op==='iron'||op==='buy'){
        const item=op==='starter'?-1:op==='iron'?-2:current
        api.purchase(item)
        if(op==='starter'){bag=true;current=pool*12;feedback='行装已领，空装备栏已自动配齐。精铁 +4'}
        else if(op==='iron'){feedback='购得精铁 × 4'}
        else {bag=true;feedback='购得'+catalog[current].name+'，请选择装备。'}
      } else if (b.dataset.style !== undefined) {
        style = Number(b.dataset.style)
      } else if (op === 'apply') {
        api.applyStyle(style)
        current = api.state().slots[pool]
      } else if (op === 'rules') {
        rules = !rules
        render()
        return
      } else if (op === 'upgrade') {
        if (performance.now() < nextUpgrade) return
        api.upgrade(current)
        nextUpgrade = performance.now() + 450
      } else if (op === 'equip') api.equip(current)
      else if (b.dataset.id) current = Number(b.dataset.id)
      else {
        if (op === 'bag' || op === 'return') bag = op === 'bag'
        else {
          pool = Number(op)
          current = -1
        }
      }
      rules = false
      render()
      dialog.querySelector("output")!.textContent=feedback
    } catch (err) {
      dialog.querySelector('output')!.textContent =
        err instanceof Error ? err.message : '本次操作未完成'
    }
  }
  return {
    open(inventory = false) {
      if (dialog.open) return
      bag = inventory
      pool=0; dialog.scrollTop=0
      rules = false
      current = -1
      render()
      dialog.showModal()
    },
    close,
    active: () => dialog.open,
    dispose() {
      close()
      dialog.remove()
    },
  }
}
