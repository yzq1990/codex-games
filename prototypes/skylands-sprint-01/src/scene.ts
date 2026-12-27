import * as T from 'three'
import {tree,house,type Box} from './art'
import {zones} from './world'
import type {Layer} from './save'

export const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
document.body.append(renderer.domElement)
export const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.1,160)
function resize(){
 const w=innerWidth,h=innerHeight
 renderer.setSize(w,h,false)
 camera.aspect=w/h
 camera.fov=camera.aspect<1?69:54
 camera.updateProjectionMatrix()
}
resize()
addEventListener('resize',resize)
const sun=new T.DirectionalLight(0xffedce,2.15),ambient=new T.HemisphereLight(0xfff8ec,0x969ed0,1.8)
sun.position.set(-18,30,13)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,far:90})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.035
scene.add(sun,ambient)
const cube=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({roughness:1})
const gem=new T.Mesh(new T.OctahedronGeometry(.55),new T.MeshStandardMaterial({color:0xffe463,emissive:0xee8600,emissiveIntensity:.6,flatShading:true}))
gem.scale.y=1.48
const glow=new T.PointLight(0xffc130,6,4)
scene.add(gem,glow)
let terrain:T.InstancedMesh, lights:T.PointLight[]=[]
const motes=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0xfff8bc}),110)
motes.frustumCulled=false
scene.add(motes)
const m=new T.Matrix4()
export function animate(t:number,found:boolean){
 gem.visible=glow.visible=!found
 gem.rotation.y=t*1.6
 gem.position.y=1.7+.17*Math.sin(t*3)
 glow.position.copy(gem.position)
 for(let i=0;i<110;i++){
   const size=.025+.055*(.5+.5*Math.sin(i+t*3))
   const ring=i<18&&!found
   motes.setMatrixAt(i,m.makeScale(size,size,size).setPosition(
     ring?Math.sin(i+t)*.9:(i*3.7%29)-14+Math.sin(t+i),
     ring?(i*.36+t)%2.7:(i*.73+t*.22)%5,
     ring?Math.cos(i+t)*.9:(i*7.3%31)-15))
 }
 motes.instanceMatrix.needsUpdate=true
}
export function renderZone(layer:Layer){
 if(terrain){scene.remove(terrain);terrain.dispose()}
 for(const l of lights){scene.remove(l);l.dispose()}
 lights=[]
 let seed=71
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const pick=(a:string[])=>a[Math.floor(rnd()*a.length)]
 const zone=zones[layer],deep=layer==='depths'
 const sky=layer==='sky'
 const bg=deep?0x222044:sky?0x79cefa:0xffcd99
 scene.background=new T.Color(bg)
 scene.fog=new T.Fog(deep?bg:sky?0xb4ecff:0xffdeb0,deep?9:19,deep?31:82)
 sun.intensity=deep?.44:2.1
 ambient.intensity=deep?1.05:1.8
 ambient.color.set(deep?0xa9bcff:0xfff8f1)
 const blocks:Parameters<Box>[]=[]
 const b:Box=(...args)=>blocks.push(args)
 function lamp(x:number,z:number,color:number){
   const l=new T.PointLight(color,24,7)
   l.position.set(x,1.6,z);lights.push(l);scene.add(l)
 }
 const grass=deep?['#4c5074','#474d6c','#414a6a']:sky?['#87c957','#96d25c','#9ed966','#8ccc5b']:['#9ebc51','#c0cf60','#b4c654']
 for(const [cx,cz,w,d] of zone.ground){
  if(d===2){
   for(let i=-w/2;i<w/2;i+=.5)b(cx+i+.25,-.1,cz,.46,.19,d,pick(['#b76b3f','#cc8e52']))
   for(const side of [-1,1])b(cx,-.3,cz+side*.85,w,.4,.22,'#744630')
   continue
  }
  b(cx,-1.55,cz,w,2.5,d,deep?'#303952':'#855946')
  for(let i=0;i<w;i++)for(let j=0;j<d;j++){
   const x=cx+i-w/2+.5,z=cz+j-d/2+.5
   const path=Math.abs(x)<1.1&&Math.abs(z)<7 || sky&&Math.abs(z+2)<1.1
   b(x,-.17,z,1,.34,1,path?pick(deep?['#697b99','#606f94']:['#efc982','#ebbe79','#f8d696']):pick(grass))
   if(sky&&(i===0||j===0||j===d-1||i===w-1)){
    const h=2+Math.floor(rnd()*4)
    b(x,-h/2-.3,z,1,h,1,pick(['#785947','#674842','#795050']))
    b(x,-.45,z,1.02,.4,1.02,'#639d4c')
   }
   if(!path&&rnd()<.24){
    const h=.1+rnd()*.18
    b(x,h/2,z,.09,h,.09,deep?'#67cbe1':'#4d9b4e')
    if(rnd()<.52)b(x,h,z,.18,.14,.18,deep?'#8bebfc':pick(['#fff5dc','#ff9f45','#ff7885']))
    else b(x+.1,h*.32,z+.11,.07,h*.64,.08,deep?'#5199b0':'#73b340')
   }
  }
 }
 for(const [x,z,pink] of zone.trees)tree(b,x,0,z,pink)
 if(zone.house)house(b,zone.house[0],0,zone.house[1])
 if(!deep){
  for(let i=0;i<58;i++){
   const a=i*2.4,r=34+rnd()*36,x=r*Math.cos(a),z=r*Math.sin(a),y=sky?rnd()*16-5:rnd()*6+8
   if(!sky&&i%2===0){
     const h=5+rnd()*12
     for(let j=0;j<5;j++)b(x,h*.18*j,z,12-2*j,h*.36,12-2*j,j===4?'#fff6eb':'#688d92')
   }else for(let j=0;j<4;j++)b(x+j*2,y+rnd()*2,z,5,1+rnd()*2,3+j*.6,'#fffaff')
  }
  if(sky)for(let i=0;i<12;i++){
    const x=Math.cos(i*2.4)*32,z=Math.sin(i*2.4)*32,y=2+Math.sin(i*5)*4
    b(x,y,z,6,.6,5,'#85c255')
    for(let j=0;j<4;j++)b(x,y-j-.85,z,5-j,1.1,5-j,'#776367')
    tree(b,x,y+.3,z,i%2===0)
  }
 }else{
   for(let i=-15;i<=15;i++)for(const sign of [-1,1]){
    b(i,4,sign*16,1,9+rnd()*5,2,'#3e4565')
    b(sign*16,4,i,2,9+rnd()*5,1,'#36395e')
   }
   b(0,11,0,34,1,34,'#242542')
   for(let i=0;i<70;i++)b(rnd()*28-14,9,rnd()*28-14,1,2+rnd()*5,1,'#323552')
   for(const [x,z] of [[-5,-3],[5,-5],[7,4],[-8,7],[0,-10]]){
    lamp(x,z,x<0?0xb875ff:0x28e5ff)
    for(let j=0;j<6;j++){
     const h=1+rnd()*3
     b(x+rnd()*2-1,h/2,z+rnd(),.5,h,.5,x<0?'#c3a0ff':'#5fe9ff')
    }
   }
 }
 for(const g of zone.gates){
   const up=g.z>0,c=up?'#ffbd47':'#41f5ed'
   if(up){
    for(const side of [-1,1]){
     b(0,.035,g.z+side*1.2,2.6,.07,.2,c)
     b(side*1.2,.035,g.z,.2,.07,2.6,c)
     for(const offset of [-1,1]){
      b(side*1.2,.44,g.z+offset*1.2,.27,.85,.27,'#556689')
      b(side*1.2,.98,g.z+offset*1.2,.27,.27,.27,c)
     }
    }
    for(let j=-3;j<=3;j++)b(j*.2,.06,g.z+.45-Math.abs(j)*.22,.21,.12,.24,c)
    lamp(0,g.z,0xffaa44)
    continue
   }
   for(const side of [-1,1]){
     b(side*1.45,1.65,g.z,.48,3.3,.6,'#3b5366')
     for(const y of [.23,2.9])b(side*1.45,y,g.z,.68,.32,.78,'#7492a0')
     b(side*1.16,1.56,g.z,.12,2.9,.18,c)
   }
   b(0,3.42,g.z,3.85,.44,.85,'#476276')
   b(0,3.16,g.z,2.65,.12,.24,c)
   b(0,.04,g.z,2.45,.08,1.1,c)
   for(let j=-2;j<=2;j++)b(j*.18,3.48+(up?-1:1)*Math.abs(j)*.13,g.z+.46,.18,.16,.1,c)
   lamp(0,g.z,up?0xffa326:0x25fbff)
 }
 terrain=new T.InstancedMesh(cube,mat,blocks.length)
 blocks.forEach(([x,y,z,w,h,d,color],i)=>{
   terrain.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z))
   terrain.setColorAt(i,new T.Color(color))
 })
 terrain.castShadow=terrain.receiveShadow=true
 scene.add(terrain)
}
