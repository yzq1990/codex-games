import test from 'node:test'
import assert from 'node:assert/strict'
import { atlasLabels, marks, localMarks } from '../src/systems/cartography.ts'
import { drawMap } from '../src/core/map.ts'
import { chartSVG } from '../src/core/chart.ts'
import { sites, routes } from '../data/entities/field.ts'

function disjoint(boxes) {
  for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) {
    assert.ok(a.x+a.w <= b.x || b.x+b.w <= a.x || a.y+a.h <= b.y || b.y+b.h <= a.y,
      JSON.stringify({a,b}))
  }
}

for (const [layer,wide,open,scale,cx,cz,ids] of [
  ['surface',false,false,1.9,0,-65,'smith trader healer market meadow child master mill yard stall kitchen river'],
  ['sky',false,false,3.6,-244,-39,'camp main grove cards forge oracle crane phoenix moonHall star north'],
  ['sky',true,false,.66,0,0,'camp ridge'],
  ['depths',false,false,5.4,0,-20,'grotto miner vein1 vein2 ruin'],
  ['depths',false,true,5.4,0,-20,'grotto miner vein1 vein2 ruin cave'],
]) test(`atlas ${layer} wide=${wide} open=${open}`,()=>{
  const u=x=>260+(x-cx)*scale, v=z=>190+(z-cz)*scale
  const svg=atlasLabels(layer,wide,open,u,v)
  assert.deepEqual([...svg.matchAll(/data-track="([^"]+)"/g)].map(m=>m[1]).sort(),ids.split(' ').sort())
  for (const p of [...sites,...routes].filter(p=>ids.split(' ').includes(p.id))) {
    assert.ok(marks.some(m=>m.id===p.id && m.layer===layer && m.x===p.x && m.z===p.z),p.id)
  }
  const boxes=[...svg.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)]
    .map(([,x,y,w,h])=>({x:+x,y:+y,w:+w,h:+h})).filter(r=>r.w>10)
  assert.ok(boxes.length>=ids.split(' ').length)
  for(const r of boxes) assert.ok(r.x>=0 && r.x+r.w<=520 && r.y>=0 && r.y+r.h<=380)
  disjoint(boxes)
  const terrain=chartSVG(layer,open)
  assert.ok(terrain.includes('<path') && !/NaN|Infinity|undefined/.test(terrain))
  if(layer==='depths') assert.notEqual(terrain,chartSVG(layer,!open))
})

test('local map labels clear the player and respect the mine lock',t=>{
  const old=globalThis.Path2D
  globalThis.Path2D=class {}
  t.after(()=>{if(old) globalThis.Path2D=old; else delete globalThis.Path2D})
  for(const source of [marks,localMarks]) for(const [id,open,required] of [
    ['meadow',false,['村口','西岭山道']], ['market',false,['药师','杂货','铁匠']],
    ['camp',false,['西岭驿']], ['ruin',false,['回声石门']], ['ruin',true,['回声石门','洞窟']]
  ]) {
    const p=marks.find(m=>m.id===id)
    const labels=[]
    const ctx=new Proxy({fillText(text,x,y){labels.push({text,x:x-text.length*7,y:y-8,w:text.length*14,h:16})}},
      {get:(obj,key)=>obj[key]??(()=>{})})
    drawMap({getContext:()=>ctx},p.layer,p.x,p.z,0,[],source,open)
    for(const s of [...required,'北']) assert.ok(labels.some(l=>l.text===s),id+' missing '+s+' '+JSON.stringify(labels))
    if(!open)assert.ok(!labels.some(l=>l.text==='洞窟'))
    disjoint([...labels,{x:-8,y:-10,w:16,h:20}])
    for(const l of labels) assert.ok(l.x>=-110 && l.x+l.w<=110 && l.y>=-76 && l.y+l.h<=76)
  }
})

test('tracked merchant is highlighted independently of adjacent labels',()=>{
  const atlas=pin=>atlasLabels('surface',false,false,x=>260+x*1.9,z=>190+(z+65)*1.9,pin)
  const group=(svg,id)=>svg.split('data-track="'+id+'"')[1].split('</g>')[0]
  const off=atlas(), on=atlas('trader')
  assert.notEqual(group(off,'trader'),group(on,'trader'))
  for(const id of ['smith','healer'])assert.equal(group(off,id),group(on,id))
})
