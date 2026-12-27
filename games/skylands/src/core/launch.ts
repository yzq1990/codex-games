import './menu.css'
import { initOptions } from './settings.ts'

const params = new URLSearchParams(location.search)
const playing = params.has('trial')
const atlas = params.has('atlas')
const boot = document.querySelector<HTMLElement>('#boot')!
function fault(text:string) {
  boot.hidden=false
  boot.setAttribute('role','alert')
  boot.innerHTML = `<strong>山门未开</strong><p>${text}</p><div><button>重新载入</button><a href="./">返回标题</a></div>`
  boot.querySelector('button')!.onclick=()=>location.reload()
}
async function launch() {
  initOptions()
  if(!playing && !atlas) {
    const menu = await import('./title.ts')
    menu.showTitle()
  } else {
    if(!playing) {
      const back = document.querySelector<HTMLAnchorElement>('#trial')!
      back.href='./'
      back.textContent='返回标题'
      window.addEventListener('keydown',e=>{
        if(e.code==='Escape') location.assign('./')
      })
    }
    const app = await import('./preview.ts')
    await app.preview()
  }
  boot.hidden=true
  document.querySelector<HTMLCanvasElement>('#view canvas,.panorama canvas')?.addEventListener('webglcontextlost',()=>{
    fault('图形设备已断开。请重新载入，从最近的安全点继续。')
  })
}
launch().catch(error=>{
  console.error(error)
  fault('无法加载场景。请检查游戏文件与显卡是否支持 WebGL 2，再重新载入。')
})
