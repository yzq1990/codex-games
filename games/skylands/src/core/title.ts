import { createPanorama } from '../art/panorama.ts'
import { profile } from '../save/profiles.ts'
import { MAX_SAVE_CHARS, parseSave } from '../save/index.ts'
import type { LoadResult } from '../../contracts/save.ts'
import { options, preferredSlot, selectSlot, confirmAction, sheet, showSettings } from './settings.ts'
import { names } from './map.ts'

function slotSummary(file: LoadResult) {
  if (file.status !== 'ok') return {
    unavailable: '存储不可用，当前进度无法保存', unsupported: '需要更新版本的游戏',
    empty: '尚未启程', invalid: '记录损坏，已保留原文件',
  }[file.status]
  const { safeAnchor, events, played, savedAt } = file.data
  const elapsed = played === undefined ? '' : Math.floor(played / 60) + ' 分钟'
  const date = savedAt ? new Date(savedAt).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}) : ''
  const realm = events?.includes('seal') ? '义士' : '普通百姓'
  return [names[safeAnchor.layer],realm,elapsed,date].filter(Boolean).join('　·　')
}

function play(slot:number) {
  selectSlot(slot)
  location.assign('?trial&slot='+slot)
}

async function exportFile(text:string, slot:number) {
  if (window.skylandsDesktop) return window.skylandsDesktop.exportSave(text)
  const anchor = document.createElement('a')
  anchor.href = URL.createObjectURL(new Blob([text],{type:'application/json'}))
  anchor.download = 'Skylands-'+slot+'.json'
  anchor.click()
  setTimeout(()=>URL.revokeObjectURL(anchor.href),10000)
  return true
}

function showProfiles(refresh:()=>void) {
  const dialog = sheet('profiles','旅程存档','本机记录',`<div class="files"></div>
    <p>每个档位保留上一次保存的记录。重开前可导出存档，返回游戏时从最近的安全点继续。</p>`)
  const files = dialog.querySelector<HTMLElement>('.files')!
  const note = dialog.querySelector('output')!
  function render() {
    files.replaceChildren()
    for (const slot of [1,2,3]) {
      const entry = profile(slot)
      const current = entry.load()
      const backup = entry.backup()
      const ready = current.status==='ok'
      const empty = current.status==='empty'
      const unlocked = (ready || empty) && backup.status !== 'unsupported'
      const row = document.createElement('section')
      row.dataset.slot=String(slot)
      row.innerHTML=`<div><b>卷 ${['一','二','三'][slot-1]}</b>
        <span>${slotSummary(current)}</span></div><div class="sheet-actions"></div>`
      const bar=row.querySelector<HTMLElement>('.sheet-actions')!
      function add(name:string,action:string,run:()=>void) {
        const btn=document.createElement('button')
        btn.textContent=name
        btn.dataset.profile=action
        btn.onclick=run
        bar.append(btn)
      }
      function finish(ok:boolean,text:string) {
        if(!dialog.open) return
        note.textContent=ok ? text : '未能更新存档。请检查存储空间，关闭其他游戏窗口后重试。'
        refresh()
        render()
      }
      if(unlocked) add(ready?'继续':'开始','play',()=>play(slot))
      if(ready) add('导出','export',async()=>{
        const payload=entry.exportText()
        try {
          const done = payload && await exportFile(payload,slot)
          note.textContent=done?'已导出本机存档。':'未导出文件。'
        } catch { note.textContent='未能导出文件。' }
      })
      if(unlocked) add('导入','import',()=>{
        const picker = document.createElement('input')
        picker.type='file'
        picker.accept='.json,application/json'
        picker.onchange=async()=>{
          const file=picker.files?.[0]
          if (!file) return
          try {
            if (file.size>MAX_SAVE_CHARS*4) throw Error()
            const text=await file.text()
            const parsed=parseSave(text)
            if(parsed.status!=='ok') throw Error()
            if(!dialog.open) return
            confirmAction('导入存档',`确认将记录导入第 ${slot} 卷？${ready?'现有进度会移入备份。':''}　${slotSummary(parsed)}`,'确认导入',()=>finish(entry.importText(text),'已导入。'))
          } catch {note.textContent='无法读取此文件，请选择兼容的山河行 JSON 存档。'}
        }
        picker.click()
      })
      if(backup.status==='ok' && current.status!=='unsupported' && current.status!=='unavailable')
        add('恢复备份','restore',()=>confirmAction('恢复上次记录',`第 ${slot} 卷将恢复到上次存档。　${slotSummary(backup)}`,'恢复',()=>finish(entry.restore(),'已恢复上次存档。')))
      if(ready && unlocked) add('重开','restart',()=>confirmAction('重新启程',`第 ${slot} 卷的当前记录将移入备份。开始新旅程后，后续保存会替换这个备份。其他卷保持原样。`,'确认重开',()=>finish(entry.restart(),'当前卷已重置，选择开始即可启程。')))
      if(backup.status==='unsupported') {
        const warning=document.createElement('span')
        warning.textContent='备份版本较新，已暂停写入。'
        row.append(warning)
      }
      files.append(row)
    }
  }
  render()
}

function credits() {
  sheet('credits','制作与鸣谢','山河行　/　溪水人家',
    `<div class="credits"><p>给每一位清早赶集、日暮归家的溪水乡亲。</p>
    <h3>山河与声音</h3><p>体素建筑、人物和草木由 Blender 建模，光影与山雾实时绘制。六首五声音阶乐曲随旅程变换。</p>
    <h3>制作工具</h3><p>Three.js · Rapier · Web Audio · TypeScript · Vite · Electron</p>
    <p>题字采用 Ma Shan Zheng，遵循 SIL Open Font License 1.1。桌面版随附第三方许可。游戏制作使用了生成式 AI 辅助创作，全程可离线游玩。</p>
    <p>游戏保存在本机。卸载或换设备前，请在「旅程存档」中导出记录。</p></div>`)
}

export function showTitle() {
  const root = document.querySelector('main')!
  root.innerHTML = `<section id="title-screen">
    <div class="panorama" aria-hidden="true"></div><div class="vignette"></div>
    <div class="title-column">
      <div class="wordmark">
        <div class="lettering">SHAN HE XING</div>
        <h1>山河行</h1>
        <div class="subtitle"><i></i>溪水人家<i></i></div>
      </div>
      <div class="title-menu">
        <button data-menu="play"></button>
        <button data-menu="slots">旅程存档</button>
        <button data-menu="atlas">山河图</button>
        <button data-menu="settings">游戏设置</button>
        <button data-menu="credits">制作与鸣谢</button>
        ${window.skylandsDesktop?'<button data-menu="quit">退出游戏</button>':''}
      </div>
    </div>
    <div class="title-foot"><span>↑ ↓ 选择　　Enter 确认</span><span>v1.0.0-rc.1</span></div>
  </section>`
  const start=root.querySelector<HTMLButtonElement>('[data-menu=play]')!
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-menu]'))
  let slot = preferredSlot()
  function refresh() {
    slot=preferredSlot()
    const current=profile(slot).load()
    const ready=current.status==='ok'
    const blocked=current.status==='invalid'||current.status==='unsupported'
    start.innerHTML=`<b>${ready?'继续旅程':blocked?'检查存档':'开始旅程'}</b>${ready?`<span>卷${['一','二','三'][slot-1]}　·　${names[current.data.safeAnchor.layer]}</span>`:''}`
  }
  refresh()
  start.focus({preventScroll:true})
  window.addEventListener('storage',refresh)
  window.addEventListener('pageshow',refresh)
  root.onclick=e=>{
    const btn = (e.target as Element).closest<HTMLButtonElement>('button')
    switch (btn?.dataset.menu) {
      case 'play': {
        const state=profile(slot).load()
        if(state.status==='unsupported'||state.status==='invalid') showProfiles(refresh)
        else if(state.status==='unavailable') confirmAction('存储不可用','本次游玩无法保存进度，是否继续？','继续',()=>play(slot))
        else play(slot)
        break
      }
      case 'slots': showProfiles(refresh); break
      case 'settings': showSettings(); break
      case 'atlas': location.assign('?atlas&slot='+slot); break
      case 'credits': credits(); break
      case 'quit': window.skylandsDesktop?.quit()
    }
  }
  window.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return
    const delta=e.code==='ArrowDown'||e.code==='KeyS'?1:e.code==='ArrowUp'||e.code==='KeyW'?-1:0
    if(delta) {
      e.preventDefault()
      const index=buttons.indexOf(document.activeElement as HTMLButtonElement)
      buttons[(index+delta+buttons.length)%buttons.length].focus()
    } else if(e.code==='Enter' && !buttons.includes(document.activeElement as HTMLButtonElement)) start.click()
  })
  const pano = createPanorama(root.querySelector<HTMLElement>('.panorama')!,options.reduced)
  window.addEventListener('skylands-options',()=>pano.setReduced(options.reduced))
  window.addEventListener('pagehide',e=>{ if(!e.persisted) pano.dispose() })
}
