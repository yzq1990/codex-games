import { pick } from '../../../../shared/draw.mjs'
import { ready } from '../../../../shared/skills.mjs'
import { heroes } from '../heroes/catalog.mjs'
const [draw,cast,reset] = document.querySelectorAll('button')
const result = document.querySelector('output')
let hero, last = null
draw.onclick = () => {
  if (hero) return
  hero = pick(heroes, Math.random())
  draw.disabled = true
  cast.disabled = false
  result.textContent = hero.name
  result.dataset.id = hero.id
}
cast.onclick = () => {
  const now = performance.now()/1000
  if (!hero) return
  if (!ready(last,now,hero.cooldownSeconds)) {
    result.textContent = '冷却中'
    return
  }
  last = now
  result.textContent = hero.skillId
}
reset.onclick = () => {
  hero = undefined
  last = null
  draw.disabled = false
  cast.disabled = true
  result.textContent = '等待召唤'
  delete result.dataset.id
}
