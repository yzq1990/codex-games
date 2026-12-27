import { createCharacter } from '../src/physics/index.ts'
import R from '@dimforge/rapier3d-compat'
import assert from 'node:assert/strict'
import test from 'node:test'

await R.init()
const dt = 1 / 60
function fixture(t) {
  const world = new R.World({x:0,y:-9.81,z:0})
  world.timestep = dt
  world.createCollider(R.ColliderDesc.cuboid(44,.5,44).setTranslation(0,-.5,0))
  world.createCollider(R.ColliderDesc.cuboid(.06,2,20).setTranslation(15,2,0))
  world.step()
  const player = createCharacter(world,[0,0,0])
  t.after(()=>{player.dispose();world.free()})
  world.step()
  function step(move=[0,0],sprint=false,jumpPressed=false) {
    const p = player.step({move,sprint,jumpPressed,interactPressed:false,look:[0,0]},dt)
    world.step()
    assert.ok(p.position.every(Number.isFinite))
    return p
  }
  return {player, step}
}
test('直行与斜行移动等速，松开疾行恢复普通速度',t=>{
  const {player,step} = fixture(t)
  for(const move of [[1,0],[1,-1]]) {
    player.warp([0,0,0])
    const origin = step()
    let last
    for(let i=0;i<60;i++) last=step(move,true)
    const [x,,z]=last.position
    assert.ok(Math.abs(Math.hypot(x-origin.position[0],z-origin.position[2])-10.5)<.05,JSON.stringify(last))
    for(let i=0;i<30;i++) last=step(move,false)
    assert.ok(Math.abs(Math.hypot(last.position[0]-x,last.position[2]-z)-3)<.05)
    assert.ok(last.grounded)
  }
})
test('疾行不穿薄墙，复位后首跳和再次接地',t=>{
  const {player, step}=fixture(t)
  let last
  for(let i=0;i<180;i++) {
    last=step([1,0],true)
    assert.ok(last.position[0]<14.7)
  }
  assert.ok(last.grounded && last.position[0]>14.4)
  player.warp([0,0,0])
  last=step([1,0],true,true)
  assert.ok(!last.grounded && last.velocity[1]>0)
  let peak=last.position[1]
  for(let i=0;i<120&&!last.grounded;i++){
    last=step([1,0],true)
    peak=Math.max(last.position[1],peak)
  }
  assert.ok(last.grounded && Math.abs(last.position[1])<.1 && peak>.5)
})
