import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { createCharacter } from '../src/physics/index.ts'

await R.init()
const dt = 1/60
function fixture(t, ramp=false) {
  const world = new R.World({x:0,y:-9.81,z:0})
  let character
  t.after(() => {
    character?.dispose()
    world.free()
  })
  world.timestep = dt
  const box = (x,y,z,dx,dy,dz) => R.ColliderDesc.cuboid(dx,dy,dz).setTranslation(x,y,z)
  world.createCollider(box(0,-0.5,0,6,0.5,6))
  if (ramp) {
    const angle = Math.PI/12
    world.createCollider(box(2,2*Math.tan(angle)-0.1/Math.cos(angle),0,2.1,0.1,2)
      .setRotation({x:0,y:0,z:Math.sin(angle/2),w:Math.cos(angle/2)}))
  } else {
    world.createCollider(box(3,1.5,0,0.25,1.5,3))
  }
  world.step()
  character = createCharacter(world,[-2,0,0])
  world.step()
  function step(move=[0,0],jumpPressed=false) {
    const pose = character.step({move,jumpPressed,look:[0,0],interactPressed:false},dt)
    world.step()
    assert.ok(pose.position.every(Number.isFinite))
    return pose
  }
  function settle() {
    for (let i=0;i<120;i++) {
      const pose = step()
      assert.ok(pose.position[1] >= -0.05)
      if (pose.grounded) {
        assert.ok(Math.abs(pose.position[1]) < 0.1)
        return pose
      }
    }
    assert.fail('未接地')
  }
  return {character,step,settle}
}

for (const fps of [30,60,120]) {
  test(`模拟 ${fps} Hz 渲染，复位后接地首跳、禁止二跳并落地`, t => {
    const {character,step,settle} = fixture(t)
    settle()
    step([0,0],true)
    character.warp([0,0,0])
    const start = settle()
    const trace = []
    let peak = 0
    t.after(() => console.log({fps,peak,columns:'tick,jump,y,vy,grounded',trace:JSON.stringify(trace)}))
    for (let frame=1;frame<=fps*3;frame++) {
      while (trace.length < Math.floor(frame*60/fps)) {
        const i = trace.length
        const jump = i === 0 || i === 5
        const pose = step([0,0],jump)
        const y = pose.position[1], vy = pose.velocity[1]
        peak = Math.max(peak,y-start.position[1])
        trace.push([i,+jump,+y.toFixed(4),+vy.toFixed(4),+pose.grounded])
        if (!i) assert.ok(vy>0 && !pose.grounded)
        if (i===5) assert.ok(vy < trace[4][3], '空中二跳')
        assert.ok(y>=-0.05)
        if (pose.grounded) {
          assert.ok(peak>0.25 && Math.abs(y)<0.1)
          return
        }
      }
    }
    assert.fail('跳跃后未落地')
  })
}

test('脚底落点检查、墙体阻挡及非法复位回退', t => {
  const {character,step,settle} = fixture(t)
  settle()
  assert.ok(character.canStand([0,0,0]))
  character.warp([0,0,0])
  assert.ok(Math.abs(settle().position[0])<0.1)
  for (let i=0;i<180;i++) {
    const {position:[x,y]} = step([1,0])
    assert.ok(x<2.75 && y>=-0.05)
    if (i===179) assert.ok(x>1)
  }
  for (const target of [[3,0,0],[20,0,0],[0,-0.5,0],[NaN,0,0]]) {
    assert.equal(character.canStand(target),false)
    character.warp(target)
    assert.ok(Math.hypot(...settle().position)<0.1)
  }
})

test('走出平台后回到最近安全点', t => {
  const {character,step,settle} = fixture(t)
  character.warp([0,0,0])
  settle()
  let fell = false
  for (let i=0;i<600;i++) {
    const pose = step(fell ? [0,0] : [0,1])
    if (pose.position[2]<-6 && pose.position[1]<-0.1) fell = true
    if (fell && pose.grounded && Math.hypot(...pose.position)<0.1) return
  }
  assert.fail(fell ? '未自动回退' : '未走出平台')
})

test('沿 15 度缓坡上行', t => {
  const {step,settle} = fixture(t,true)
  settle()
  for (let i=0;i<180;i++) {
    const {position:[x,y]} = step([1,0])
    assert.ok(y>=-0.05)
    if (x>=2) {
      assert.ok(Math.abs(y-x*Math.tan(Math.PI/12))<0.15)
      return
    }
  }
  assert.fail('未登坡')
})
