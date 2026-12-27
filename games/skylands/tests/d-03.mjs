import test from 'node:test'
import assert from 'node:assert/strict'
import { world } from '../data/layers/index.ts'
import { profile } from '../src/save/profiles.ts'

test('空槽从溪水村起步，旧版首槽锚点和所得保留，三个存档相互独立', () => {
  const legacy = {
    version:1, safeAnchor:{layer:'sky',id:'camp'},
    position:world.layers.sky.anchors.camp, yaw:0.5,
    visitedRegions:['windward'], openedChests:['grove.elder.seal'], events:['elder'],
  }
  const files = new Map([['skylands.save', JSON.stringify(legacy)]])
  const storage = {
    getItem:key=>files.get(key)??null,
    setItem:(key,value)=>files.set(key,value),
    removeItem:key=>files.delete(key),
  }
  const first=profile(1, storage), second=profile(2,storage)
  assert.deepEqual(first.load(),{status:'ok',data:legacy})
  assert.equal(second.load().status,'empty')
  assert.deepEqual(world.start,{layer:'surface',id:'meadow'})
  assert.ok(!world.portals.some(p=>p.from.layer===world.start.layer && p.from.id===world.start.id))
  const fresh = {
    version:1, safeAnchor:world.start, position:world.layers.surface.anchors.meadow,
    yaw:0, visitedRegions:[], openedChests:[],
  }
  assert.equal(second.write(fresh),'saved')
  assert.deepEqual(profile(2,storage).load(),{status:'ok',data:fresh})
  assert.equal(profile(3,storage).load().status,'empty')
  assert.deepEqual(first.load().data,legacy)
  assert.equal(first.write({...legacy,played:25}),'saved')
  assert.deepEqual(profile(1,storage).load().data,{...legacy,played:25})
})
