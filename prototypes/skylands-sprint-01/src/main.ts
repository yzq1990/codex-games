import './style.css'
import R from '@dimforge/rapier3d-compat'
import {hero} from './art'
import {scene,camera,renderer,animate,renderZone} from './scene'
import {zones,safe,obstacles} from './world'
import {readSave,writeSave,clearSave,type Save,type Layer} from './save'

const $=(id:string)=>document.getElementById(id)!
const dialog=document.querySelector('dialog')!
const initial=():Save=>({layer:'sky',x:0,z:5,stars:[]})
let state=readSave()??initial()
const player=hero()
scene.add(player)
const keys=new Set<string>()
let physics:R.World, controller:R.KinematicCharacterController, body:R.Collider
let yaw=0
let vy=0,grounded=false, message='',until=0,step=0
function notify(msg:string){
 message=msg
 until=performance.now()+2100
}
function persist(){
 if(safe(state.layer,state.x,state.z))writeSave(state)
}
function enter(layer:Layer,x:number,z:number){
 if(!safe(layer,x,z)){x=0;z=layer==='sky'?5:3.8}
 Object.assign(state,{layer,x,z})
 physics?.free()
 physics=new R.World({x:0,y:-20,z:0})
 for(const [cx,cz,w,d] of zones[layer].ground)
  physics.createCollider(R.ColliderDesc.cuboid(w/2,.5,d/2).setTranslation(cx,-.5,cz))
 for(const [cx,cz,w,d] of obstacles(layer))
  physics.createCollider(R.ColliderDesc.cuboid(w/2,2,d/2).setTranslation(cx,2,cz))
 body=physics.createCollider(R.ColliderDesc.capsule(.46,.32).setTranslation(x,.81,z))
 controller=physics.createCharacterController(.018)
 physics.updateSceneQueries()
 vy=0; grounded=false; keys.clear()
 renderZone(layer)
 $('name').textContent=zones[layer].name
 $('region').textContent={sky:'03 · SKY',surface:'02 · SURFACE',depths:'01 · DEPTHS'}[layer]
 yaw=0;player.rotation.y=0;until=0
 persist()
}
function nearby(){
 return zones[state.layer].gates.find(g=>Math.hypot(state.x,state.z-g.z)<1.8)
}
function controls(){
 const canvas=renderer.domElement
 canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
 canvas.onpointermove=e=>{
  if(canvas.hasPointerCapture(e.pointerId))yaw-=e.movementX*.006
 }
 addEventListener('keydown',e=>{
  if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.code==='Space')e.preventDefault()
  keys.add(e.code)
  if(e.repeat)return
  if(e.code==='Space'&&grounded){vy=8;grounded=false}
  if(e.code==='KeyR')enter(state.layer,0,state.layer==='sky'?5:3.8)
  const gate=nearby()
  if(e.code==='KeyE'&&gate)enter(gate.to,0,gate.arrival)
 })
 addEventListener('keyup',e=>{keys.delete(e.code);persist()})
 addEventListener('blur',()=>{keys.clear();persist()})
 addEventListener('pagehide',persist)
 $('restart').onclick=()=>{keys.clear();dialog.showModal()}
 dialog.onclose=()=>{if(dialog.returnValue==='reset'){
  clearSave(); state=initial();enter('sky',0,5);until=0
  dialog.returnValue=''
 }}
}
function tick(dt:number){
 yaw+=(Number(keys.has("ArrowLeft"))-Number(keys.has("ArrowRight")))*dt*2.1
 const right=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
 const back=Number(keys.has('KeyS'))-Number(keys.has('KeyW'))
 const dx=right*Math.cos(yaw)+back*Math.sin(yaw),dz=back*Math.cos(yaw)-right*Math.sin(yaw)
 const speed=6/Math.max(1,Math.hypot(dx,dz))
 vy-=20*dt
 const pos=body.translation()
 controller.computeColliderMovement(body,{x:dx*speed*dt,y:vy*dt,z:dz*speed*dt})
 const delta=controller.computedMovement()
 pos.x+=delta.x;pos.y+=delta.y;pos.z+=delta.z
 body.setTranslation(pos)
 physics.updateSceneQueries()
 grounded=controller.computedGrounded()
 if(grounded&&vy<0)vy=0
 state.x=pos.x;state.z=pos.z
 if(dx||dz){player.rotation.y=Math.atan2(-dx,-dz);step+=dt*12}
 player.position.set(pos.x,pos.y-.78+(grounded&&(dx||dz)?.065*Math.abs(Math.sin(step)):0),pos.z)
 if(pos.y< -4){
   enter(state.layer,0,state.layer==='sky'?5:3.8)
   notify('已返回安全位置')
   return
 }
 if(Math.hypot(pos.x,pos.z)<1.1&&!state.stars.includes(state.layer)){
  state.stars.push(state.layer)
  notify(state.stars.length===3?'✦　三枚星晶已集齐！':'✦　获得星晶')
  persist()
 }
}
let last=0
function frame(t:number){
 let remaining=Math.min((t-last)/1000,.1)
 last=t
 while(remaining>0){tick(Math.min(remaining,1/60));remaining-=1/60}
 const {layer,x,z,stars}=state,count=stars.length
 const g=nearby()
 $('prompt').textContent=g?'E　前往'+zones[g.to].name:t<until?message:''
 $('mission').textContent=count===3?'✦　旅程完成 · 自由探索':stars.includes(layer)?'青门下行 · 金阵上行':'收集此地的金色星晶'
 $('score').textContent=count+' / 3'
 Object.assign(document.body.dataset,{layer,y:player.position.y.toFixed(2),yaw:yaw.toFixed(2),z:z.toFixed(2),stars:String(count),x:x.toFixed(2)})
 camera.position.set(x+6.75*Math.sin(yaw),4.45+Math.max(0,player.position.y)*.45,z+6.75*Math.cos(yaw))
 camera.lookAt(x-1.9*Math.sin(yaw),1.4,z-1.9*Math.cos(yaw))
 animate(t/1000,stars.includes(layer))
 renderer.render(scene,camera)
 requestAnimationFrame(frame)
}
R.init().then(()=>{
 enter(state.layer,state.x,state.z)
 controls()
 requestAnimationFrame(frame)
}).catch(error=>{$('prompt').textContent='加载失败，请刷新重试';console.error(error)})
