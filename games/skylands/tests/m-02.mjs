import test from 'node:test'
import assert from 'node:assert/strict'
import {relief} from '../src/core/relief.ts'
import {islands,radii,world} from '../data/layers/index.ts'

for(const id of Object.keys(radii)) test(id+' 扩展区有地面碰撞，锚点可站立',()=>{
  const floors=[]
  const mesh=relief(id,(x,y,z,w,h,d)=>{
    if(y===-0.5 && h===1) floors.push([x,z,w,d])
  })
  const points=Object.values(world.layers[id].anchors)
  for(const [cx] of id==='sky'?islands:[[0]]){
    for(const k of [-0.9,0.9]) points.push([cx,0,k*radii[id]],[cx+k*radii[id],0,0])
  }
  for(const [a,,b] of points)
    assert.ok(floors.some(([x,z,w,d])=>Math.abs(a-x)<=w/2+1e-9 && Math.abs(b-z)<=d/2+1e-9),String([a,b]))
  mesh.geometry.dispose()
  mesh.material.dispose()
  mesh.dispose()
})

test('加长的天空主路可双向走完，角色不会陷入路面', async t=>{
  const {default:R}=await import('@dimforge/rapier3d-compat')
  const {createCharacter}=await import('../src/physics/index.ts')
  await R.init()
  const simulation=new R.World({x:0,y:-9.81,z:0})
  const height=world.layers.sky.originY
  const mesh=relief('sky',(x,y,z,w,h,d)=>{
    if(y===-0.5 && z===0 && w>d)
      simulation.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,height+y,z))
  })
  simulation.updateSceneQueries()
  const east=islands[2][0]
  const hero=createCharacter(simulation,[-east,height,0])
  t.after(()=>{
    hero.dispose()
    simulation.free()
    mesh.geometry.dispose()
    mesh.material.dispose()
    mesh.dispose()
  })
  for(const dir of [1,-1]){
    hero.warp([-dir*east,height,0])
    let x=0
    for(let i=0;i<5100 && x*dir<east;i++){
      const pose=hero.step({move:[dir,0],jumpPressed:false},1/60)
      x=pose.position[0]
      assert.ok(pose.position[1]>height-0.1)
      simulation.step()
    }
    assert.ok(x*dir>=east,'主路受阻 '+x)
  }
})
