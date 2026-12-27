import { createScore, isMuted } from '../effects/score.ts'

declare global {
  interface Window {
    skylandsDesktop?: {
      quit(): void
      isFullscreen(): Promise<boolean>
      fullscreen(on: boolean): Promise<boolean>
      exportSave(json: string): Promise<boolean>
    }
  }
}

const optionKey = 'skylands.options'
const defaultSettings = {
  music: 58, effects: 74, sensitivity: 100,
  quality: 'high', limit: 60, reduced: false,
  invert: false, large: false, hints: true, assist: false,
  keys: {} as Record<string, string>,
}
type Settings = typeof defaultSettings
export const actions: Record<string,string> = {
  KeyW: '向前', KeyS: '向后', KeyA: '向左', KeyD: '向右',
  KeyE: '交互', Space: '跳跃 / 闪避', ShiftLeft: '疾行 / 闪避', KeyR: '返回安全点',
  KeyJ: '任务 / 连斩', KeyK: '武学 / 格挡', KeyQ: '横扫', KeyT: '追踪送饼',
  KeyB: '背包', KeyC: '角色', KeyM: '舆图 / 战斗静音',
}
const codes = Object.keys(actions)
function allowed(code: unknown): code is string {
  return typeof code === 'string' && /^(Key[A-Z]|Space|ShiftLeft|ShiftRight)$/.test(code)
}
function defaults(): Settings {
  return { ...defaultSettings, keys: Object.fromEntries(codes.map(c=>[c,c])),
    reduced: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches }
}
function load(): Settings {
  const value = defaults()
  try {
    const saved = JSON.parse(localStorage.getItem(optionKey) ?? '{}')
    for (const id of ['invert','large','hints','assist','reduced'] as const)
      if (typeof saved[id] === 'boolean') value[id] = saved[id]
    for (const id of ['music','effects','sensitivity'] as const)
      if (Number.isInteger(saved[id])) value[id] = id === 'sensitivity'
        ? Math.min(200,Math.max(25,saved[id])) : Math.min(100,Math.max(0,saved[id]))
    if (['high','medium','low'].includes(saved.quality)) value.quality=saved.quality
    if ([0,30,60].includes(saved.limit)) value.limit=saved.limit
    const bound = codes.map(c=>saved.keys?.[c])
    if (bound.every(allowed) && new Set(bound).size === codes.length)
      value.keys = Object.fromEntries(codes.map(c=>[c,saved.keys[c]]))
  } catch { /* Always start with working controls, even if preferences are damaged. */ }
  return value
}

export const options = load()
export function actionCode(code: string) {
  return codes.find(c => options.keys[c] === code) ?? (codes.includes(code) ? '' : code)
}
function label(code: string) {
  return code === 'Space' ? '空格' : code === 'ShiftLeft' ? '左 Shift' :
    code === 'ShiftRight' ? '右 Shift' : code.replace(/^Key/,'')
}
export function keyLabel(code: string) {
  return label(options.keys[code] ?? code)
}
export function moveLabel() {
  return ['KeyW','KeyA','KeyS','KeyD'].map(keyLabel).join('')
}
export function preferredSlot() {
  try {
    const slot = Number(localStorage.getItem('skylands.slot'))
    if ([1,2,3].includes(slot)) return slot
  } catch {}
  return 1
}
export function selectSlot(slot: number) {
  try { localStorage.setItem('skylands.slot',String(slot)) } catch {}
}

export type Score = ReturnType<typeof createScore>
let audio: Score | undefined
export function score(): Score {
  if (!audio) {
    audio = createScore()
    audio.volume(options.music / 100, options.effects / 100, isMuted())
  }
  return audio
}
function apply(mute = isMuted()) {
  document.documentElement.classList.toggle('quiet', options.reduced)
  document.documentElement.classList.toggle('large-text', options.large)
  document.documentElement.classList.toggle('no-hints', !options.hints)
  score().volume(options.music/100, options.effects/100, mute)
  window.dispatchEvent(new Event('skylands-options'))
}
export function initOptions() {
  apply()
  const unlock = () => score().unlock()
  window.addEventListener('keydown', unlock, true)
  window.addEventListener('pointerdown', unlock, true)
  window.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('button,a')) score().cue('select')
  }, true)
  window.addEventListener('keydown', event => {
    if (event.code === 'F11') {
      event.preventDefault()
      if (!event.repeat) void fullscreen()
    }
    if (event.code === 'Escape' && document.querySelector('dialog[open]') && !event.repeat) {
      // Let the browser cancel only the top dialog. Ignore the key in the game below.
      event.stopPropagation()
    }
  },true)
  window.addEventListener('blur', () => score().pause(true))
  window.addEventListener('focus', () => score().pause(false))
  document.addEventListener('visibilitychange', () => score().pause(document.hidden))
  window.addEventListener('pagehide', e => {
    if (e.persisted) score().pause(true)
    else audio?.dispose()
  })
  window.addEventListener('pageshow', e => {
    if (e.persisted) score().pause(false)
  })
}

async function fullscreen() {
  try {
    const desktop = window.skylandsDesktop
    if (desktop) return await desktop.fullscreen(!await desktop.isFullscreen())
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
    return true
  } catch { return false }
}

export function sheet(id: string, name: string, extra: string, content: string) {
  const dialog = document.createElement('dialog')
  dialog.id = id
  dialog.className = 'sheet'
  dialog.setAttribute('aria-labelledby',id+'-head')
  dialog.innerHTML = `<div class="sheet-frame">
    <div class="sheet-head"><div><small>${extra}</small><h2 id="${id}-head">${name}</h2></div>
    <button data-close aria-label="关闭">×</button></div>${content}
    <output class="message" role="status"></output></div>`
  dialog.querySelector<HTMLButtonElement>('[data-close]')!.onclick=()=>dialog.close()
  document.body.append(dialog)
  dialog.addEventListener('close',()=>dialog.remove(), {once:true})
  dialog.showModal()
  return dialog
}

export function confirmAction(name: string, prompt: string, label: string, accept: () => void) {
  const dialog = sheet('confirm-action',name,'操作确认',
    `<p></p><div class="sheet-actions"><button data-back>取消</button><button data-accept>${label}</button></div>`)
  dialog.querySelector('p')!.textContent=prompt
  const back = dialog.querySelector<HTMLButtonElement>('[data-back]')!
  back.onclick=()=>dialog.close()
  back.focus()
  dialog.querySelector<HTMLButtonElement>('[data-accept]')!.onclick=()=>{
    dialog.close()
    accept()
  }
}

export function showSettings() {
  if (document.querySelector('#settings[open]')) return
  const range = (id:'music'|'effects'|'sensitivity',name:string) =>
    `<label>${name}<span class="slider"><input type="range" name="${id}" min="${id==='sensitivity'?25:0}" max="${id==='sensitivity'?200:100}" value="${options[id]}"><span>${options[id]}%</span></span></label>`
  const check = (id:'mute'|'reduced'|'invert'|'hints'|'large'|'assist',name:string) =>
    `<label>${name}<input type="checkbox" name="${id}" ${(id==='mute'?isMuted():options[id])?'checked':''}></label>`
  const dialog=sheet('settings','游戏设置','山河行　/　偏好',
    `<div class="settings-nav"><button data-panel="sound" aria-pressed="true">声音与画面</button>
    <button data-panel="controls" aria-pressed="false">操作</button>
    <button data-panel="access" aria-pressed="false">辅助</button></div>
    <section data-pane="sound">${range('music','配乐')}${range('effects','环境与战斗音效')}${check('mute','全部静音')}
    <label>渲染精度<select name="quality"><option value="high">精细</option><option value="medium">均衡</option><option value="low">省电</option></select></label>
    <label>帧率上限<select name="limit"><option value="30">30 FPS</option><option value="60">60 FPS</option><option value="0">跟随屏幕</option></select></label>
    <div class="window-mode">显示模式<button data-full>切换全屏　F11</button></div></section>
    <section data-pane="controls" hidden>${range('sensitivity','镜头灵敏度')}${check('invert','反转纵向视角')}
    <p>点击键位后按字母、空格或 Shift。重复键位将互换。Esc 取消。</p>
    <div class="rebind">${codes.map(c=>`<label>${actions[c]}<button data-bind="${c}">${keyLabel(c)}</button></label>`).join('')}</div>
    <p>拖动或左右方向键转向。战斗也可用左键挥剑、右键格挡、数字 1 施放横扫。</p></section>
    <section data-pane="access" hidden>${check('hints','探索时显示按键指引')}${check('large','放大界面文字')}${check('reduced','减少动态效果')}${check('assist','轻松战斗')}
    <p>减少动态效果会停下标题动画，略过翻牌动画，淡化受击闪光。轻松战斗使下次进入战斗时所受伤害降低 40%，不影响奖励。</p></section>
    <div class="sheet-actions"><button data-reset>恢复默认</button><button data-done>完成</button></div>`)
  const get = <T extends HTMLElement>(q:string) => dialog.querySelector<T>(q)!
  const msg = get<HTMLOutputElement>('output')
  get<HTMLSelectElement>('[name=quality]').value=options.quality
  get<HTMLSelectElement>('[name=limit]').value=String(options.limit)
  function save(muted = isMuted()) {
    apply(muted)
    if (!muted) score().unlock()
    try {
      localStorage.setItem(optionKey,JSON.stringify(options))
      msg.textContent = ''
    } catch { msg.textContent = '无法保存偏好，本次游戏中仍然生效。' }
  }
  dialog.oninput = e => {
    const field = e.target as HTMLInputElement
    switch(field.name) {
      case 'mute': return save(field.checked)
      case 'music': case 'effects': case 'sensitivity':
        options[field.name]=Number(field.value)
        field.nextElementSibling!.textContent=field.value+'%'
        break
      case 'invert': case 'hints': case 'reduced': case 'large': case 'assist':
        options[field.name]=field.checked
        break
      case 'quality': options.quality=field.value; break
      case 'limit': options.limit=Number(field.value); break
    }
    save()
  }
  let waiting = ''
  function refreshKeys() {
    dialog.querySelectorAll<HTMLButtonElement>('[data-bind]').forEach(b=>{
      b.textContent=b.dataset.bind===waiting?'按键…':keyLabel(b.dataset.bind!)
      b.classList.toggle('listening',b.dataset.bind===waiting)
    })
  }
  function capture(e:KeyboardEvent) {
    if (!waiting || !dialog.open) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.code==='Escape') { waiting=''; refreshKeys(); return }
    if (!allowed(e.code) || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    const swap = codes.find(c=>options.keys[c]===e.code)
    if (swap) options.keys[swap]=options.keys[waiting]
    options.keys[waiting]=e.code
    waiting=''
    refreshKeys()
    save()
  }
  // Bind on the document element before the keyboard event reaches gameplay.
  window.addEventListener('keydown',capture,true)
  dialog.addEventListener('close',()=>window.removeEventListener('keydown',capture,true),{once:true})
  dialog.oncancel=e=>{ if(waiting){e.preventDefault();waiting='';refreshKeys()} }
  dialog.onclick = e => {
    const b = (e.target as Element).closest('button')
    if (!b) return
    waiting=b.dataset.bind ?? ''
    refreshKeys()
    if (b.hasAttribute('data-done')) dialog.close()
    if (b.hasAttribute('data-full')) void fullscreen().then(ok=>{
      if (!ok) msg.textContent='当前窗口无法切换全屏。'
    })
    if (b.hasAttribute('data-reset')) {
      Object.assign(options,defaults())
      save(false)
      dialog.close()
      dialog.remove()
      showSettings()
    }
    if (b.dataset.panel) {
      dialog.querySelectorAll<HTMLButtonElement>('[data-panel]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)))
      dialog.querySelectorAll<HTMLElement>('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==b.dataset.panel)
    }
  }
}
