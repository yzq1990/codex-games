import {chromium} from 'playwright-core'
import {createServer} from 'vite'
const server=await createServer({server:{port:5284}})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1600,height:700}})
 await page.goto(server.resolvedUrls.local[0])
 await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js')
  const {relief}=await import('/src/core/relief.ts')
  const {palaces}=await import('/src/core/palaces.ts')
  const renderer=new T.WebGLRenderer({antialias:true})
  renderer.setSize(1600,700)
  const scene=new T.Scene()

  const sun=new T.DirectionalLight(0xffe8bd,2.25)
  sun.position.set(5,9,5)
  scene.add(sun,new T.HemisphereLight(0xfff9ea,0xb8bacf,1.85))
  scene.background=new T.Color(0xd4ebdf)
  scene.fog=new T.Fog(0xd4ebdf,68,119)
  renderer.setScissorTest(true)
  for(const [i,layer] of ['sky','surface'].entries()){
   const {x,z}=palaces[layer]
   const ground=relief(layer)
   ground.position.set(0,0,0)
   scene.add(ground)
   const camera=new T.PerspectiveCamera(46,8/7,.1,220)
   camera.position.set(x+19,i?24:25,z+54)
   camera.lookAt(x,i?11:16,z)
   renderer.setViewport(i*800,0,799,700)
   renderer.setScissor(i*800,0,799,700)
   renderer.render(scene,camera)
   scene.remove(ground)
  }
  const img=document.createElement('img')
  img.src=renderer.domElement.toDataURL()
  img.style='position:fixed;inset:0;z-index:99999;width:1600px;height:700px'
  document.body.append(img)
  await img.decode()
 })
 await page.screenshot({path:'reports/palaces/views.png'})
}finally{await browser.close();await server.close()}
