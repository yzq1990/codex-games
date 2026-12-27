import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { village } from '../src/art/village.ts'

test('灶台、桂婶、渔人和渔船接入村庄，路面畅通，蒸汽随场景释放',()=>{
  const bodies=[], boxes=[]
  const root=new T.Group()
  const attach=village((...args)=>boxes.push(args),()=>false,{lantern(){},roof(){}},(...args)=>bodies.push(args))
  attach(root)
  const near=(a,b,r)=>boxes.filter(([x,,z])=>Math.hypot(x-a,z-b)<r)
  for(const [name,x,z,r] of [['灶台',-37.15,-11.6,1],['桂婶',-36.36,-12.65,.45],['渔人',-30.6,-60.6,.45],['渔船',-28,-65,2]]){
    assert.ok(near(x,z,r).length>=4,name)
  }
  for(const [x,y,z,w,h,d] of bodies){
    if(z+d/2 < -60 || z-d/2 > 0 || y-h/2>2 || y+h/2<=0)continue
    assert.ok(Math.abs(x+34)>w/2+0.5,'碰撞体挡路 '+[x,y,z,w,h,d])
  }
  const steam=root.getObjectByName('soup-steam')
  assert.ok(steam)
  let released=false
  steam.geometry.addEventListener('dispose',()=>{released=true})
  root.dispatchEvent({type:'dispose'})
  assert.ok(released)
})

test('桂婶家送菜挑担出发、到摊卸货、空担回家，玩家送过菜不重复出发',async()=>{
  const {deliveryAt}=await import('../src/art/delivery.ts')
  for(const minute of [0,1019.99,1140,1380]) assert.equal(deliveryAt(minute,false),null)
  for(const minute of [1020,1050,1080,1110,1139]) assert.equal(deliveryAt(minute,true),null)
  const start=deliveryAt(1020,false), halfway=deliveryAt(1050,false)
  const stall=deliveryAt(1080,false), returning=deliveryAt(1110,false)
  for(const point of [start,halfway,stall,returning]){
    assert.ok(Number.isFinite(point.x) && Math.abs(point.x+34)<5)
  }
  assert.equal(start.loaded,true)
  assert.equal(halfway.loaded,true)
  assert.ok(Math.abs(halfway.z+30)<3 && start.z>halfway.z)
  assert.ok(Math.abs(stall.z+49)<1)
  assert.equal(stall.loaded,false)
  assert.equal(returning.loaded,false)
  assert.ok(returning.z>stall.z && returning.z<start.z)
})
