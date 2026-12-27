import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {village} from '../src/art/village.ts'

test('谷田、鸡舍与摊位接入，主路畅通，状态驱动实例且离场释放',()=>{
  const boxes=[],colliders=[]
  const root=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),1)
  village((...args)=>boxes.push(args),()=>false,{lantern(){},roof(){}},(...args)=>colliders.push(args))(root)
  assert.equal(typeof root.userData.yard,'function')
  for(const [name,a,b] of [['鸡舍',-29.6,-17],['谷田',-30.3,-20.65],['摊位',-37.75,-38.65]]){
    assert.ok(boxes.some(([x,,z])=>Math.hypot(a-x,b-z)<1.2),name)
  }
  for(const [x,y,z,w,h,d] of colliders){
    if(z+d/2 < -49 || z-d/2 > 0 || y-h/2>2 || y+h/2<=0)continue
    assert.ok(Math.abs(x+34)>w/2+0.5,'阻挡路中央 '+[x,y,z])
  }
  const items=['hen','duck','eggs','house','crop','feed','goods'].map(n=>{
    const mesh=root.getObjectByName('yard-'+n)
    assert.ok(mesh?.isInstancedMesh,n)
    return mesh
  })
  const [hen,duck,eggs,house,crop,feed,goods]=items
  const fresh={crop:0,duck:false,nest:0,house:false,fed:false,sales:0}
  root.userData.yard(fresh,0)
  assert.equal(hen.visible,true)
  for(const mesh of [duck,eggs,house,crop,feed])assert.equal(mesh.visible,false,mesh.name)
  const full=goods.count
  const at=hen.position.clone()
  const stages=new Set()
  for(const stage of [1,2,3]){
    root.userData.yard({...fresh,duck:true,nest:3,house:true,crop:stage,fed:true,sales:1},stage*.79)
    for(const mesh of items)assert.equal(mesh.visible,true,mesh.name)
    assert.equal(eggs.count,3)
    assert.ok(goods.count<full)
    stages.add(crop.scale.y+':'+crop.count)
  }
  assert.equal(stages.size,3)
  assert.ok(hen.position.distanceTo(at)>0)
  const disposed=new Set()
  for(const mesh of items)mesh.addEventListener('dispose',()=>disposed.add(mesh))
  root.dispose()
  assert.equal(root.userData.yard,undefined)
  assert.equal(disposed.size,items.length)
  root.geometry.dispose()
  root.material.dispose()
})
