import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { village } from '../src/art/village.ts'
import { farms } from '../src/art/countryside.ts'

test('村道两旁布置可收获菜畦与县集摊位，主路不被碰撞体截断',()=>{
  const bodies=[], boxes=[]
  const box=(...args)=>boxes.push(args)
  const solid=(...args)=>bodies.push(args)
  const kit={lantern(){},roof(){}}
  farms(box,kit,solid)
  const attach=village(box,()=>false,kit,solid)
  const root=new T.Group()
  attach(root)
  assert.ok(boxes.some(([x,y,z,w,h,d])=>Math.abs(x+30)<1 && Math.abs(z+7)<1 && w>3 && d>4),'菜畦底座')
  assert.ok(bodies.some(([x,y,z,w,h,d])=>Math.abs(x+37.8)<1 && Math.abs(z+51.2)<1 && w>3 && d>1),'收菜摊')
  for(const [x,y,z,w,h,d] of bodies){
    if(z+d/2 < -50 || z-d/2 > 0 || y-h/2>2 || y+h/2<=0) continue
    assert.ok(Math.abs(x+34)>w/2+0.5,'碰撞体挡路 '+[x,y,z,w,h,d])
  }
  const leaves=root.getObjectByName('cabbage-leaves')
  assert.ok(leaves?.isInstancedMesh && leaves.count>1)
  for(const harvested of [false,true,false]) {
    root.userData.setHarvested(harvested)
    assert.equal(leaves.visible,!harvested)
  }
})
