import test from 'node:test'
import assert from 'node:assert/strict'
import {sites} from '../data/entities/field.ts'
import {court} from '../data/layers/court.ts'

test('十处衙署按原地标编号分配独立职责，交互在所属建筑内',()=>{
  const expected={main:'大朝殿',grove:'演武场',cards:'皇家库房',forge:'兵器坊',oracle:'藏书阁',crane:'驿馆',phoenix:'礼部',moonHall:'太医院',star:'司天监',north:'御书房'}
  const halls=[court.main,...court.wings]
  assert.deepEqual(halls.map(h=>h.name).sort(),Object.values(expected).sort())
  const details=new Set()
  for(const [id,name] of Object.entries(expected)){
    const s=sites.find(p=>p.id===id)
    const h=halls.find(h=>h.name===name)
    assert.equal(s.layer,'sky')
    assert.equal(s.name,name)
    assert.ok(s.detail.trim())
    assert.ok(Math.abs(s.x-court.x-h.x)<h.width/2&&Math.abs(s.z-h.z)<h.depth/2)
    details.add(s.detail)
  }
  assert.equal(details.size,10)
  assert.doesNotMatch(JSON.stringify(sites),/灵石|修仙|天宫|仙鹤|四象归位|采月华|巡境令|青木林/)
})
