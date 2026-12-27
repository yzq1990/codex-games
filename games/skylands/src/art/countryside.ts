import * as T from 'three'
import { court } from '../../data/layers/court.ts'
import { islands, radii } from '../../data/layers/index.ts'
import type { LayerId } from '../../contracts/world.ts'
import type { Box, landmarks } from '../core/landmarks.ts'
import type { Solid } from '../world/region.ts'

type Kit=ReturnType<typeof landmarks>
const ash=0x757877, tile=0x313d42, red=0x953322, timber=0x603928, gold=0xe1ae4b
const sides=[-1,1]

/** Branches of the same mountain range, with a cut for each stone viaduct. */
export function ridges(box: Box, kit:Kit, solid?: Solid){
 const depth=solid?52:19
 const span=2*(radii.sky+islands[2][0])
 box(0,-depth-2,0,span+34,4,276,0x4d664a)
 for(let i=-46;i<=46;i++){
 const x=i*8
 const dx=Math.min(...islands.map(([a])=>Math.abs(x-a)))
 const bank=Math.sqrt(Math.max(0,radii.sky**2-dx*dx))
 const cut=Math.max(0,dx-110)*1.4
 for(let j=-16;j<=16;j++){
 const z=j*8
 const r=Math.hypot(dx,z)
 if(r<103)continue
 const edge=Math.abs(z)-bank
 const noise=Math.sin(x*.23+z*.61)*.5+Math.sin(x*.056-z*.113)*.5
 const top=Math.max(2,depth-4-cut-Math.max(0,edge)*.25+noise*2)
 box(x,top/2-depth,z,8.15,top,8.16,noise>0?0x687068:0x58665a)
 box(x,top-depth,z,8.25,.51,8.23,noise>0?0x73934d:0x566f40)
 }
 if(!solid)continue
 // The outer line is beyond the walkable ridge.
 for(const sign of sides){
 const h=25+Math.sin(x*.045+sign)*11+Math.sin(x*.136)*6
 const z=sign*(159+Math.sin(x*.08)*7)
 for(let n=0;n<4;n++) {
 const top=h*(1-n*.23)
 box(x,top/2-depth/2,z-sign*n*8,12,top+depth,13,n%2?0x627161:0x4a5b52)
 box(x,top,z-sign*n*8,13,.8,13,0x536f41)
 }
 }
 }
 for(const [x] of islands.slice(1)){
 const mid=x-islands[2][0]/2
 for(let i=-10;i<=10;i++){
 const r=Math.abs(i)/10
 const y=1.1+8*(1-Math.sqrt(1-r*r))
 box(mid+i,-y/2-.09,0,1.01,y,3.52,ash)
 box(mid+i,-y-.11,0,1.03,.55,3.72,0xb7b3a3)
 }
 for(const side of sides)box(mid+side*9,-depth/2-.15,0,2.3,depth,4.1,ash)
 }
 // Imperial gate, with sentry arches to either side of the processional road.
 const x=court.x,z=-5.5
 for(const sign of sides){
 const a=x+sign*5.4
 box(a,2.2,z,1.46,4.4,1.9,red)
 solid?.(a,2.2,z,1.46,4.4,1.9)
 box(a,.45,z,1.86,.9,2.34,ash)
 box(a,4.47,z,2,.36,2.3,tile)
 for(const s of sides)kit.lantern(a+s*.98,3.9,z+1.37)
 for(let k=0;k<8;k++)box(x+sign*(7+k*3),2.89,z,1.5,.62,.61,ash)
 box(x+sign*18,2.43,z,24,.41,.95,ash)
 const px=x+sign*3.35
 box(px,1.81,z+.26,.13,3.6,.14,timber)
 box(px,2.54,z+.22,.92,1.65,.1,red)
 for(const dy of [1.85,3.2])box(px,dy,z+.22,.97,.1,.13,gold)
 box(px,2.54,z+.22,.46,.46,.13,gold,Math.PI/4)
 solid?.(px,1.8,z+.26,.17,3.6,.17)
 }
 box(x,4.65,z,13.4,.79,1.5,red)
 box(x,5.11,z,14.4,.18,2.7,gold)
 box(x,4.56,z+1,4.5,1.34,.16,tile)
 kit.roof(x,5.24,z,15.2,4.6)
}

export function farms(box:Box,kit:Kit,solid?:Solid){
 for(const [x,z] of [[-15,-34],[-15,-41],[14,-35],[14,-42],[-79,-21],[-79,-29]]){
 box(x,.022,z,11,.06,6.46,0x8b6540)
 for(let i=0;i<10;i++) {
 const a=x-4.5+i
 box(a,.086,z,.67,.12,6.13,0x725236)
 for(let j=0;j<12;j++){
 const b=z-2.76+j*.5
 const h=.37+.11*Math.sin(i*7+j*15)
 box(a,h*.5+.12,b,.27,h,.16,0x728737,j*.6)
 box(a+.08,h+.13,b,.35,.18,.3,x>0?0x829542:j%2?0xe2b74e:0xeac46a,i+j)
 }
 }
 for(const side of sides)box(x+side*5.33,.11,z,.2,.24,6.46,timber)
 }
 for(const [a,b] of [[-28,-43],[-41,-45],[-57,-78],[-73,-8]]){
 box(a,.66,b,1.52,.21,2.4,timber)
 solid?.(a,.53,b,1.6,1.06,2.4)
 for(const s of sides){
 box(a+s*.8,.87,b,.12,.55,2.42,timber)
 box(a+s*.51,.58,b+1.78,.1,.12,2.23,timber)
 for(let j=0;j<12;j++){
 const t=j*Math.PI/6
 box(a+s*.98,.51+.46*Math.cos(t),b+.46*Math.sin(t),.16,.21,.21,0x482f25)
 }
 for(const k of [-1,0,1]){
 box(a+s*.37,.96,b+k*.72,.66,.45,.66,k?0xc89957:0x99623d)
 box(a+s*.37,.96,b+k*.72,.12,.48,.69,0x453423)
 }
 }
 }
 // Leave room under the lintel for the trailing camera at the produce stall.
 const lintel = 6.5
 for(const side of sides){
 const a=-34+side*3.8
 box(a,lintel/2,-45,1.55,lintel,1.86,ash)
 solid?.(a,lintel/2,-45,1.55,lintel,1.86)
 kit.lantern(a,5.24,-43.9)
 }
 box(-34,lintel+.16,-45,10,.85,1.86,red)
 box(-34,lintel,-43.96,3.72,1.16,.15,tile)
 kit.roof(-34,lintel+.66,-45,12,3.6)
}

export function mine(box:Box,kit:Kit,solid?:Solid){
 for(let k=0;k<5;k++){
 const z=-5-k*9
 for(const side of sides){
 const a=side*2.84
 box(a,2.5,z,.38,5,.41,timber)
 solid?.(a,2.5,z,.38,5,.41)
 for(const y of [.51,4.3]) box(a,y,z,.46,.33,.46,tile)
 kit.lantern(a-side*.47,4,z+.07)
 }
 box(0,4.8,z,6.25,.4,.61,0x875433)
 solid?.(0,4.8,z,6.25,.4,.61)
 }
 for(const side of sides)box(side*.76,.084,-22,.09,.1,42,tile)
 for(let i=0;i<33;i++)box(0,.047,-1.48-i*1.29,2.17,.09,.28,timber)
 for(const x of [-32,-23,12,20]){
 const z=-5
 for(let i=0;i<4;i++){
 box(x,1.02+i*.39,z,1.87,.28,1.39,0x784834)
 }
 box(x,1.21,z,1.66,1.64,1.15,tile)
 for(const i of sides){
 box(x+i*.55,.41,z,.47,.61,1.4,ash)
 box(x+i*.34,2.11,z,.68,.37,.75,0x776951,i)
 }
 solid?.(x,1,z,1.7,2,1.28)
 }
}

// One texture atlas and one draw for all plaques. No canvas or GPU use in node tests.
export function plaques(root:T.InstancedMesh,id:LayerId){
 if(typeof document==='undefined')return
 type Board=[string,number,number,number,number]
 const boards:Board[]=id==='sky'?[['承天门',court.x,4.56,-4.4,4.2],['溪水关',244,4.3,3.8,3.7],...[court.main,...court.wings].map((h):Board=>[h.name,court.x+h.x,4.68,h.z+(h===court.main?10.52:5.51),3.3])]:id==='depths'?[['西山矿场',0,4.7,-4.66,3.9]]:[
 ['收菜摊',-37.8,2.58,-49.95,2.33],['溪水县',-34,6.5,-43.86,3.54],['京畿道',-40,4.3,3.8,3.7],['溪水县衙',-54,4.68,-24.46,4.5],
 ['安平镖局',-78,3.13,-87.59,2.72],['望江楼',-63,3.13,-86.96,2.8],['百草堂',-50.8,3.13,-87.77,2.61],['悦来客栈',-16,3.13,-88.05,2.8],['钱庄',4,3.13,-87.55,2.4],
 ['织锦坊',-79,3.13,-54.3,2.36],['丰年米行',-63,3.13,-54.45,2.63],['茶舍',-13,3.13,-54.27,2.46],['铁铺',4,3.13,-54.51,2.36]]
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=128*boards.length
 const ctx=canvas.getContext('2d')!
 const points:number[]=[],uv:number[]=[]
 boards.forEach(([title,x,y,z,w],i)=>{
 ctx.fillStyle='#302119';ctx.fillRect(0,128*i,512,128)
 ctx.strokeStyle='#cea25a';ctx.lineWidth=6;ctx.strokeRect(6,128*i+6,500,116)
 ctx.fillStyle='#ffdb93';ctx.textAlign='center';ctx.font='bold 83px "Songti SC","STSong",serif'
 ctx.fillText([...title].join(' '),256,i*128+91,467)
 for(const [u,v] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
 points.push(x+(u-.5)*w,y+(v-.5)*w*.25,z)
 uv.push(u,(boards.length-i-1+.015+.97*v)/boards.length)
 }
 })
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const material=new T.MeshBasicMaterial({map})
 const plaques=new T.Mesh(geom,material)
 plaques.name='匾额'
 plaques.frustumCulled=false
 root.add(plaques)
 root.addEventListener('dispose',()=>{plaques.removeFromParent();plaques.dispatchEvent({type:'dispose'} as never);geom.dispose();map.dispose();material.dispose()})
}
