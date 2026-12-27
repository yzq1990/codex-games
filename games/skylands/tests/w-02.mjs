import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Box3, Vector3 } from 'three'
import { fieldModel } from '../src/art/field.ts'

test('市集、山门、秘洞、矿脉与宫殿模型足点和范围',t=>{
  for(const kind of ['trader','smith','healer','master','child','miner','vein','ruin','cave','shrine']){
    const model=fieldModel(kind)
    assert.ok(model instanceof Group,kind)
    const bounds=new Box3().setFromObject(model)
    const size=bounds.getSize(new Vector3())
    t.diagnostic(JSON.stringify({kind,size,base:bounds.min.y}))
    assert.ok(size.toArray().every(v=>v>0&&Number.isFinite(v)),kind)
    assert.ok(Math.abs(bounds.min.y)<.2,kind)
    const width=kind==='shrine'?2:['ruin','cave'].includes(kind)?8:2.6
    assert.ok(size.x <= width+.01,kind)
    model.traverse(obj=>{
      if(!obj.isMesh)return
      if(obj.isInstancedMesh)obj.dispose()
      obj.geometry.dispose()
      for(const mat of [obj.material].flat())mat.dispose()
    })
  }
})
