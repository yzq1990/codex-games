import type { Layer } from './save.ts'
import type { Rect,Zone } from '../contracts/world.ts'
export const zones:Record<Layer,Zone>={
 sky:{name:'风铃群岛',ground:[[0,0,20,20],[-21,-3,10,12],[21,-3,10,12],[-13,-2,6,2],[13,-2,6,2]],
 gates:[{z:-6,to:'surface',arrival:3.8}],house:[5,-5],
 trees:[[-5,-3,true],[-8,-6,false],[8,-7,true],[8,3,false],[-7,5,false],[-22,-5,false],[20,-6,true],[23,-3,false]]},
 surface:{name:'日照原野',ground:[[0,0,48,48]],gates:[{z:-6,to:'depths',arrival:3.8},{z:6,to:'sky',arrival:-3.8}],house:[-6,-5],
 trees:[[5,-3,false],[-9,4,true],[10,5,false],...Array.from({length:23},(_,i):[number,number,boolean]=>[Math.round(18*Math.cos(i*6.28/23)),Math.round(18*Math.sin(i*6.28/23)),i%5===0])]},
 depths:{name:'星辉洞窟',ground:[[0,0,30,30]],gates:[{z:6,to:'surface',arrival:-3.8}],trees:[]}
}
export const inside=([cx,cz,w,d]:Rect,x:number,z:number)=>Math.abs(x-cx)<=w/2 && Math.abs(z-cz)<=d/2
export const floorAt=(layer:Layer,x:number,z:number)=>zones[layer].ground.some(rect=>inside(rect,x,z))
export function obstacles(layer:Layer):Rect[]{
 const {house,trees}=zones[layer]
 const result=trees.map(([x,z]):Rect=>[x,z,.85,.85])
 if(house) result.push([...house,5,4])
 return result
}
export function safe(layer:Layer,x:number,z:number){
 return floorAt(layer,x,z)&&!obstacles(layer).some(([a,b,w,d])=>inside([a,b,w+.8,d+.8],x,z))
}
