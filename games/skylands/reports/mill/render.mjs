import {execFileSync} from 'node:child_process'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome'})
try {
  const p=await browser.newPage()
  for(const revision of ['HEAD','working']){
    const path='src/art/yard.ts'
    const yard=revision==='HEAD'?execFileSync('git',['show','HEAD:games/skylands/'+path],{encoding:'utf8'}):readFileSync(path,'utf8')
    const bundle=await build({stdin:{contents:yard+`
      import {landmarks as kit} from '../core/landmarks.ts'
      export {kit,T}
    `,resolveDir:process.cwd()+'/src/art',loader:'ts'},bundle:true,write:false,format:'iife',globalName:'sample'})
    await p.addScriptTag({content:bundle.outputFiles[0].text})
    const result=await p.evaluate(()=>{
      const {T,kit,yardBuildings,attachYard}=sample
      const renderer=new T.WebGLRenderer()
      const camera=new T.OrthographicCamera(-30,30,30,-30,.1,100)
      camera.position.set(-34,40,-27)
      camera.lookAt(-34,0,-28)
      const scene=new T.Scene()
      const boxes=[]
      const box=(...v)=>boxes.push(v)
      yardBuildings(box,kit(box))
      const stats=[]
      for(let n=0;n<10;n++){
        const root=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),boxes.length)
        boxes.forEach(([x,y,z,w,h,d],i)=>root.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)))
        attachYard(root)
        scene.add(root)
        const views=[]
        for(const meal of [0,1,2]){
          root.userData.yard({meal,duck:false,house:false,crop:0,nest:0,fed:false,sales:0},0)
          renderer.render(scene,camera)
          const {calls,triangles}=renderer.info.render
          views.push({meal,calls,triangles})
        }
        root.removeFromParent()
        root.dispose()
        root.material.dispose()
        root.geometry.dispose()
        stats.push({views,remaining:root.children.length,geometries:renderer.info.memory.geometries})
      }
      renderer.dispose()
      return stats
    })
    console.log(revision,JSON.stringify(result))
    for(const r of result){assert.deepEqual(r,result[0]);assert.equal(r.geometries+r.remaining,0)}
  }
}finally{await browser.close()}
