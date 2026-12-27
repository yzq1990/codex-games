import R from '@dimforge/rapier3d-compat'
import {relief} from '../../../src/core/relief.ts'
import {createCharacter} from '../../../src/physics/index.ts'
await R.init()
for(const n of [1,3,4,6,8,12,16,24]){
 const world=new R.World({x:0,y:-9.81,z:0})
 relief('sky',(x,y,z,w,h,d,a=0)=>{
 if(w<500)return
 const k=w>500?n:1
 for(let i=0;i<k;i++) world.createCollider(R.ColliderDesc.cuboid(w/k/2,h/2,d/2).setTranslation(x+w*((i+.5)/k-.5),y+100,z).setRotation({x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)}))
 })
 world.updateSceneQueries()
 const hero=createCharacter(world,[-244,100,0])
 for(const z of [0,.15,-.15])for(const dir of [1,-1]){
 hero.warp([-244*dir,100,z])
 let p
 for(let i=0;i<5000;i++){
 p=hero.step({move:[dir,0],jumpPressed:false},1/60)
 world.updateSceneQueries()
 if(p.position[0]*dir>=244)break
 }
 console.log(n,z,dir,p.position.map(t=>t.toFixed(2)).join(','))
 }
 hero.dispose();world.free()
}
