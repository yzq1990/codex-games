import test from 'node:test'
import assert from 'node:assert/strict'
import { sites } from '../data/entities/field.ts'
import { court } from '../data/layers/court.ts'
import { targets } from '../src/systems/story.ts'

test('十殿、村落和地下地标均在正确层，标识不得与第一章冲突',()=>{
  const ids=new Set(targets.map(p=>p.id))
  for(const site of sites){
    assert.ok(site.id&&site.name&&site.layer&&site.kind)
    assert.ok(!ids.has(site.id),site.id)
    ids.add(site.id)
    assert.ok(Number.isFinite(site.x)&&Number.isFinite(site.z))
  }
  const halls=sites.filter(p=>p.kind==='shrine')
  assert.equal(halls.length,10)
  for(const room of [court.main,...court.wings]){
    assert.ok(halls.some(p=>p.layer==='sky'&&p.name.includes(room.name)&&
      Math.abs(p.x-court.x-room.x)<=room.width/2&&Math.abs(p.z-room.z)<=room.depth/2),room.name)
  }
  for(const kind of ['trader','smith','healer','master','child','vein','ruin','cave','miner']){
    const layer=['vein','ruin','cave','miner'].includes(kind)?'depths':'surface'
    assert.ok(sites.some(p=>p.kind===kind&&p.layer===layer),kind)
  }
})
