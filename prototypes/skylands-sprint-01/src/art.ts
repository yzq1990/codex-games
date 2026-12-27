import * as THREE from 'three'

export type Box = (x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>void

export function tree(b:Box,x:number,y:number,z:number,pink:boolean) {
  const wood = '#754639'
  const leaf = pink ? ['#ae4667','#db5878','#f77c91','#ffa6a6','#ffe1c3']
                    : ['#105457','#117866','#1b9b70','#50bf76','#9fdf77']
  const p:Box = (a,h,c,w,t,d,color)=>b(x+a,y+h,z+c,w,t,d,color)
  p(0,1.4,0,.54,2.8,.54,wood)
  p(0,.19,0,.76,.38,.76,wood)
  p(.1,1.05,.274,.18,1.34,.04,'#995934')
  for (const sign of [-1,1]){
    p(.48*sign,1.77,.18*sign,.55,.35,.33,wood)
    p(.6*sign,2.05,.18*sign,.34,.58,.33,wood)
    p(.4*sign,.08,.15*sign,.48,.16,.36,wood)
  }
  // Offset clumps form a stepped crown with darker undersides.
  const clump=(a:number,h:number,c:number,w:number,d:number,t:number)=>{
    p(a,h,c,w-.28,.36,d-.28,leaf[t])
    p(a,h+.36,c,w,.54,d,leaf[t+1])
    p(a-.08,h+.74,c+.04,w-.36,.32,d-.28,leaf[t+2])
    p(a+w*.23,h+.66,c+d*.5,.3,.28,.22,leaf[t+2])
  }
  clump(-.79,2.18,-.4,1.82,1.94,0)
  clump(.47,2.2,.79,1.96,1.68,0)
  clump(.77,2.51,-.45,1.91,1.97,1)
  clump(-.72,2.68,.66,1.79,1.54,1)
  clump(-.15,3.29,-.06,2.02,2.08,1)
  clump(.18,3.76,.16,1.36,1.3,2)
}

export function house(b:Box,x:number,y:number,z:number) {
  const p:Box=(a,h,c,w,t,d,color)=>b(x+a,y+h,z+c,w,t,d,color)
  const beam='#754335', edge='#512f33', plaster='#ffe3b2', gold='#ffbd51'
  p(0,.18,0,4.42,.36,3.62,'#736974')
  p(0,1.53,0,4.24,2.38,3.46,plaster)
  p(0,.49,0,4.4,.26,3.57,beam)
  p(0,2.61,0,4.52,.27,3.71,beam)
  for(const s of [-1,1]){
    for(const f of [-1,1]) p(s*2.09,1.49,f*1.71,.22,2.4,.22,beam)
    p(s*.59,1.45,1.77,.13,2.22,.14,beam)
    p(s*1.34,1.56,1.76,.96,1.19,.12,beam)
    p(s*1.34,1.56,1.84,.75,.98,.08,'#ffdf76')
    p(s*1.34,1.56,1.9,.063,1,.06,beam)
    p(s*1.34,1.62,1.9,.77,.07,.06,beam)
    p(s*1.34,.99,1.87,1.04,.14,.3,edge)
    p(s*2.14,1.6,0,.14,1.2,1.38,beam)
    p(s*2.23,1.6,0,.06,.94,1.11,gold)
    p(s*2.28,1.6,0,.06,.98,.09,beam)
    p(s*2.28,1.6,0,.06,.08,1.17,beam)
  }
  p(0,1.23,1.8,1.08,2.13,.16,edge)
  p(0,1.2,1.91,.87,1.93,.11,'#b65c37')
  p(0,1.78,1.98,.39,.35,.06,gold)
  p(.3,1.12,2,.11,.12,.1,gold)
  p(0,.13,2,1.42,.26,.56,'#ae9082')
  for(let i=0;i<7;i++){
    const w=2.34-i*.34, h=2.8+i*.27
    p(0,h,0,2*w-.35,.28,3.48,plaster)
    for(const s of [-1,1]){
      p(s*w,h,0,.39,.3,4.16,edge)
      p(s*w,h+.127,0,.4,.27,4.04,i%2?'#2a5986':'#346c95')
      p(s*w,h+.26,1.95,.4,.09,.21,'#71adbb')
    }
  }
  p(0,4.69,0,.48,.38,4.34,'#244268')
  p(0,4.9,0,.48,.08,4.34,'#65a2b6')
  p(0,3.44,1.76,.73,.73,.12,beam)
  p(0,3.44,1.85,.48,.48,.08,gold)
  p(1.18,4.25,-.8,.56,1.72,.64,'#a85640')
  p(1.18,5.08,-.8,.76,.24,.83,'#713937')
  p(1.18,5.21,-.8,.44,.04,.51,edge)
}

export function hero():THREE.Group {
  const root=new THREE.Group()
  const parts:Parameters<Box>[]=[]
  const p:Box=(...args)=>parts.push(args)
  const hair='#532e30', skin='#ffc490', red='#de3230', gold='#ffbd48', boot='#432938'
  // A model unit is 10 cm. Forward is -Z.
  for(const s of [-1,1]){
    p(s*1.65,2,0,2.6,4,2.65,'#293755')
    p(s*1.65,1,-.43,2.75,2,3.62,boot)
    p(s*1.65,2.1,0,2.78,.51,2.86,'#975032')
    p(s*3.37,7,0,1.82,3.97,3.32,'#21617a')
    p(s*3.37,5.3,0,1.94,.61,3.48,gold)
    p(s*3.37,4.25,0,1.68,1.6,2.57,skin)
  }
  p(0,6.49,0,5.33,5.88,3.65,'#258796')
  p(0,5.05,0,5.55,.91,3.8,boot)
  p(0,5.05,-1.96,1.14,.84,.28,gold)
  p(0,6.52,2,6.08,5.41,1.17,'#ac2538')
  p(0,3.85,2.27,7.14,1.85,1.14,red)
  p(0,2.99,2.28,7.17,.47,1.18,gold)
  p(0,9.2,0,7.3,1.66,5.31,red)
  p(-3.76,8.86,2.46,2,1.5,1.3,'#ff5531')
  p(-4.86,8.25,2.96,1.08,1.51,1.28,red)
  p(0,6.4,3.39,4.93,4.12,1.98,'#623531')
  p(0,6.39,3.56,4.37,3.49,2.11,'#ad6032')
  p(0,7.48,3.94,4.81,1.51,1.75,'#d9803a')
  p(0,6.64,4.91,.97,1.12,.24,gold)
  p(0,12.34,-.4,7.16,5.39,5.95,skin)
  p(0,14.92,0,8.27,2.54,7.42,hair)
  p(0,13.06,2.35,8.1,4.84,2.65,hair)
  p(0,16.18,.18,6.35,.64,5.85,'#87432b')
  for(const s of [-1,1]){
    p(s*1.86,12.11,-3.48,.8,1.64,.29,boot)
    p(s*2.58,11.13,-3.45,1.1,.42,.25,'#fa8968')
    p(s*3.52,13.41,-.84,1.32,3.41,4.87,hair)
    p(s*3.83,11.79,.03,1,1.4,1.5,skin)
    p(s*2.55,14.28,3.72,1.52,2.37,.53,'#703632')
    p(s*2.96,15.85,-1.58,1.95,.74,3.65,'#91452e')
  }
  p(-.77,13.86,-3.63,2,1.36,.59,hair)
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial(),parts.length)
  parts.forEach(([x,y,z,w,h,d,c],i)=>{
    mesh.setMatrixAt(i,new THREE.Matrix4().makeScale(w*.1,h*.1,d*.1).setPosition(x*.1,y*.1,z*.1))
    mesh.setColorAt(i,new THREE.Color(c))
  })
  mesh.castShadow=true
  root.add(mesh)
  return root
}
