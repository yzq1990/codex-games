import {
  confirmAction,
  keyLabel,
  moveLabel,
  sheet,
  showSettings,
} from '../core/settings.ts'
import { names } from '../core/map.ts'
import type { LayerId } from '../../contracts/world.ts'

type Session = {
  slot: number
  layer: LayerId
  played: number
  save: () => boolean
  resume: () => void
  reset: () => void
}

export function pauseMenu(session: Session) {
  const { layer, slot, played, resume, reset, save } = session
  const dialog = sheet(
    'pause-menu',
    '暂歇',
    `${names[layer]}　/　${slot ? '卷' + ['一', '二', '三'][slot - 1] : '临时旅程'}　·　${Math.floor(played / 60)} 分钟`,
    `<div class="pause-list">
      <button data-menu="resume">继续旅程　Esc</button>
      <button data-menu="settings">游戏设置</button>
      <button data-menu="help">操作与指引</button>
      <button data-menu="reset">返回安全点</button>
      <button data-menu="save">保存进度</button>
      <button data-menu="home">返回标题</button>
      ${window.skylandsDesktop ? '<button data-menu="quit">退出游戏</button>' : ''}
    </div><p>收菜、买卖与出行进度自动保存。下次会从最近的安全点继续。</p>`,
  )
  const message = dialog.querySelector('output')!
  function leave(back: boolean) {
    const finish = () =>
      back ? location.assign('./') : window.skylandsDesktop?.quit()
    if (save()) finish()
    else
      confirmAction(
        '进度未保存',
        '无法保存本次进度。请检查存储空间和其他游戏窗口，或放弃尚未保存的进度。',
        '仍然离开',
        finish,
      )
  }
  dialog.addEventListener('close', resume, { once: true })
  dialog.querySelector<HTMLButtonElement>('[data-menu=resume]')!.focus()
  dialog.onclick = (e) => {
    switch ((e.target as Element).closest('button')?.dataset.menu) {
      case 'resume':
        dialog.close()
        break
      case 'settings':
        showSettings()
        break
      case 'help':
        sheet(
          'guide',
          '操作与指引',
          '山河行　/　行旅',
          `<h3>溪水人家 · 赶早市</h3>
        <p>从村口往北走几步，路右便是自家的菜畦。靠近按 ${keyLabel('KeyE')} 收菜，沿路北上，到县集卖给掌柜。记得买种，回村后再歇息。</p>
        <h3>探索</h3>
        <p>${moveLabel()} 移动　·　${keyLabel('ShiftLeft')} 疾行　·　${keyLabel('Space')} 跳跃<br>拖动或左右方向键转向。${keyLabel('KeyR')} 返回最近的安全点并恢复初始朝向，不会清空进度。红点标记目标，金色方块是通往外地的入口。</p>
        <h3>山河舆图</h3><p>按 ${keyLabel('KeyM')} 追踪地点或休息至指定时辰。沿着方向提示步行，过望溪桥向北可登云松观。想找铁匠，去县集西街问问。</p>
        <h3>行囊与战斗</h3>
        <p>${keyLabel('KeyJ')} 任务　·　${keyLabel('KeyB')} 背包　·　${keyLabel('KeyC')} 角色　·　${keyLabel('KeyK')} 武学<br>
        ${keyLabel('KeyT')} 打开兵器坊。可领一套行装，换上装备讨伐黑风寨。按住左键连斩，右键抵挡红圈，${keyLabel('ShiftLeft')} 闪避紫圈，1 横扫。</p>`,
        )
        break
      case 'reset':
        reset()
        dialog.close()
        break
      case 'save':
        message.textContent = save()
          ? '进度已保存。'
          : '存档失败，请检查存储空间和其他游戏窗口。'
        break
      case 'home':
        leave(true)
        break
      case 'quit':
        leave(false)
        break
    }
  }
  return dialog
}
